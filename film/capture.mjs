// Runs the T3 example in real time (a real browser, the real route, the recorded Morph run with its real timings)
// and records each /api/chat response as it streamed: every SSE chunk with the time it arrived.
// The film replays these under its frame clock, so streaming looks exactly as it did live.
// usage (on a render box, with the app on :3000): node film/capture.mjs <out.json>
import { chromium } from '../examples/t3/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';

const out = process.argv[2] ?? 'film/sse.json';
const PROMPT = 'Add passkeys to sign-in. Keep passwords as a fallback, and have @security review the session handling.';

const TEE = () => {
  const real = window.fetch.bind(window);
  window.__rec = [];
  window.fetch = async (u, o) => {
    if (!String(u).includes('/api/chat')) return real(u, o);
    const t0 = performance.now();
    const rec = { headersMs: 0, chunks: [] };
    window.__rec.push(rec);
    const r = await real(u, o);
    rec.headersMs = Math.round(performance.now() - t0);
    const [a, b] = r.body.tee();
    (async () => {
      const rd = b.getReader(), dec = new TextDecoder();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        rec.chunks.push({ t: Math.round(performance.now() - t0), s: dec.decode(value, { stream: true }) });
      }
      rec.done = true;
    })();
    return new Response(a, { status: r.status, headers: r.headers });
  };
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.addInitScript(TEE);
await page.goto('http://127.0.0.1:3000/', { waitUntil: 'networkidle' });
const field = page.getByRole('textbox', { name: 'Message' });
await field.fill(PROMPT);
await field.press('Enter');
const approve = page.getByRole('button', { name: /Approve and start/ });
await approve.waitFor({ timeout: 60_000 });
await page.waitForTimeout(600);
await approve.click();
await page.getByText(/94 tests/).first().waitFor({ timeout: 90_000 });
await page.getByRole('button', { name: 'Send' }).waitFor({ timeout: 60_000 });
await page.waitForFunction(() => window.__rec.every((r) => r.done), null, { timeout: 30_000 });
const rec = await page.evaluate(() => window.__rec);
writeFileSync(out, JSON.stringify({ prompt: PROMPT, recordedAt: new Date().toISOString(), responses: rec }));
console.log('responses', rec.length, rec.map((r) => `${r.chunks.length} chunks, ${r.chunks.at(-1)?.t} ms`).join(' | '));
await browser.close();
