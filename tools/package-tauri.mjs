import { prepareRuntime } from './webview2.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, renameSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { name, targetFor } from './tauri-artifact.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const desktop = join(root, 'apps/desktop');
const crate = join(desktop, 'src-tauri');
const [os, arch, variant] = process.argv.slice(2);
if (variant && variant !== 'webview2') throw new Error('Unsupported Tauri variant');
const target = targetFor(os, arch);
const filename = name(os, arch, variant);
const output = join(root, 'release/tauri');
const archive = join(output, filename);
const temp = join(output, process.pid + '-' + filename);
const runtime = variant ? await prepareRuntime(root, crate, arch) : null;
const args = ['build', ...(os === 'mac' ? ['--bundles', 'app'] : ['--no-bundle']), '--target', target];

function checkRuntime(dir) {
  const exe = readFileSync(join(dir, 'msedgewebview2.exe'));
  const machine = exe.readUInt16LE(exe.readUInt32LE(60) + 4);
  if (machine !== { x86: 332, x64: 34404, arm64: 43620 }[arch] ||
      !statSync(join(dir, 'msedge.dll')).isFile() || !statSync(join(dir, 'locales')).isDirectory()) {
    throw new Error('Invalid WebView2 Fixed Version runtime for ' + arch);
  }
}

if (variant) {
  checkRuntime(join(crate, runtime));
  const webviewInstallMode = { type: 'fixedRuntime', path: runtime };
  args.push('--config', JSON.stringify({ bundle: { windows: { webviewInstallMode } } }));
}

const cli = createRequire(join(desktop, 'package.json')).resolve('@tauri-apps/cli/tauri.js');
execFileSync(process.execPath, [cli, ...args], { cwd: desktop, stdio: 'inherit' });
const dir = resolve(crate, process.env.CARGO_TARGET_DIR || 'target', target, 'release');
mkdirSync(output, { recursive: true });
try {
  if (os === 'mac') {
    execFileSync('ditto', ['-c', '-k', '--keepParent', join(dir, 'bundle/macos/FQ4R Save Editor.app'), temp]);
  } else if (os === 'linux') {
    execFileSync('tar', ['-czf', temp, 'fq4r-editor'], { cwd: dir });
  } else {
    if (variant) checkRuntime(join(dir, runtime));
    execFileSync('tar.exe', ['-a', '-cf', temp, 'fq4r-editor.exe', ...(variant ? [runtime] : [])], { cwd: dir });
  }
  renameSync(temp, archive);
  console.log(archive);
} finally {
  rmSync(temp, { force: true });
}
