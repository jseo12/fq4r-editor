import { execFileSync } from 'node:child_process';
import { targetFor } from './tauri-artifact.ts';

const host = { win32: 'windows', darwin: 'mac', linux: 'linux' }[process.platform];
const [os = host, arch = process.arch === 'ia32' ? 'x86' : process.arch] = process.argv.slice(2);
targetFor(os, arch);
if (host !== os) throw new Error('Run this package command on ' + os);
const key = os === 'windows' ? arch : os + ':' + arch;
const scripts = ['package:electron:' + key];
if (os === 'windows') scripts.push('package:tauri:' + key + ':webview2');
// Leave the ordinary executable in the Cargo output directory for local testing.
scripts.push('package:tauri:' + key);
for (const script of scripts) {
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', script], { stdio: 'inherit' });
}
