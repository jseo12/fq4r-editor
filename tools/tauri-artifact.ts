import project from '../package.json' with { type: 'json' };

export function targetFor(os: string, arch: string) {
  const systems: Record<string, string> = { windows: 'pc-windows-msvc', linux: 'unknown-linux-gnu', mac: 'apple-darwin' };
  const system = systems[os];
  const cpus: Record<string, string> = { x86: 'i686', x64: 'x86_64', arm64: 'aarch64' };
  const cpu = cpus[arch];
  if (!system || !cpu || (arch === 'x86' && os !== 'windows')) throw new Error('Unsupported desktop target');
  return cpu + '-' + system;
}

export function name(os: string, arch: string, variant?: string) {
  targetFor(os, arch);
  if (variant && variant !== 'electron' && (os !== 'windows' || variant !== 'webview2')) throw new Error('Invalid desktop variant');
  const suffix = variant ? '-' + variant : '';
  const extension = os === 'linux' ? '.tar.gz' : '.zip';
  return `fq4r-editor-v${project.version}-${os}-${arch}${suffix}${extension}`;
}
