import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, renameSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { name } from './tauri-artifact.ts';

const [os, arch] = process.argv.slice(2);
const filename = name(os, arch, 'electron');
const desktop = resolve('apps/desktop');
const output = resolve('release', filename);
const cli = createRequire(resolve(desktop, 'package.json')).resolve('electron-builder/cli.js');
const args = os === 'windows' ? ['--win', '--dir'] : os === 'mac' ? ['--mac', 'zip'] : ['--linux', 'tar.gz'];
args.push('--' + (arch === 'x86' ? 'ia32' : arch));
if (arch === 'x86') args.push('--config.electronVersion=43.8.4');
args.push('--config.electronDownload.cache=' + (process.env.ELECTRON_CACHE || resolve('.cache/electron')));
execFileSync(process.execPath, [cli, ...args], {
  cwd: desktop, stdio: 'inherit',
});

if (os === 'windows') {
  const dir = resolve('release', { x64: 'win-unpacked', x86: 'win-ia32-unpacked', arm64: 'win-arm64-unpacked' }[arch]);
  const temp = resolve('release', process.pid + '-' + filename);
  try {
    execFileSync('tar.exe', ['-a', '-cf', temp, '.'], { cwd: dir });
    renameSync(temp, output);
  } finally {
    rmSync(temp, { force: true });
  }
}
if (!existsSync(output)) throw new Error('Missing Electron archive: ' + output);
console.log(output);
