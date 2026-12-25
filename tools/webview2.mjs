import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';

// Microsoft Fixed Version CABs from https://developer.microsoft.com/microsoft-edge/webview2/
const version = '159.0.4402.78';
const packages = {
  x64: ['bedba21e-005c-4139-81c2-3d01146d4940', 'd54077f554cd2c9091184320396a4264dc21507c21c5985b487287ab9840682a'],
  x86: ['e23df9e2-5f87-45f3-83f9-fdff2a93343d', '74f1a3ddb2712373c2a4d707ae6d81cde07af6366dc01ffbdf6fb0093801ce6b'],
  arm64: ['6937da14-e709-434d-862c-02f29c2aec1d', 'bcbe416ca0de4d79a8ca56e9e3a14b3554920a55de8cd4e0dc625b2c7e201015'],
};

export async function prepareRuntime(root, crate, arch) {
  const [id, expected] = packages[arch];
  const file = `Microsoft.WebView2.FixedVersionRuntime.${version}.${arch}.cab`;
  const cache = join(root, '.cache/webview2');
  const cab = join(cache, file);
  const folder = `WebView2-${arch}-${version}`;
  const dest = join(crate, folder);
  if (existsSync(dest)) return folder;
  mkdirSync(cache, { recursive: true });
  const work = mkdtempSync(join(cache, 'prepare-'));
  try {
    const cached = existsSync(cab);
    const source = cached ? cab : join(work, file);
    if (!cached) {
      console.log('Downloading', file);
      const response = await fetch('https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/' + id + '/' + file);
      if (!response.ok) throw new Error('WebView2 download failed: HTTP ' + response.status);
      await pipeline(response.body, createWriteStream(source));
    }
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(source)) hash.update(chunk);
    if (hash.digest('hex') !== expected) throw new Error('WebView2 checksum mismatch: ' + source);
    if (!cached) renameSync(source, cab);
    const stage = join(work, 'runtime');
    mkdirSync(stage);
    execFileSync('expand.exe', [cab, '-F:*', stage], { stdio: ['ignore', 'ignore', 'inherit'] });
    const extracted = join(stage, file.slice(0, -4));
    if (!existsSync(join(extracted, 'msedgewebview2.exe'))) throw new Error('WebView2 extraction failed');
    renameSync(extracted, dest);
    return folder;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
