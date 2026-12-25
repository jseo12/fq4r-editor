import { test } from 'node:test';
import assert from 'node:assert/strict';
import project from '../package.json' with { type: 'json' };
import { name } from '../tools/tauri-artifact.ts';

test('Tauri archive names use the project version', () => {
  const prefix = 'fq4r-editor-v' + project.version + '-';
  for (const arch of ['x64', 'arm64', 'x86']) {
    assert.equal(name('windows', arch), prefix + 'windows-' + arch + '.zip');
    assert.throws(() => name('windows', arch, 'webview2'));
    assert.ok(!Object.hasOwn(project.scripts, 'package:tauri:' + arch + ':webview2'));
  }
  for (const arch of ['x64', 'arm64']) {
    assert.equal(name('mac', arch), prefix + 'mac-' + arch + '.zip');
    assert.equal(name('linux', arch), prefix + 'linux-' + arch + '.tar.gz');
    for (const os of ['mac', 'linux']) assert.throws(() => name(os, arch, 'webview2'));
  }
});

test('all 14 desktop releases have distinct names and runnable npm scripts', () => {
  const filenames = new Set<string>();
  for (const os of ['windows', 'mac', 'linux']) {
    for (const arch of os === 'windows' ? ['x86', 'x64', 'arm64'] : ['x64', 'arm64']) {
      const key = os === 'windows' ? arch : os + ':' + arch;
      for (const variant of ['', 'electron']) {
        const filename = name(os, arch, variant);
        const script = variant === 'electron' ? 'package:electron:' + key :
          'package:tauri:' + key;
        assert.ok(Object.hasOwn(project.scripts, script), script);
        assert.ok(Object.hasOwn(project.scripts, 'package:desktop:' + key));
        if (variant === 'electron') assert.match(filename, /-electron\.(zip|tar\.gz)$/);
        filenames.add(filename);
      }
    }
  }
  assert.equal(filenames.size, 14);
  assert.throws(() => name('windows', 'x64', 'full'));
});
