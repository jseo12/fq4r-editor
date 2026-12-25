import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { parseSave, prepareSave, type DesktopBridge, type InputResult } from '@fq4r-editor/save-core';
import { t } from '../../../packages/save-core/src/i18n';

type NativeFile = { name: string; saveId: string; data: number[] };
type NativeInput = ({ kind: 'file' } & NativeFile) | {
  kind: 'folder'; folder: string; errors: string[]; entries: { name: string; id: string; data: number[] }[];
};

async function call<T>(command: string, args: Record<string, unknown>): Promise<T> {
  try { return await invoke<T>(command, args); }
  catch (error) { throw new Error(String(error)); }
}

async function open(mode: string, token?: string): Promise<InputResult | null> {
  const result = await call<NativeInput | null>('open_input', {
    mode, token, filter: t('FQ4R 세이브 파일'),
    title: t(mode === 'folder' ? 'FQ4R 게임 폴더 선택' : '세이브 파일 선택'),
  });
  if (!result) return null;
  if (result.kind === 'file') return { ...result, data: new Uint8Array(result.data) };
  return { ...result, entries: result.entries.map(({ name, id, data }) =>
    ({ name, id, summary: parseSave(new Uint8Array(data)).summary })) };
}

function write<T>(id: string, data: Uint8Array, saveAs: boolean) {
  return call<T>('write_save', { id, data: Array.from(prepareSave(data)), saveAs,
    title: t('다른 이름으로 저장'), filter: t('FQ4R 세이브 파일') });
}

export async function install() {
  const bridge: DesktopBridge = {
    chooseFile: () => open('file'),
    chooseFolder: () => open('folder'),
    restoreFolder: () => open('restore'),
    async loadSave(id) {
      const result = await call<NativeFile>('load_save', { id });
      return { ...result, data: new Uint8Array(result.data) };
    },
    saveFile: (id, data) => write(id, data, false),
    saveFileAs: (id, data) => write(id, data, true),
    watchSave: (id, baseline) => call('watch_save', { id, baseline: baseline && Array.from(baseline) }),
    onSaveChanged(listener) {
      const unsubscribe = listen<string>('save-changed', event => listener(event.payload));
      return () => { void unsubscribe.then(stop => stop()); };
    },
    onNativeDrop(listener) {
      const unsubscribe = listen<{ token: string; x: number; y: number }>('save-drop', ({ payload }) => {
        const target = document.elementFromPoint(payload.x / devicePixelRatio, payload.y / devicePixelRatio);
        if (target?.closest('#first-loading-zone')) listener(() => open('drop', payload.token));
      });
      return () => { void unsubscribe.then(stop => stop()); };
    },
  };
  window.fq4rDesktop = bridge;
  document.addEventListener('click', event => {
    const anchor = event.target instanceof Element && event.target.closest('a[target="_blank"]');
    if (anchor instanceof HTMLAnchorElement) {
      event.preventDefault();
      void call('open_link', { url: anchor.href });
    }
  });
  if (navigator.userAgent.includes('Windows')) installPointerDrag();
}

// WebView2 reserves native drops for the OS. Feed internal moves to the existing
// React drag handlers so inventory swaps and roster validation stay identical.
function installPointerDrag() {
  document.addEventListener('pointerdown', down => {
    if (!down.isPrimary || down.button !== 0 || !(down.target instanceof Element)) return;
    const source = down.target.closest<HTMLElement>('.item-drag-handle, .roster-member-row[draggable=true]');
    if (!source) return;
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    const dataTransfer = new DataTransfer();
    let active = false;
    function send(target: Element, type: string, event: PointerEvent) {
      target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer,
        clientX: event.clientX, clientY: event.clientY }));
    }
    function end() {
      controller.abort();
      if (active && source) send(source, 'dragend', down);
    }
    document.addEventListener('dragstart', event => { if (event.isTrusted) event.preventDefault(); }, options);
    document.addEventListener('pointermove', event => {
      if (event.pointerId !== down.pointerId) return;
      if (!active) {
        if (Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < 5) return;
        active = true;
        send(source, 'dragstart', down);
      }
      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (target) send(target, 'dragover', event);
    }, options);
    document.addEventListener('pointerup', event => { if (event.pointerId === down.pointerId) end(); }, options);
    document.addEventListener('pointercancel', end, options);
    document.addEventListener('keydown', event => { if (event.key === 'Escape') end(); }, options);
    window.addEventListener('blur', end, options);
  });
}
