import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { access, mkdtemp, mkdir, writeFile, readFile, readdir, realpath, rm } from 'node:fs/promises';
import { prepareRuntime } from './webview2.mjs';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { validateSave } from '../packages/save-core/src/index.ts';

const exe = resolve(process.argv[2] ?? 'apps/desktop/src-tauri/target/x86_64-pc-windows-msvc/release/fq4r-editor.exe');
const env = { ...process.env };
if (env.FQ4R_TEST_FIXED_RUNTIME) {
  const crate = resolve('apps/desktop/src-tauri');
  const folder = await prepareRuntime(process.cwd(), crate, env.FQ4R_TEST_FIXED_RUNTIME);
  env.WEBVIEW2_BROWSER_EXECUTABLE_FOLDER = join(crate, folder);
  await access(join(crate, folder, 'msedgewebview2.exe'));
  console.log('Testing with', folder);
}
const dir = await mkdtemp(join(await realpath(tmpdir()), 'fq4r-tauri-'));
const folder = join(dir, '테스트');
const profile = join(dir, 'webview');
const save = join(folder, 'save00.dat');
const data = Buffer.alloc(32768);
data.write('win4');
data.writeUInt16LE(0x58, 0x20c);
data.set([0, 2, 6, 7, 1, 1, 15, 0xff], 0x6de);
data.writeUInt16LE(0x1a, 0x9a6 + 220 * 32 + 2);
data[0x59a6] = 0x31;
data[0x59a7] = 3;
data[0x59ac] = 7;
data.writeUInt16LE(1, 0x59a8);
[220, 221, 639].forEach((slot, i) => data.writeUInt16LE(slot * 32, 0x59b6 + i * 2));
data[0x59bc] = 0xff;
data.set([16, 1, 3, 2], 0x492);
await mkdir(folder);
await writeFile(save, data);
await writeFile(join(dir, 'settings.json'), JSON.stringify({ gameFolder: folder }));
// Allocate a loopback port without relying on Chromium writing DevToolsActivePort.
const listener = createServer();
listener.listen(0, '127.0.0.1');
await once(listener, 'listening');
const { port } = listener.address();
const endpoint = `http://127.0.0.1:${port}`;
await new Promise(done => listener.close(done));
const app = spawn(exe, [], {
  windowsHide: true, stdio: 'inherit',
  env: { ...env, FQ4R_TEST_USER_DATA: dir, WEBVIEW2_USER_DATA_FOLDER: profile,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --remote-debugging-address=127.0.0.1` +
      (process.env.FQ4R_TEST_SOFTWARE_RENDERING ? ' --disable-gpu --single-process --in-process-gpu' : '') },
});
async function waitForWebView() {
  const deadline = Date.now() + 60000;
  let lastError;
  while (Date.now() < deadline) {
    if (app.exitCode !== null) throw new Error('App exited with code ' + app.exitCode);
    try {
      const response = await fetch(endpoint + '/json/version', { signal: AbortSignal.timeout(1500), redirect: 'error' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const version = await response.json();
      if (!version.webSocketDebuggerUrl) throw new Error('Missing browser WebSocket URL');
      console.log('WebView2 CDP ready:', version.Browser);
      return;
    } catch (error) {
      lastError = error.cause?.message ?? error.message;
      await delay(250);
    }
  }
  const entries = await readdir(join(profile, 'EBWebView')).catch(error => [error.code]);
  throw new Error(`WebView2 CDP timed out after 60s at ${endpoint}: ${lastError}. EBWebView entries: ${entries.join(', ')}. App PID: ${app.pid}`);
}

let browser;
try {
  await once(app, 'spawn');
  await waitForWebView();
  browser = await chromium.connectOverCDP(endpoint, { timeout: 15000 });
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? await context.waitForEvent('page');
  page.on('pageerror', console.error);
  page.setDefaultTimeout(10000);
  await page.locator('.save-filename').waitFor();
  assert.equal(await page.locator('.folder-path').textContent(), folder);
  await page.locator('.save-filename').click();
  await page.locator('.editor-page').waitFor();
  await page.locator('.editor-toolbar nav button').nth(3).click();
  const handles = page.locator('.item-drag-handle');
  const first = await handles.first().boundingBox();
  const second = await handles.nth(1).boundingBox();
  assert(first && second);
  await page.mouse.move(first.x + 5, first.y + 5);
  await page.mouse.down();
  await page.mouse.move(second.x + 5, second.y + 5, { steps: 5 });
  await page.mouse.up();
  assert.equal(await page.locator('.item-quantity').first().inputValue(), '2');
  await page.locator('.editor-save:not(.editor-save-as)').click();
  await page.waitForFunction(() => !document.querySelector('.editor-save').disabled);
  assert.deepEqual(await readFile(join(folder, 'save00.bak')), data);
  const edited = await readFile(save);
  assert.deepEqual([...edited.subarray(0x492, 0x496)], [3, 2, 16, 1]);
  validateSave(edited);
  await delay(1300);
  assert.equal(await page.locator('.editor-reload').count(), 0);
  await writeFile(save, data);
  await page.locator('.editor-reload').waitFor();
  await page.locator('.editor-reload').click();
  await page.locator('.editor-reload').waitFor({ state: 'hidden' });
  await page.locator('.language-select select').selectOption('ko');
  await page.getByRole('button', { name: '부대', exact: true }).click();
  await page.getByRole('checkbox', { name: '비활성부대 보기' }).check();
  await page.getByRole('row', { name: '부대 7 편집' }).click();
  await page.locator('#troop-members-tab').click();
  const roster = page.getByRole('table', { name: '현재 부대원 목록', exact: true });
  const rows = roster.locator('tbody tr');
  const third = await rows.nth(2).boundingBox();
  const previous = await rows.nth(1).boundingBox();
  assert(third && previous);
  await page.mouse.move(third.x + 10, third.y + 10);
  await page.mouse.down();
  await page.mouse.move(previous.x + 10, previous.y + 10, { steps: 5 });
  await page.mouse.up();
  assert.deepEqual(await roster.locator('tbody [data-column="ID"]').allTextContents(), ['220', '639', '221']);
  console.log('WebView2 roster drag, folder, read, inventory drag, write, backup, checksum and change notification passed');
} finally {
  await browser?.close();
  if (app.exitCode === null) app.kill();
  await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
}
