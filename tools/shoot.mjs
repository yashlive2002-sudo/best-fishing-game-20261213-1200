// Screenshots of the real game: serves game/ with serve.ts, opens each scene in shots.json in
// headless Chrome at 1280x800 over the DevTools protocol, and saves a JPEG under 250 KiB.
// Page errors are printed, so a broken scene is never saved silently.
//   node tools/shoot.mjs [--out screenshots] [--only name] [--chrome path]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2);
const opt = (flag, fallback) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : fallback);
const outDir = join(root, opt('--out', 'screenshots'));
const only = opt('--only', null);
const chromePath = opt('--chrome', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe');
const PORT = 8137;
const DEBUG = 9347;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(PORT)], { stdio: 'ignore' });
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'baitchain-'))}`,
  '--window-size=1280,800', '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: 'ignore' });

async function connect() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    } catch {
      // Chrome is still starting
    }
    await wait(200);
  }
  throw new Error('Chrome did not open a debugging port');
}

const ws = await connect();
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const waiting = new Map();
const errors = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg);
    waiting.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
});
const call = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  waiting.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});

try {
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  mkdirSync(outDir, { recursive: true });
  const shots = JSON.parse(readFileSync(join(root, opt('--shots', 'shots.json')), 'utf8')).filter((s) => !only || s.name.includes(only));
  for (const shot of shots) {
    errors.length = 0;
    await call('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
    await wait(1600);
    const ready = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready || "no"', returnByValue: true });
    let quality = 92;
    let bytes;
    do {
      const res = await call('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
      bytes = Buffer.from(res.result.data, 'base64');
      quality -= 4;
    } while (bytes.length > 250 * 1024 && quality > 40);
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes, q${quality + 4}, ready=${ready.result?.result?.value}${errors.length ? `\n  ERRORS: ${errors.join('\n  ')}` : ''}`);
  }
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}
