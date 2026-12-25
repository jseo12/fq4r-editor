import { execFileSync } from 'node:child_process';
import { targetFor } from './tauri-artifact.ts';

const host = { win32: 'windows', darwin: 'mac', linux: 'linux' }[process.platform];
const [os = host, arch = process.arch === 'ia32' ? 'x86' : process.arch] = process.argv.slice(2);
targetFor(os, arch);
if (host !== os) throw new Error('Run this package command on ' + os);
const key = os === 'windows' ? arch : os + ':' + arch;
for (const script of ['package:electron:' + key, 'package:tauri:' + key]) {
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', script], { stdio: 'inherit' });
}
