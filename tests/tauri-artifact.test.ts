import { test } from 'node:test';
import assert from 'node:assert/strict';
import project from '../package.json' with { type: 'json' };
import { name } from '../tools/tauri-artifact.ts';

test('Tauri archive names use the project version and only Windows can bundle WebView2', () => {
  const prefix = 'fq4r-editor-v' + project.version + '-';
  for (const arch of ['x64', 'arm64', 'x86']) {
    assert.equal(name('windows', arch), prefix + 'windows-' + arch + '.zip');
    assert.equal(name('windows', arch, 'webview2'), prefix + 'windows-' + arch + '-webview2.zip');
  }
  for (const arch of ['x64', 'arm64']) {
    assert.equal(name('mac', arch), prefix + 'mac-' + arch + '.zip');
    assert.equal(name('linux', arch), prefix + 'linux-' + arch + '.tar.gz');
    for (const os of ['mac', 'linux']) assert.throws(() => name(os, arch, 'webview2'));
  }
});

test('all 17 desktop releases have distinct names and runnable npm scripts', () => {
  const filenames = new Set<string>();
  for (const os of ['windows', 'mac', 'linux']) {
    for (const arch of os === 'windows' ? ['x86', 'x64', 'arm64'] : ['x64', 'arm64']) {
      const key = os === 'windows' ? arch : os + ':' + arch;
      const variants = os === 'windows' ? ['', 'webview2', 'electron'] : ['', 'electron'];
      for (const variant of variants) {
        const filename = name(os, arch, variant);
        const script = variant === 'electron' ? 'package:electron:' + key :
          'package:tauri:' + key + (variant ? ':' + variant : '');
        assert.ok(Object.hasOwn(project.scripts, script), script);
        assert.ok(Object.hasOwn(project.scripts, 'package:desktop:' + key));
        if (variant === 'electron') assert.match(filename, /-electron\.(zip|tar\.gz)$/);
        filenames.add(filename);
      }
    }
  }
  assert.equal(filenames.size, 17);
  assert.throws(() => name('windows', 'x64', 'full'));
});
