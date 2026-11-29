export type Easing = 'smooth' | 'spring' | 'snap' | 'out' | 'linear';
export type Motion = 'user' | 'always' | 'never';

export interface LoaderProps {
  /** Height in px. Square loaders are size × size; bars and text scale from it. */
  size?: number;
  /** Ink for the neutral parts. Defaults to currentColor, so it follows your text colour and theme. */
  color?: string;
  /** Accent colours, used in order. */
  palette?: string[];
  /** 1 is the designed speed. */
  speed?: number;
  /** 0 to 1: how many dots, particles, lines or cells. */
  density?: number;
  easing?: Easing;
  /** Line width in px. Defaults to a width that scales with size. */
  stroke?: number;
  /** Same seed, same loader. Leave it out and each instance varies a little. */
  seed?: number;
  /** What a screen reader hears. Text loaders also show it unless `text` is set. */
  label?: string;
  /** Visible words for text loaders. An array cycles. */
  text?: string | string[];
  /** 'user' follows prefers-reduced-motion; 'always' shows the still pose; 'never' always moves. */
  reducedMotion?: Motion;
  paused?: boolean;
  /** Eases the motion to a stop and announces doneLabel. */
  done?: boolean;
  doneLabel?: string;
  /** 0 to 1, on loaders that can show real progress. Leave it out for indeterminate. */
  progress?: number;
  /** seconds into the motion to start from, so a list of loaders can be staggered */
  phase?: number;
}

export interface Resolved {
  size: number; w: number; h: number;
  /** the resolved ink colour, a real CSS colour even when color is currentColor */
  ink: string;
  palette: string[];
  speed: number; density: number; stroke: number; seed: number;
  ease: (x: number) => number;
  label: string; words: string[];
  progress: number | undefined;
}

export interface Ctx<S> {
  el: HTMLElement;
  p: Resolved;
  /** seeded random in [0, 1) */
  rnd: () => number;
  /** the 2D context for canvas loaders, null for dom loaders (and in environments with no canvas) */
  g: CanvasRenderingContext2D | null;
  s: S;
}

export interface LoaderDef<S = unknown> {
  name: string;
  kind: 'canvas' | 'dom';
  /** width ÷ height */
  aspect?: number;
  /** default size in px */
  size?: number;
  palette?: string[];
  /** default stroke as a fraction of size */
  stroke?: number;
  easing?: Easing;
  label?: string;
  /** text loaders size to their words, not to a box */
  text?: boolean;
  /** the time, in seconds, of the designed still pose shown under reduced motion */
  still?: number;
  setup(c: Ctx<S>): S;
  frame(c: Ctx<S>, t: number, dt: number): void;
  destroy?(c: Ctx<S>): void;
}

export interface Instance { update(props: LoaderProps): void; destroy(): void }

export const PALETTE = ['#2E5BFF', '#C2410C', '#1E8A4C', '#6B4BD6', '#C98A0B', '#0E7C86'];

export const EASE: Record<Easing, (x: number) => number> = {
  linear: x => x,
  smooth: x => (x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2),
  out: x => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
  snap: x => (x < .5 ? 16 * x ** 5 : 1 - (2 - 2 * x) ** 5 / 2),
  spring: x => (x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(x * Math.PI * 3.5)),
};

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** the fractional part, always in [0, 1) */
export const fract = (x: number) => x - Math.floor(x);
/** pick from a list by index, wrapping */
export const pick = <T>(a: readonly T[], i: number): T => a[((i % a.length) + a.length) % a.length] as T;

/** mixes two hex colours (#rgb or #rrggbb); anything else comes back as `a` */
export function mix(a: string, b: string, k: number): string {
  const rgb = (c: string) => {
    const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(c.trim());
    if (!m || !m[1]) return null;
    const h = m[1].length === 3 ? m[1].replace(/./g, x => x + x) : m[1], n = parseInt(h, 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const x = rgb(a), y = rgb(b);
  if (!x || !y) return a;
  return `rgb(${x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * k)).join(',')})`;
}

/** a filled circle */
export function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
}

/** a rounded rectangle path (call fill or stroke after) */
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** index of the segment that contains t in a cumulative list of end times */
export function seek(ends: ArrayLike<number>, t: number): number {
  let lo = 0, hi = ends.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if ((ends[m] ?? 0) <= t) lo = m + 1; else hi = m; }
  return lo;
}

/** mulberry32: small, fast, good enough for motion */
export function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** smooth value noise in 3D, about -1..1 */
export function noise(x: number, y: number, z = 0): number {
  const h = (i: number, j: number, k: number) => {
    let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) & 0xffff) / 32767.5 - 1;
  };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (v: number) => v * v * (3 - 2 * v);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const l = (a: number, b: number, k: number) => a + (b - a) * k;
  const p = (k: number) => l(l(h(xi, yi, k), h(xi + 1, yi, k), u), l(h(xi, yi + 1, k), h(xi + 1, yi + 1, k), u), v);
  return l(p(zi), p(zi + 1), w);
}

/* ---------- one clock ---------- */
const subs = new Set<(now: number) => void>();
let raf = 0;
const loop = (now: number) => {
  raf = 0;
  for (const f of Array.from(subs)) f(now);
  if (subs.size && !raf) raf = requestAnimationFrame(loop);
};
function subscribe(f: (now: number) => void) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => { subs.delete(f); };
}

/* ---------- styles, injected once ---------- */
const sheets = new Set<string>();
/** adds a stylesheet to the document once per id */
export function css(id: string, text: string) {
  if (typeof document === 'undefined' || sheets.has(id)) return;
  sheets.add(id);
  const s = document.createElement('style');
  s.dataset.loader = id;
  s.textContent = text;
  document.head.appendChild(s);
}
const BASE = '@keyframes cl-breathe{50%{opacity:.66}}.cl-still{animation:cl-breathe 2.4s ease-in-out infinite}.cl-art>canvas{display:block;width:100%;height:100%}';

