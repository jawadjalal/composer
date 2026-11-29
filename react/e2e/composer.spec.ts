import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

mkdirSync('stills', { recursive: true });

async function axe(page: Page, label: string) {
  // measure the settled UI: a menu fading in has its text at partial opacity
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
  const r = await new AxeBuilder({ page }).include('.cap-composer').analyze();
  const v = r.violations.map(x => `${x.id} (${x.impact}): ${x.nodes.map(n => n.target.join(' ')).join(' | ')}`);
  console.log(`AXE ${label}: ${r.violations.length} violations, ${r.passes.length} rules passed`);
  expect(v, label).toEqual([]);
}
const field = (page: Page) => page.getByRole('textbox', { name: 'Message' });

test('keyboard only: mention, model, Captain, send, stop, queue', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('Ship dark mode, check with @age');
  await expect(page.getByRole('listbox', { name: 'Mentions' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(field(page)).toHaveValue(/@agent-3 $/);
  // Tab through the toolbar to the model picker
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^Model:/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox', { name: 'Model' })).toBeFocused();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Model: Sonnet 5.5' })).toBeFocused();
  // the Captain panel
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog', { name: 'Captain' });
  await expect(dlg).toBeVisible();
  await page.screenshot({ path: 'stills/captain-panel.png' });
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  // back to the field and send
  await field(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('Ship dark mode');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  // a follow-up queues while it streams, then goes out
  await page.keyboard.type('Also add screenshot tests');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('list', { name: /Queued, 1 waiting/ })).toBeVisible();
  await expect(page.getByRole('list', { name: /Queued/ })).toBeHidden({ timeout: 15_000 });
  await expect(page.getByRole('log')).toContainText('Also add screenshot tests');
  // Escape stops
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await field(page).press('Escape');
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  // ArrowUp brings back the last message
  await field(page).press('ArrowUp');
  await expect(field(page)).toHaveValue('Also add screenshot tests');
});

for (const [name, url] of [['light', '/'], ['dark', '/?dark=1'], ['rtl', '/?rtl=1'], ['busy', '/?state=busy']] as const) {
  test(`axe, color contrast included: ${name}`, async ({ page }) => {
    await page.goto(url);
    await axe(page, `${name} closed`);
    await field(page).fill('@');
    await field(page).press('ArrowDown');
    await axe(page, `${name} mention menu`);
    await field(page).press('Enter');
    await expect(page.locator('.cap-hl mark')).toHaveCount(1);
    await axe(page, `${name} mention picked`);
    await field(page).fill('');
    await page.getByRole('button', { name: /^Model:/ }).click();
    await axe(page, `${name} model list`);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Captain|One agent/ }).click();
    await axe(page, `${name} Captain panel`);
    // every segment label sits on one line, inside its button
    const wrapped = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.cap-seg-b')]
      .filter(b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1).map(b => b.textContent));
    expect(wrapped).toEqual([]);
    await page.screenshot({ path: `stills/${name}.png` });
  });
}

test('right to left: arrow keys follow reading direction in radio groups', async ({ page }) => {
  await page.goto('/?rtl=1');
  await page.getByRole('button', { name: /Captain, swarm of 12/ }).click();
  await page.getByRole('radio', { name: '12' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: '24' })).toBeChecked();
});

test('controls keep their padding and the send button its ink block', async ({ page }) => {
  await page.goto('/');
  await field(page).fill('x');
  const st = await page.evaluate(() => {
    const ctl = document.querySelector('.cap-ctl:not(.cap-icon-btn)') as HTMLElement;
    const send = document.querySelector('.cap-send') as HTMLElement;
    return { pad: getComputedStyle(ctl).paddingLeft, bg: getComputedStyle(send).backgroundColor };
  });
  expect(st.pad).toBe('9px');
  expect(st.bg).not.toBe('rgba(0, 0, 0, 0)');
});

for (const w of [360, 768, 1440]) {
  test(`fits at ${w}px with no horizontal scroll`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto('/');
    await field(page).fill('A long first line to check the field wraps instead of pushing the page wider than the screen');
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(sw).toBeLessThanOrEqual(w);
    await axe(page, `${w}px`);
    await page.screenshot({ path: `stills/w${w}.png` });
  });
}

test('typing stays inside a frame, with mentions drawn', async ({ page }) => {
  await page.goto('/');
  await field(page).fill('');
  await field(page).type('ask @age');
  await field(page).press('Enter');
  await page.evaluate(() => {
    const w = window as unknown as { __lat: number[] };
    w.__lat = [];
    document.querySelector('textarea')!.addEventListener('input', (e) => {
      const t = e.timeStamp;
      requestAnimationFrame(() => requestAnimationFrame(() => w.__lat.push(performance.now() - t)));
    });
  });
  await field(page).pressSequentially('to wire passkeys into sign-in and keep the password as a fallback for older phones '.repeat(3));
  const lat = await page.evaluate(() => (window as unknown as { __lat: number[] }).__lat.slice().sort((a, b) => a - b));
  const p = (q: number) => Math.round(lat[Math.floor(q * (lat.length - 1))] ?? 0);
  console.log(`PERF typing: ${lat.length} keystrokes, input to second frame p50 ${p(0.5)} ms, p95 ${p(0.95)} ms`);
  // two frames at 60 fps is 33 ms; leave room for a shared CI runner
  expect(p(0.95)).toBeLessThan(50);
});

test('reduced motion: no running animations on the menu', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  await field(page).fill('@');
  const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
  expect(running).toBe(0);
  await ctx.close();
});
