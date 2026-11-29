import { dot, fract, lerp, pick, seek, type LoaderDef } from '../core';

interface S { n: number; path: number[]; ends: Float32Array; total: number }

/** a spark walks a lattice of dots, pausing now and then; the nodes it passed glow and fade */
const thinking: LoaderDef<S> = {
  name: 'thinking', kind: 'canvas', size: 48, stroke: 1 / 40, still: 3.3, label: 'Thinking',
  setup({ p, rnd }) {
    const n = Math.round(lerp(4, 7, p.density)), path = [Math.floor(rnd() * n * n)];
    for (let i = 1, prev = -1; i < 400; i++) {
      const c = path[i - 1] ?? 0, x = c % n, y = (c / n) | 0, opts: number[] = [];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const) {
        const nx = x + dx, ny = y + dy, id = ny * n + nx;
        if (nx >= 0 && ny >= 0 && nx < n && ny < n && id !== prev) opts.push(id);
      }
      prev = c;
      path.push(pick(opts, Math.floor(rnd() * opts.length)));
    }
    const ends = new Float32Array(path.length);
    let acc = 0;
    path.forEach((_, i) => { acc += rnd() < .14 ? .46 : .15; ends[i] = acc; });
    return { n, path, ends, total: acc };
  },
  frame({ g, p, s }, t) {
    if (!g) return;
    const { n, path, ends, total } = s, S = p.h, m = S * .17, step = (S - 2 * m) / (n - 1);
    const pos = (id: number) => [m + (id % n) * step + (p.w - S) / 2, m + ((id / n) | 0) * step] as const;
    const tt = fract(t / total) * total, i = seek(ends, tt);
    const start = i ? ends[i - 1] ?? 0 : 0, dur = (ends[i] ?? 1) - start;
    const f = p.ease(Math.min(1, (tt - start) / Math.min(dur, .15)));
    g.fillStyle = p.ink;
    g.globalAlpha = .16;
    for (let id = 0; id < n * n; id++) { const [x, y] = pos(id); dot(g, x, y, S * .024); }
    const accent = pick(p.palette, 0), at = (k: number) => pos(path[(i - k + path.length) % path.length] ?? 0);
    g.strokeStyle = accent;
    g.fillStyle = accent;
    g.lineCap = 'round';
    g.lineWidth = p.stroke;
    for (let k = Math.min(7, i); k >= 1; k--) {
      const a = at(k), b = at(k - 1), fade = 1 - (k - f) / 7;
      g.globalAlpha = Math.max(0, fade) * .55;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(k === 1 ? lerp(a[0], b[0], f) : b[0], k === 1 ? lerp(a[1], b[1], f) : b[1]);
      g.stroke();
      g.globalAlpha = Math.max(0, fade) * .8;
      dot(g, a[0], a[1], S * .036 * (.5 + fade * .5));
    }
    const a = i ? at(1) : at(0), b = at(0);
    g.globalAlpha = 1;
    dot(g, lerp(a[0], b[0], f), lerp(a[1], b[1], f), S * .055);
    g.globalAlpha = 1;
  },
};
export default thinking;