/** the box a loader takes before it mounts, so the server render reserves the same space */
export function sizeOf(def: LoaderDef<any>, q: LoaderProps) {
  const h = q.size ?? def.size ?? 48;
  return { w: Math.round(h * (def.aspect ?? 1)), h, text: !!def.text };
}

function resolve(def: LoaderDef<any>, q: LoaderProps, seed: number, ink: string): Resolved {
  const { w, h } = sizeOf(def, q);
  const words = q.text == null ? [q.label ?? def.label ?? 'Loading'] : Array.isArray(q.text) ? q.text : [q.text];
  return {
    size: h, w, h, ink,
    palette: q.palette && q.palette.length ? q.palette : def.palette ?? PALETTE,
    speed: q.speed ?? 1,
    density: clamp(q.density ?? .5),
    stroke: q.stroke ?? Math.max(1, h * (def.stroke ?? 1 / 32)),
    seed,
    ease: EASE[q.easing ?? def.easing ?? 'smooth'] ?? EASE.smooth,
    label: q.label ?? def.label ?? 'Loading',
    words: words.length ? words : ['Loading'],
    progress: q.progress == null ? undefined : clamp(q.progress),
  };
}

/** runs a loader inside `el` (the art box, which should be aria-hidden). Returns update and destroy. */
export function mount<S>(el: HTMLElement, def: LoaderDef<S>, props: LoaderProps = {}): Instance {
  css('cl', BASE);
  let q = props;
  const seed = q.seed ?? ((Math.random() * 2 ** 31) | 0);
  const inkOf = () => getComputedStyle(el).color || '#111214';
  const ctx = { el, g: null } as Ctx<S>;
  let t = props.phase ?? 0, last = -1, frames = 0, k = 1, off: (() => void) | null = null, visible = true, built = '';
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => q.reducedMotion === 'always' || (q.reducedMotion !== 'never' && !!mq && mq.matches);

  const build = () => {
    el.style.color = q.color && q.color !== 'currentColor' ? q.color : '';
    const p = resolve(def, q, q.seed ?? seed, inkOf());
    const key = [p.w, p.h, p.palette, p.density, p.stroke, p.seed, p.words, q.easing].join('|');
    ctx.p = p;
    if (key === built) return false;
    built = key;
    if (def.destroy && ctx.s !== undefined) def.destroy(ctx);
    el.textContent = '';
    if (def.text) { el.style.fontSize = p.h / 2 + 'px'; el.style.lineHeight = '1'; }
    else { el.style.width = p.w + 'px'; el.style.height = p.h + 'px'; }
    ctx.g = null;
    if (def.kind === 'canvas') {
      const c = document.createElement('canvas'), r = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(p.w * r); c.height = Math.round(p.h * r);
      el.appendChild(c);
      let g: CanvasRenderingContext2D | null = null;
      try { g = c.getContext('2d'); } catch { g = null; }
      if (g) g.setTransform(r, 0, 0, r, 0, 0);
      ctx.g = g;
    }
    ctx.rnd = rng(p.seed);
    ctx.s = def.setup(ctx);
    return true;
  };
  const draw = (dt: number) => {
    const g = ctx.g;
    if (g) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
    def.frame(ctx, t, dt);
  };
  const tick = (now: number) => {
    const dt = last < 0 ? 0 : Math.min(.064, (now - last) / 1000);
    last = now;
    if (q.done) { k = Math.max(0, k - dt / .7); if (!k) sync(); } else k = 1;
    const step = dt * ctx.p.speed * EASE.smooth(k);
    t += step;
    if (++frames % 24 === 0) ctx.p.ink = inkOf();
    draw(step);
  };
  const sync = () => {
    const s = still();
    el.classList.toggle('cl-still', s && !q.done);
    const run = visible && !q.paused && !s && !(q.done && !k);
    if (run && !off) { last = -1; ctx.p.ink = inkOf(); off = subscribe(tick); }
    else if (!run && off) { off(); off = null; }
    if (s) { t = def.still ?? 1; draw(0); }
  };
  const io = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(es => { const e = es[es.length - 1]; if (e) { visible = e.isIntersecting; sync(); } }, { rootMargin: '64px' })
    : null;

  build();
  draw(0);
  io?.observe(el);
  mq?.addEventListener?.('change', sync);
  sync();

  return {
    update(next) {
      if (!next.done) k = 1;
      q = next;
      // a rebuilt loader draws at once, so it never shows an empty frame
      if (build() || !off) draw(0);
      sync();
    },
    destroy() {
      off?.(); off = null;
      io?.disconnect();
      mq?.removeEventListener?.('change', sync);
      def.destroy?.(ctx);
      el.textContent = '';
    },
  };
}

/** vanilla: turns `el` into a labelled status with the loader inside. This is what the plain HTML export calls. */
export function loader<S>(el: HTMLElement, def: LoaderDef<S>, props: LoaderProps = {}): Instance {
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText += ';display:inline-flex;align-items:center;gap:.5em;position:relative;vertical-align:middle';
  const art = document.createElement('span'), sr = document.createElement('span');
  art.setAttribute('aria-hidden', 'true');
  art.className = 'cl-art';
  art.style.cssText = 'display:inline-block;flex:none;position:relative';
  sr.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  el.replaceChildren(art, sr);
  const say = (q: LoaderProps) => { sr.textContent = (q.done && q.doneLabel) || q.label || def.label || 'Loading'; };
  say(props);
  const i = mount(art, def, props);
  return { update(q) { say(q); i.update(q); }, destroy() { i.destroy(); el.replaceChildren(); } };
}
