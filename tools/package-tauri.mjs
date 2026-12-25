import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { name, targetFor } from './tauri-artifact.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const desktop = join(root, 'apps/desktop');
const crate = join(desktop, 'src-tauri');
if (process.argv.length !== 4) throw new Error('Expected OS and architecture');
const [os, arch] = process.argv.slice(2);
const target = targetFor(os, arch);
const filename = name(os, arch);
const output = join(root, 'release/tauri');
const archive = join(output, filename);
const temp = join(output, process.pid + '-' + filename);
const args = ['build', ...(os === 'mac' ? ['--bundles', 'app'] : ['--no-bundle']), '--target', target];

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
    execFileSync('tar.exe', ['-a', '-cf', temp, 'fq4r-editor.exe'], { cwd: dir });
  }
  renameSync(temp, archive);
  console.log(archive);
} finally {
  rmSync(temp, { force: true });
}
