// Records film.html at 1920x1080, 30 fps, on a render box (never the Mac).
// Every frame (the page and the app iframe) runs on one stepped clock: performance.now, Date, rAF, timers and every
// CSS animation. /api/chat is replayed from sse.json at its recorded times on that clock, so streaming plays at the
// speed it really streamed. Adapted from the transcript's and composer-kit's film-rec.mjs.
// usage: node film/rec.mjs <url> <framesdir> <sse.json> [maxSeconds=44] [fps=30]
import { chromium } from '../examples/t3/node_modules/playwright/index.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [url, dir, ssePath, MAX = '44', FPS = '30'] = process.argv.slice(2);
const fps = +FPS, dt = 1000 / fps, N = Math.round(+MAX * fps);
mkdirSync(dir, { recursive: true });
const sse = JSON.parse(readFileSync(ssePath, 'utf8'));

const CLOCK = (rec) => {
  let now = 0; const t0 = Date.now();
  let raf = [], rid = 1, timers = [], tid = 1;
  performance.now = () => now;
  Date.now = () => t0 + now;
  window.requestAnimationFrame = (cb) => { raf.push({ id: rid, cb }); return rid++; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((r) => r.id !== id); };
  window.setTimeout = (fn, ms = 0, ...a) => { timers.push({ id: tid, at: now + Math.max(0, +ms || 0), fn, a }); return tid++; };
  window.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
  window.setInterval = (fn, ms = 0, ...a) => { const id = tid++; timers.push({ id, at: now + Math.max(1, +ms || 1), every: Math.max(1, +ms || 1), fn, a }); return id; };
  window.clearInterval = window.clearTimeout;
  const seen = new WeakMap();
  const kids = [];
  window.__kid = (f) => kids.push(f);
  window.__step = (ms) => {
    const end = now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const t = timers[0]; if (!t || t.at > end) break;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every; else timers.shift();
      try { typeof t.fn === 'function' ? t.fn(...t.a) : 0; } catch (e) { console.error(e); }
    }
    now = end;
    const q = raf; raf = [];
    for (const r of q) { try { r.cb(now); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { seen.set(a, now); a.pause(); }
      const t = now - seen.get(a), tm = a.effect && a.effect.getComputedTiming();
      const total = tm ? tm.endTime : 0;
      if (t >= total) { try { a.finish(); } catch (e) { a.currentTime = total; } } else a.currentTime = t;
    }
    for (const k of kids) k(ms);
  };
  // the app frame: step it with the page, and replay /api/chat on this clock
  if (window.parent !== window) {
    try { window.parent.__kid((ms) => window.__step(ms)); } catch (e) {}
    let n = 0;
    const real = window.fetch.bind(window);
    window.fetch = (u, o) => {
      if (!String(u).includes('/api/chat')) return real(u, o);
      const r = rec.responses[n++];
      if (!r) return Promise.reject(new Error('no recorded response ' + n));
      // a continuation names the assistant message it extends; point it at this run's message, not the capture's
      let id = null;
      try { const m = JSON.parse(o.body).messages; const last = m[m.length - 1]; if (last && last.role === 'assistant') id = last.id; } catch (e) {}
      const fix = (s) => (id ? s.replace(/"messageId":"[^"]*"/g, `"messageId":"${id}"`) : s);
      const enc = new TextEncoder();
      return new Promise((resolve) => setTimeout(() => {
        const body = new ReadableStream({
          start(ctl) {
            for (const c of r.chunks) setTimeout(() => ctl.enqueue(enc.encode(fix(c.s))), c.t - r.headersMs);
            const end = (r.chunks.at(-1)?.t ?? r.headersMs) - r.headersMs + 1;
            setTimeout(() => ctl.close(), end);
          },
        });
        resolve(new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' } }));
      }, r.headersMs));
    };
  }
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.addInitScript(CLOCK, sse);
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
for (let i = 0; i < 300 && !(await page.evaluate(() => !!window.__ready)); i++) {
  await page.evaluate(() => window.__step(33));
  await new Promise((r) => setTimeout(r, 100));
}
await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__step(33); });
await page.evaluate(() => { window.__film().catch((e) => { console.error('FILM ' + e.message + ' ' + e.stack); window.__done = true; }); });
// the director can set window.__rec = false to run without shooting (the payoff take skips to the swarm this way)
let f = 0, hold = -1;
for (let steps = 0; f < N && steps < N * 4; steps++) {
  const rec = await page.evaluate((ms) => { window.__step(ms); return window.__rec !== false; }, dt);
  // let React's scheduler (a real MessageChannel) commit before the shot
  await new Promise((r) => setTimeout(r, 12));
  if (!rec) continue;
  await page.screenshot({ path: `${dir}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
  f++;
  if (hold < 0 && (await page.evaluate(() => !!window.__done))) hold = 2;
  if (hold >= 0 && hold-- === 0) break;
  if (f % 90 === 0) console.log('frame', f, '/', N);
}
writeFileSync(`${dir}/frames.txt`, String(f));
await browser.close();
console.log('done', f, 'frames');
