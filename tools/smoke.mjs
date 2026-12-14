// Plays the real game in headless Chrome with key presses (no staged scene): title -> cast ->
// sink -> wait for a bite -> strike -> reel, then opens the chart, codex and the day's log.
// Prints page errors and saves frames to out/smoke-*.jpg for a look.
//   node tools/smoke.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 8139;
const DEBUG = 9349;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(PORT)], { stdio: 'ignore' });
const chrome = spawn('C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'bc-smoke-'))}`,
  '--window-size=1280,800', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: 'ignore' });

let ws;
for (let i = 0; i < 60 && !ws; i += 1) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find((t) => t.type === 'page');
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {
    await wait(200);
  }
}
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const waiting = new Map();
const errors = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
});
const call = (method, params = {}) => new Promise((resolve) => { id += 1; waiting.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
const key = async (code, type) => call('Input.dispatchKeyEvent', { type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode: code === 'Space' ? 32 : code.charCodeAt(code.length - 1) });
const tap = async (code) => { await key(code, 'keyDown'); await wait(60); await key(code, 'keyUp'); await wait(120); };
const state = async () => (await call('Runtime.evaluate', { expression: 'document.getElementById("status").textContent', returnByValue: true })).result?.result?.value;
mkdirSync(join(root, 'out'), { recursive: true });
const snap = async (name) => {
  const res = await call('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
  writeFileSync(join(root, 'out', `smoke-${name}.jpg`), Buffer.from(res.result.data, 'base64'));
};

try {
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await wait(1200);
  await snap('title');
  await tap('Space');
  await wait(500);
  await tap('Space');
  await key('Space', 'keyDown');
  await wait(700);
  await key('Space', 'keyUp');
  console.log('after sink:', await state());
  let fought = false;
  for (let i = 0; i < 300; i += 1) {
    const s = await state();
    if (s?.startsWith('Bite')) { await tap('Space'); console.log('struck at', i); }
    if (s?.startsWith('Fighting')) {
      fought = true;
      await key('Space', 'keyDown');
      await wait(300);
      await key('Space', 'keyUp');
      if (i % 10 === 0) await snap('fight');
    }
    if (s?.startsWith('Landed')) { console.log('landed:', s); await wait(900); await snap('landed'); await tap('Space'); break; }
    await wait(100);
  }
  console.log('fought:', fought, 'now:', await state());
  await wait(400);
  await tap('KeyR');
  await wait(1500);
  await tap('KeyM');
  await wait(300);
  await snap('chart');
  await tap('Escape');
  await tap('KeyC');
  await wait(300);
  await snap('codex');
  await tap('KeyC');
  await tap('KeyL');
  await wait(300);
  await snap('log');
  console.log('log:', await state());
  // Shop: move to a bait pack and buy it, then sail out on the next day.
  await tap('ArrowRight');
  await tap('Enter');
  await tap('Space');
  await wait(400);
  await snap('day2');
  console.log('final:', await state());
  console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}
