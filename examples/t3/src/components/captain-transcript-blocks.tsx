'use client';
// The styled layer: every block body, the shell they share, and the three kinds of turn.
import { createContext, Fragment, memo, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as RKeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';
import type {
  ActionEvent, Block, BlockProps, CaptainMessage, ChoiceBlock, ConflictBlock, CostBlock, DiagramBlock, DiffBlock, DiffHunk, DiffNote,
  EventMessage, FilesBlock, PlanBlock, PlanStep, PreviewBlock, State, SwarmBlock, TerminalBlock, TestsBlock, TextBlock, ThinkingBlock,
  TimelineBlock, TranscriptProps, YouMessage, AgentRef, DiffFile,
} from './captain-transcript-types';
import { ICONS, MARKS, cells, hue, paths, typeOf } from './captain-transcript-marks';
import { STATES, TITLES, clock, copyText, cx, dur, highlight, langOf, money, onTick, plural, reducedMotion, rnd, stateWord, toText, tree, useIsoLayoutEffect } from './captain-transcript-core';

const vars = (o: Record<string, string | number | undefined>): CSSProperties => o as CSSProperties;

/* ---------- context: what every block needs from the transcript ---------- */
export interface TranscriptContextValue {
  act: (e: ActionEvent) => void;
  onLink?: (blockId: string) => void;
  blocks?: TranscriptProps['blocks'];
  name: string;
}
export const TranscriptContext = createContext<TranscriptContextValue>({ act: () => {}, name: 'Captain' });

/* ---------- glyphs ---------- */
export type IconName = keyof typeof ICONS;
/** A pixel icon from the shared set: copy, link, check, x, chev, grip, plus, drag, dir, file, down. */
export function Icon({ i, s = 14 }: { i: string; s?: number }) {
  const r = ICONS[i]; if (!r) return null;
  const [a, b] = paths(r, 0);
  return (
    <svg className="ct-i" width={s} height={s} viewBox={`0 0 ${r[0]!.length} ${r.length}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path d={a} />{b && <path d={b} opacity={0.5} />}
    </svg>
  );
}
/** An agent's mark in its type colour. `work` makes the dither step; `ink` draws it in the current colour. */
export const Mark = memo(function Mark({ type, work, s = 16, ink }: { type: string; work?: boolean; s?: number; ink?: boolean }) {
  const cap = type === 'captain', t = cap ? null : typeOf(type), r = MARKS[cap ? 'captain' : t![1]]!;
  const [a, d0] = paths(r, 0), d1 = paths(r, 1)[1];
  return (
    <svg className={cx('ct-mk', work && 'work')} width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" style={cap || ink ? undefined : { color: t![2] }} aria-hidden="true" focusable="false">
      <path d={a} /><path className="p0" d={d0} /><path className="p1" d={d1} />
    </svg>
  );
});
/** The twelve-pixel motion for a state. Painted outside React, on one shared clock. */
export function StateGlyph({ s }: { s: State }) {
  const ref = useRef<SVGPathElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const t0 = performance.now(), still = reducedMotion();
    let last = '', n = 0;
    const paint = (now: number) => { const d = cells(s, still ? (s === 'done' ? 1e4 : 0) : Math.floor((now - t0) / 100) * 100); if (d !== last) el.setAttribute('d', (last = d)); };
    paint(t0);
    if (still) return;
    return onTick(now => { if (s === 'done' && ++n > 30) return; paint(now); });
  }, [s]);
  return <svg className="ct-sg" data-s={s} width={12} height={12} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" focusable="false"><path ref={ref} /></svg>;
}
/** A timer that counts up from `at` without re-rendering React. */
export function Since({ at, fmt = dur }: { at: number; fmt?: (ms: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    let last = '';
    const paint = () => { const v = fmt(Date.now() - at); if (v !== last && ref.current) ref.current.textContent = last = v; };
    paint();
    return onTick(paint);
  }, [at, fmt]);
  return <span ref={ref} className="ct-num" />;
}

/* ---------- prose: bold, code, #refs and links; new words fade in while streaming ---------- */
const INL = /(\*\*[^*]+\*\*|`[^`]+`|#\d+\b|\[[^\]]+\]\([^)]+\))/g;
const SAFE = /^(https?:|mailto:|\/|#|\.)/i;
function inline(text: string, c: { w: number }, seen: number | null, out: ReactNode[]) {
  text.split(INL).forEach((part, i) => {
    if (!part) return;
    const k = out.length, cls = seen != null && c.w++ >= seen ? 'ct-nw' : undefined;
    if (i % 2) {
      if (part[0] === '*') out.push(<b key={k} className={cls}>{part.slice(2, -2)}</b>);
      else if (part[0] === '`') out.push(<code key={k} className={cls}>{part.slice(1, -1)}</code>);
      else if (part[0] === '#') out.push(<span key={k} className={cx('ct-ref', cls)}>{part}</span>);
      else {
        const m = /\[([^\]]+)\]\(([^)]+)\)/.exec(part)!;
        const href = m[2]!.trim();
        out.push(SAFE.test(href) ? <a key={k} className={cls} href={href} target="_blank" rel="noreferrer noopener">{m[1]}</a> : <span key={k} className={cls}>{m[1]}</span>);
      }
      return;
    }
    if (seen == null) { out.push(part); return; }
    part.split(/(\s+)/).forEach(w => {
      if (!w) return;
      if (/^\s+$/.test(w)) { out.push(w); return; }
      out.push(c.w++ >= seen ? <span key={out.length} className="ct-nw">{w}</span> : w);
    });
  });
}
/** Short-form markdown: paragraphs, **bold**, `code`, [links](https://…) and #123. Unsafe link schemes render as text. */
export function Prose({ text, streaming }: { text: string; streaming?: boolean }) {
  const seen = useRef(0), c = { w: 0 };
  const paras = String(text || '').split(/\n{2,}/);
  const res = paras.map((p, i) => { const o: ReactNode[] = []; inline(p, c, streaming ? seen.current : null, o); return <p key={i}>{o}</p>; });
  const w = c.w;
  useEffect(() => { seen.current = streaming ? w : 0; });
  return <>{res}{streaming && <span className="ct-caret" aria-hidden="true" />}</>;
}
/** Syntax colours for ts, tsx, css, json and shell. */
export const Code = memo(function Code({ text, lang }: { text: string; lang: string }) {
  return <>{highlight(text, lang).map(([k, s], i) => k ? <span key={i} className={'k' + k}>{s}</span> : s)}</>;
});

/* ---------- ghosts: a block's shape while the Captain is still thinking about it ---------- */
type GhostRow = [number | string, (number | string)?];
const GH: Record<string, GhostRow[]> = {
  text: [[92], [100], [64]], thinking: [[70], [86]], plan: [[44, 'h'], [72], [58], [80], [40]], swarm: [[30, 'h'], ['cells', 9], ['cells', 6], ['cells', 12]],
  diff: [[38, 'h'], ['code', 9]], files: [[30, 'h'], [46], [52], [38], [44]], terminal: [['code', 5]], preview: [['win']], tests: [[24, 'big'], ['cells', 40]],
  timeline: [['bars', 4]], conflict: [['two']], choice: [[54, 'h'], [70], [62], [66]], cost: [[20, 'big'], [100, 'bar']], diagram: [['nodes']],
};
function Ghost({ type, id }: { type: string; id: string }) {
  const r = rnd(id + type), rows = GH[type] || GH.text!;
  return (
    <div className="ct-gh" aria-hidden="true">
      {rows.map(([a, b], i) => {
        const n = Number(b) || 0;
        if (a === 'cells') return <div key={i} className="ct-gcells">{Array.from({ length: n }, (_, j) => <i key={j} style={{ animationDelay: j * 40 + 'ms' }} />)}</div>;
        if (a === 'code') return <div key={i} className="ct-gcode">{Array.from({ length: n }, (_, j) => <i key={j} style={{ width: 20 + r() * 60 + '%', marginInlineStart: (j % 3 ? 16 : 0) + 'px' }} />)}</div>;
        if (a === 'bars') return <div key={i} className="ct-gbars">{Array.from({ length: n }, (_, j) => <i key={j} style={{ marginInlineStart: r() * 40 + '%', width: 20 + r() * 40 + '%' }} />)}</div>;
        if (a === 'win') return <div key={i} className="ct-gwin"><i /><b /><b /><b /></div>;
        if (a === 'two') return <div key={i} className="ct-gtwo">{[[50, 70, 40], [60, 40, 66]].map((ws, j) => <div key={j} className="ct-gcode">{ws.map((w, k) => <i key={k} style={{ width: w + '%' }} />)}</div>)}</div>;
        if (a === 'nodes') return <div key={i} className="ct-gnodes"><i /><i /><i /><i /></div>;
        return <i key={i} className={cx('ct-gl', b && 'g' + b)} style={{ width: a + '%' }} />;
      })}
    </div>
  );
}

/* ---------- buttons ---------- */
export interface ActionButtonProps { kind?: 'ink'; onClick?: () => void; children?: ReactNode; k?: string; tip?: string; disabled?: boolean }
/** The transcript's button. `ink` is the one filled primary; `k` shows its key. */
export function ActionButton({ kind, onClick, children, k, tip, disabled }: ActionButtonProps) {
  return (
    <button type="button" className={cx('ct-b', kind && 'ct-b-' + kind)} onClick={onClick} data-tip={tip} disabled={disabled}>
      {k && <kbd aria-hidden="true">{k}</kbd>}{children}
    </button>
  );
}
const Btn = ActionButton;
const PM = ({ add, del }: { add?: number; del?: number }) => (
  <span className="ct-pm">{add ? <i className="a"><span className="ct-sr">added </span>+{add}</i> : null}{del ? <i className="d"><span className="ct-sr">removed </span>−{del}</i> : null}</span>
);

/* ---------- the blocks ---------- */
function TextBody({ block }: BlockProps<TextBlock>) { return <div className="ct-prose"><Prose text={block.text} streaming={block.streaming} /></div>; }

function ThinkingBody({ block: b, state: st, turn }: BlockProps<ThinkingBlock>) {
  const [open, setOpen] = useState(false);
  const live = st !== 'done', tail = useRef<HTMLDivElement>(null), id = useId();
  useIsoLayoutEffect(() => { if (live && tail.current) tail.current.scrollTop = tail.current.scrollHeight; });
  if (live) return (
    <div className="ct-think live">
      {turn !== 'thinking' && <div className="ct-think-h"><StateGlyph s="thinking" /><span>Thinking</span>{b.since && <Since at={b.since} />}</div>}
      <div className="ct-think-t" ref={tail}><Prose text={b.text} streaming /></div>
    </div>
  );
  return (
    <div className="ct-think">
      <button type="button" className="ct-think-h" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}>
        <span>{b.ms ? `Thought for ${dur(b.ms)}` : 'Thought'}</span><span className={cx('ct-chev', open && 'open')}><Icon i="chev" s={12} /></span>
      </button>
      <div id={id} className="ct-think-t open" hidden={!open}>{open && <Prose text={b.text} />}</div>
    </div>
  );
}

/* the plan: drag a step (or use the arrow keys on its handle) to reorder, click a title to edit it, then approve */
function PlanBody({ block: b, state: st, act }: BlockProps<PlanBlock>) {
  const [steps, setSteps] = useState<PlanStep[]>(b.steps || []);
  const [edit, setEdit] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ i: number; dy: number; to: number } | null>(null);
  const [say, setSay] = useState('');
  const refocus = useRef<string | null>(null);
  useEffect(() => { setSteps(b.steps || []); }, [b.steps]);
  const live = st === 'waiting';
  const rows = useRef<Array<HTMLLIElement | null>>([]);
  // side effects stay out of state updaters: StrictMode runs updaters twice
  const cur = useRef(steps); cur.current = steps;
  const change = (n: PlanStep[], action: 'reorder' | 'edit') => { cur.current = n; setSteps(n); act(action, n); };
  const move = (from: number, to: number) => {
    const s = cur.current;
    if (to < 0 || to >= s.length || to === from) return;
    const n = s.slice(), x = n.splice(from, 1)[0]!; n.splice(to, 0, x);
    change(n, 'reorder'); setSay(`${x.title}, step ${to + 1} of ${n.length}`);
  };
  const start = (e: RPointerEvent, i: number) => {
    if (!live || e.button !== 0) return;
    e.preventDefault();
    const y0 = e.clientY, hs = rows.current.slice(0, steps.length).map(r => r ? r.getBoundingClientRect() : ({ top: 0, height: 40 } as DOMRect));
    let to = i;
    const mv = (ev: PointerEvent) => {
      const dy = ev.clientY - y0, mid = hs[i]!.top + hs[i]!.height / 2 + dy;
      to = hs.reduce((n, r, j) => n + (j !== i && r.top + r.height / 2 < mid ? 1 : 0), 0);
      setDrag({ i, dy, to });
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setDrag(null); move(i, to); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const key = (e: RKeyboardEvent, i: number) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? steps.length - 1 : -2;
    if (to === -2) return;
    e.preventDefault(); e.stopPropagation();
    // only a real move refocuses; a stray flag would steal focus from the next new step's input
    if (to >= 0 && to < steps.length && to !== i) refocus.current = steps[i]!.id;
    move(i, to);
  };
  useEffect(() => {
    if (!refocus.current) return;
    const j = steps.findIndex(s => s.id === refocus.current); refocus.current = null;
    const g = rows.current[j]?.querySelector<HTMLElement>('.ct-grip'); g && g.focus();
  }, [steps]);
  const shift = (j: number) => {
    if (!drag || j === drag.i) return 0;
    const hgt = rows.current[drag.i]?.offsetHeight || 40;
    if (drag.to > drag.i && j > drag.i && j <= drag.to) return -hgt;
    if (drag.to < drag.i && j < drag.i && j >= drag.to) return hgt;
    return 0;
  };
  const commit = (id: string, v: string) => {
    setEdit(null);
    v = v.trim();
    const x = cur.current, old = x.find(y => y.id === id);
    if (v && old && v !== old.title) change(x.map(y => y.id === id ? { ...y, title: v } : y), 'edit');
  };
  const agents = steps.reduce((n, s) => n + (s.agents || 1), 0);
  return (
    <div className={cx('ct-plan', live && 'live', drag && 'dragging')}>
      <ol className="ct-plan-l" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.id} ref={el => { rows.current[i] = el; }} className={cx('ct-step', drag && drag.i === i && 'lift')}
            style={vars({ transform: drag ? `translateY(${drag.i === i ? drag.dy : shift(i)}px)` : undefined, '--d': i * 70 + 'ms' })}>
            {live
              ? <button type="button" className="ct-grip" onPointerDown={e => start(e, i)} onKeyDown={e => key(e, i)} aria-label={`Move ${s.title}. Step ${i + 1} of ${steps.length}. Arrow keys move it.`} data-tip="Drag to reorder"><Icon i="grip" /></button>
              : <span className="ct-tick" aria-hidden="true">{st === 'done' ? <Icon i="check" /> : <i />}</span>}
            {edit === s.id
              ? <input className="ct-step-in" aria-label="Step title" autoFocus defaultValue={s.title} onBlur={e => commit(s.id, e.currentTarget.value)}
                  onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEdit(null); e.stopPropagation(); }} />
              : live ? <button type="button" className="ct-step-t" onClick={() => setEdit(s.id)} aria-label={`${s.title}. Edit`}>{s.title}</button>
              : <span className="ct-step-t">{s.title}</span>}
            <span className="ct-step-a"><Mark type={s.type} /><span className="ct-sr">{typeOf(s.type)[0]}</span><span className="ct-x">{(s.agents || 1) > 1 ? '×' + s.agents : ''}</span></span>
            {live && <button type="button" className="ct-step-rm" aria-label={`Remove ${s.title}`} data-tip="Remove step"
              onClick={() => change(cur.current.filter(y => y.id !== s.id), 'edit')}><Icon i="x" s={12} /></button>}
          </li>
        ))}
      </ol>
      <span className="ct-sr" aria-live="assertive">{say}</span>
      {live && (
        <div className="ct-acts">
          <Btn kind="ink" k="↵" onClick={() => act('approve', steps)}>Approve and start {plural(agents, 'agent')}</Btn>
          <Btn onClick={() => { const id = 's' + Date.now().toString(36); const n = [...cur.current, { id, title: 'New step', type: 'build', agents: 1 }]; cur.current = n; setSteps(n); setEdit(id); }}><Icon i="plus" s={12} />Add step</Btn>
        </div>
      )}
    </div>
  );
}

/* the swarm: one cell per agent, grouped by the task it is on */
const ASTATE: Record<string, string> = { queued: 'Queued', working: 'Working', needs: 'Needs you', failed: 'Failed, retrying', done: 'Done' };
function SwarmBody({ block: b, state: st, act }: BlockProps<SwarmBlock>) {
  const [pick, setPick] = useState<string | null>(null);
  const lanes = b.lanes || [];
  const big = lanes.reduce((n, l) => n + l.agents.length, 0) > 120;
  let k = 0;
  const ask = b.ask;
  return (
    <div className={cx('ct-swarm', big && 'big', st === 'delegating' && 'fan')}>
      {lanes.map(l => {
        const sel = pick ? l.agents.find(a => a.id === pick) : undefined;
        return (
          <div key={l.id} className="ct-lane" role="group" aria-label={l.title}>
            <div className="ct-lane-t" aria-hidden="true">{l.title}</div>
            <div className="ct-cells">
              {l.agents.map(a => (
                <button key={a.id} type="button" className={cx('ct-cell', a.state)} style={vars({ '--h': hue(a.type), '--d': (k++ * 45) % 1400 + 'ms' })}
                  data-tip={big ? undefined : `${a.id} · ${ASTATE[a.state] || a.state}`} aria-pressed={pick === a.id} aria-label={`${a.id}, ${ASTATE[a.state] || a.state}`}
                  onClick={() => setPick(pick === a.id ? null : a.id)}>
                  {!big && <Mark type={a.type} work={a.state === 'working'} ink={a.state === 'done' || a.state === 'needs'} />}
                </button>
              ))}
            </div>
            {sel && <div className="ct-agent-line"><Mark type={sel.type} s={14} /><b>{sel.id}</b><span>{sel.step || ASTATE[sel.state]}</span>{sel.ms != null && <span className="ct-dim">{clock(sel.ms)}</span>}</div>}
          </div>
        );
      })}
      {ask && st === 'waiting' && (
        <div className="ct-ask">
          <div className="ct-ask-q"><Mark type={ask.from.type} s={14} /><b>{ask.from.id}</b><span>{ask.text}</span></div>
          <div className="ct-acts">{ask.options.map((o, i) => <Btn key={o} kind={i ? undefined : 'ink'} k={String(i + 1)} onClick={() => act('answer', o)}>{o}</Btn>)}</div>
        </div>
      )}
    </div>
  );
}
function swarmMeta(b: SwarmBlock): ReactNode {
  let n = 0; const c: Record<string, number> = {};
  for (const l of b.lanes || []) for (const a of l.agents) { n++; c[a.state] = (c[a.state] || 0) + 1; }
  return <>{plural(n, 'agent')}{c.working ? ` · ${c.working} working` : ''}{c.done ? ` · ${c.done} done` : ''}{c.failed ? ` · ${c.failed} retrying` : ''}{c.needs ? <span className="ct-acc"> · {c.needs} needs you</span> : ''}</>;
}

/* files that changed, as an indented list with counts */
function Tree({ files, sel, onSel, by }: { files: Array<Pick<DiffFile, 'path' | 'add' | 'del' | 'by'>>; sel?: number; onSel?: (i: number) => void; by?: boolean }) {
  const rows = useMemo(() => tree(files), [files]);
  return (
    <ul className="ct-tree" aria-label="Files">
      {rows.map((r, j) => {
        const pad = { paddingInlineStart: 8 + r.depth * 16 };
        if (r.dir) return <li key={'d' + j} className="ct-tr dir" style={pad}><Icon i="dir" s={12} /><span>{r.name}</span></li>;
        const inner = <>{by && r.by ? <Mark type={r.by.type} s={12} /> : <Icon i="file" s={12} />}<span className="n">{r.name}</span><PM add={r.add} del={r.del} /></>;
        return (
          <li key={r.path}>
            {onSel
              ? <button type="button" className="ct-tr" style={pad} aria-current={sel === r.i ? 'true' : undefined} onClick={() => onSel(r.i!)}>{inner}</button>
              : <span className="ct-tr" style={pad}>{inner}</span>}
          </li>
        );
      })}
    </ul>
  );
}
function FilesBody({ block: b, state: st }: BlockProps<FilesBlock>) { return <div className="ct-well ct-files"><Tree files={b.files || []} by={st === 'delegating'} /></div>; }

function Hunk({ hk, lang, note }: { hk: DiffHunk; lang: string; note?: DiffNote | null }) {
  let o = hk.at ? hk.at[0] : 1, n = hk.at ? hk.at[1] : 1;
  return (
    <>
      {hk.skip ? <div className="ct-skip"><Icon i="drag" s={12} />{hk.skip} unchanged lines</div> : null}
      {hk.lines.map(([s, t], i) => {
        const on = s === '+' ? '' : o++, nn = s === '-' ? '' : n++;
        return (
          <Fragment key={i}>
            <div className={cx('ct-ln', s === '+' && 'add', s === '-' && 'del')}>
              <span className="o" aria-hidden="true">{on}</span><span className="o" aria-hidden="true">{nn}</span>
              <span className="sg">{s === ' ' ? '' : s === '-' ? <><span aria-hidden="true">−</span><span className="ct-sr">removed</span></> : <><span aria-hidden="true">+</span><span className="ct-sr">added</span></>}</span>
              <code><Code text={t} lang={lang} /></code>
            </div>
            {note && note.line === i && <div className="ct-note" role="note"><Mark type={note.by.type} s={14} /><b>{note.by.id}</b><span>{note.text}</span></div>}
          </Fragment>
        );
      })}
    </>
  );
}
function DiffBody({ block: b, state: st, act }: BlockProps<DiffBlock>) {
  const files = b.files || [];
  const [sel, setSel] = useState(0);
  const [all, setAll] = useState(false);
  const f = files[Math.min(sel, files.length - 1)];
  if (!f) return null;
  const lang = langOf(f.path);
  const total = f.hunks.reduce((n, x) => n + x.lines.length, 0);
  let left = all ? 1e9 : 28;
  const hunks = f.hunks.map(x => { const take = Math.max(0, Math.min(x.lines.length, left)); left -= take; return take < x.lines.length ? { ...x, lines: x.lines.slice(0, take) } : x; }).filter(x => x.lines.length);
  return (
    <>
      <div className={cx('ct-diff', files.length > 1 && 'two')}>
        {files.length > 1 && <Tree files={files} sel={sel} onSel={setSel} by={st === 'delegating'} />}
        <div className="ct-code">
          <div className="ct-code-h"><span>{f.path}</span><PM add={f.add} del={f.del} /></div>
          <div className="ct-code-b" dir="ltr" tabIndex={0} aria-label={`Changes to ${f.path}`}>{hunks.map((x, i) => <Hunk key={i} hk={x} lang={lang} note={st === 'reviewing' && i === 0 ? b.note : null} />)}</div>
          {total > 28 && <button type="button" className="ct-more" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Show less' : `Show all ${total} lines`}</button>}
        </div>
      </div>
      {st === 'waiting' && <div className="ct-acts"><Btn kind="ink" k="↵" onClick={() => act('accept')}>Accept changes</Btn><Btn onClick={() => act('changes')}>Ask for changes</Btn></div>}
    </>
  );
}

function TerminalBody({ block: b, state: st, act }: BlockProps<TerminalBlock>) {
  const [open, setOpen] = useState(false);
  const lines = b.lines || [];
  const run = st !== 'done' && st !== 'waiting' && b.exit == null;
  const show = open ? lines : lines.slice(-5);
  return (
    <>
      <div className="ct-term" dir="ltr">
        <div className="ct-term-c"><span className="ct-pr" aria-hidden="true">$</span><code><Code text={b.cmd || ''} lang="sh" /></code></div>
        {lines.length > 5 && <button type="button" className="ct-term-more" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Fewer lines' : `${lines.length - 5} earlier lines`}</button>}
        {st !== 'waiting' && <pre className="ct-term-o">{show.map((l, i) => <span key={i} className={/error|fail|✗/i.test(l) ? 'e' : /✓|pass|ok\b|ready/i.test(l) ? 'g' : undefined}>{l || ' '}</span>)}{run && <span className="ct-caret" aria-hidden="true" />}</pre>}
        <div className="ct-term-f">
          {run ? <><span>Running</span>{b.since && <Since at={b.since} />}</> : st === 'waiting' ? <span>Not run yet</span>
            : <><span className={b.exit ? 'e' : 'g'}>{b.exit ? `exit ${b.exit}` : 'exit 0'}</span>{b.ms != null && <span>{dur(b.ms)}</span>}</>}
        </div>
      </div>
      {st === 'waiting' && <div className="ct-acts"><Btn kind="ink" k="↵" onClick={() => act('run')}>Run it</Btn><Btn onClick={() => act('always')}>Always allow</Btn><Btn onClick={() => act('deny')}>Skip</Btn></div>}
    </>
  );
}

/* the running app, with a before and after you can drag between */
function Shot({ v, alt }: { v: ReactNode; alt: string }) { return typeof v === 'string' ? <img src={v} alt={alt} draggable={false} /> : <>{v}</>; }
/* a drawn shot (a React node) reads as one picture, not as the app's own text */
const shotRole = (v: ReactNode, alt: string) => (typeof v === 'string' ? {} : { role: 'img', 'aria-label': alt });
function PreviewBody({ block: b, state: st, act }: BlockProps<PreviewBlock>) {
  const [x, setX] = useState(b.split != null ? b.split : 0.5);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (b.split != null) setX(b.split); }, [b.split]);
  const two = b.before != null && b.after != null;
  const go = (e: RPointerEvent<HTMLDivElement>) => {
    const r = box.current!.getBoundingClientRect();
    const set = (ev: { clientX: number }) => setX(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)));
    set(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jsdom */ }
    const up = () => { removeEventListener('pointermove', set); removeEventListener('pointerup', up); };
    addEventListener('pointermove', set); addEventListener('pointerup', up);
  };
  const key = (e: RKeyboardEvent) => {
    const step = e.shiftKey ? 0.2 : 0.05;
    const v = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? x - step : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? x + step : e.key === 'Home' ? 0 : e.key === 'End' ? 1 : e.key === 'PageUp' ? x + 0.2 : e.key === 'PageDown' ? x - 0.2 : null;
    if (v == null) return;
    e.preventDefault(); e.stopPropagation();
    setX(Math.min(1, Math.max(0, v)));
  };
  const pct = Math.round(x * 100);
  return (
    <>
      <div className="ct-win">
        <div className="ct-win-h"><span className="ct-url">{b.url || 'localhost:3000'}</span></div>
        <div className="ct-win-b" ref={box} dir="ltr" style={{ aspectRatio: b.ratio || '16 / 10' }}>
          <div className="ct-shot" {...shotRole(two ? b.before : (b.after ?? b.before), two ? 'Before' : 'Preview')}><Shot v={two ? b.before : (b.after ?? b.before)} alt={two ? 'Before' : 'Preview'} /></div>
          {two && <div className="ct-shot after" style={{ clipPath: `inset(0 0 0 ${x * 100}%)` }} {...shotRole(b.after, 'After')}><Shot v={b.after} alt="After" /></div>}
          {two && (
            <div className="ct-split" style={{ left: x * 100 + '%' }} onPointerDown={go} onKeyDown={key} tabIndex={0} role="slider"
              aria-label="Before and after" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
              aria-valuetext={pct <= 0 ? 'All after' : pct >= 100 ? 'All before' : `${pct}% before, ${100 - pct}% after`}>
              <i><Icon i="drag" s={14} /></i>
            </div>
          )}
          {two && <span className="ct-lab l" aria-hidden="true" style={{ opacity: x > 0.12 ? 1 : 0 }}>Before</span>}
          {two && <span className="ct-lab r" aria-hidden="true" style={{ opacity: x < 0.88 ? 1 : 0 }}>After</span>}
        </div>
      </div>
      {st === 'waiting' && <div className="ct-acts"><Btn kind="ink" k="↵" onClick={() => act('ship')}>Keep the new one</Btn><Btn onClick={() => act('revert')}>Go back</Btn></div>}
    </>
  );
}

function TestsBody({ block: b, state: st, act }: BlockProps<TestsBlock>) {
  const cases = b.cases || '';
  const cnt = (c: string) => (cases.match(new RegExp(c, 'g')) || []).length;
  const p = b.passed ?? cnt('p'), f = b.failed ?? cnt('f'), s = b.skipped ?? cnt('s');
  const run = st !== 'done' && st !== 'waiting';
  return (
    <>
      <div className="ct-tests">
        <div className="ct-big"><b>{p.toLocaleString('en')}</b><span>{run ? 'passing so far' : 'passed'}</span><span className="ct-dim">{[f ? `${f} failed` : '', s ? `${s} skipped` : '', b.ms != null ? dur(b.ms) : ''].filter(Boolean).join(' · ')}</span></div>
        <div className="ct-strip" aria-hidden="true">{Array.from(cases, (c, i) => <i key={i} className={c} />)}</div>
        {(b.failures || []).map((x, i) => (
          <div key={i} className="ct-fail">
            <div className="ct-fail-t"><Icon i="x" s={12} /><span>{x.name}</span>{x.at && <span className="ct-dim">{x.at}</span>}</div>
            {x.message && <code>{x.message}</code>}
          </div>
        ))}
      </div>
      {st === 'waiting' && f > 0 && <div className="ct-acts"><Btn kind="ink" k="↵" onClick={() => act('fix')}>Fix the {f === 1 ? 'failing test' : f + ' failing tests'}</Btn><Btn onClick={() => act('ignore')}>Ship anyway</Btn></div>}
    </>
  );
}

function TimelineBody({ block: b, state: st }: BlockProps<TimelineBlock>) {
  const T = b.ms || 1, lanes = b.lanes || [];
  const ticks: number[] = [], step = T > 6e5 ? 3e5 : T > 18e4 ? 6e4 : T > 6e4 ? 3e4 : 1e4;
  for (let t = 0; t <= T; t += step) ticks.push(t);
  return (
    <div className="ct-tl">
      {lanes.map((l, i) => (
        <div key={l.agent.id} className="ct-tl-r">
          <span className="ct-tl-a"><Mark type={l.agent.type} s={14} /><span>{l.agent.id}</span></span>
          <span className="ct-sr">{l.spans.map(s => `${s.label || 'working'} ${clock(s.t0)} to ${clock(s.t1)}`).join(', ')}</span>
          <span className="ct-tl-t" aria-hidden="true">
            {l.spans.map((s, j) => <i key={j} className={s.state} data-tip={s.label} style={vars({ left: s.t0 / T * 100 + '%', width: Math.max(0.6, (s.t1 - s.t0) / T * 100) + '%', '--h': hue(l.agent.type), '--d': (i * 3 + j) * 60 + 'ms' })} />)}
            {b.now != null && st !== 'done' && <b className="ct-now" style={{ left: b.now / T * 100 + '%' }} />}
          </span>
        </div>
      ))}
      <div className="ct-tl-r ax" aria-hidden="true"><span className="ct-tl-a" /><span className="ct-tl-t">{ticks.map(t => <em key={t} style={{ left: t / T * 100 + '%' }}>{clock(t)}</em>)}</span></div>
    </div>
  );
}

function ConflictBody({ block: b, state: st, act }: BlockProps<ConflictBlock>) {
  const done = st === 'done' || b.picked != null;
  const side = (x: ConflictBlock['a'], k: 'a' | 'b') => (
    <div className={cx('ct-side', b.picked === k && 'won', b.picked != null && b.picked !== k && 'lost')}>
      <div className="ct-side-h"><Mark type={x.agent.type} s={14} /><b>{x.agent.id}</b><span>{x.title}</span>{b.picked === k && <span className="ct-sr">(picked)</span>}</div>
      {x.code && <pre className="ct-snip" dir="ltr" tabIndex={0}><Code text={x.code} lang={x.lang || 'ts'} /></pre>}
    </div>
  );
  const opts = b.options || [`Use ${b.a.agent.id}'s`, `Use ${b.b.agent.id}'s`];
  return (
    <>
      <div className="ct-vs">{side(b.a, 'a')}{side(b.b, 'b')}</div>
      <div className="ct-q">{b.question}</div>
      {!done && <div className="ct-acts">{opts.map((o, i) => <Btn key={o} kind={i ? undefined : 'ink'} k={String(i + 1)} onClick={() => act('pick', i === 0 ? 'a' : i === 1 ? 'b' : o)}>{o}</Btn>)}</div>}
    </>
  );
}

function ChoiceBody({ block: b, state: st, act }: BlockProps<ChoiceBlock>) {
  const [p, setP] = useState(b.picked ?? null);
  useEffect(() => setP(b.picked ?? null), [b.picked]);
  const open = st === 'waiting' && p == null, qid = useId();
  return (
    <div className="ct-choice" role="radiogroup" aria-labelledby={b.question ? qid : undefined} aria-label={b.question ? undefined : 'Pick one'}>
      {b.question && <div className="ct-q" id={qid}>{b.question}</div>}
      {(b.options || []).map((o, i) => (
        <button key={o.id} type="button" role="radio" aria-checked={p === o.id} className={cx('ct-opt', p != null && p !== o.id && 'off')} disabled={!open}
          onClick={() => { setP(o.id); act('pick', o.id); }}>
          <kbd aria-hidden="true">{i + 1}</kbd><span className="ct-opt-t"><b>{o.label}</b>{o.detail && <span>{o.detail}</span>}</span>{o.cost && <span className="ct-dim">{o.cost}</span>}{p === o.id && <Icon i="check" s={12} />}
        </button>
      ))}
    </div>
  );
}

function CostBody({ block: b, state: st, act }: BlockProps<CostBlock>) {
  const items = b.items || [], sum = items.reduce((n, x) => n + x.cost, 0) || b.spent || 1;
  const cap = b.cap, spent = b.spent != null ? b.spent : sum, near = !!cap && spent / cap >= 0.8;
  return (
    <>
      <div className="ct-cost">
        <div className="ct-big"><b>{money(spent)}</b>{cap ? <span>of {money(cap)}</span> : null}<span className="ct-dim">{[b.tokens ? `${(b.tokens / 1e6).toFixed(1)}M tokens` : '', b.agents ? plural(b.agents, 'agent') : ''].filter(Boolean).join(' · ')}</span></div>
        <div className="ct-track" aria-hidden="true"><div className="ct-bar" style={{ width: cap ? Math.min(100, spent / cap * 100) + '%' : '100%' }}>{items.map(x => <i key={x.type} style={vars({ flex: x.cost, '--h': hue(x.type) })} />)}</div></div>
        <ul className="ct-legend">{items.map(x => <li key={x.type}><Mark type={x.type} s={12} />{typeOf(x.type)[0]}<span className="ct-dim">{money(x.cost)}</span></li>)}</ul>
      </div>
      {st === 'waiting' && near && cap && <div className="ct-acts"><Btn kind="ink" onClick={() => act('raise', cap * 2)}>Raise the cap to {money(cap * 2)}</Btn><Btn onClick={() => act('stop')}>Stop at the cap</Btn></div>}
    </>
  );
}

/* a small diagram: nodes on a 0 to 100 grid, curved edges that flow while the Captain works */
function DiagramBody({ block: b, state: st, act }: BlockProps<DiagramBlock>) {
  const nodes = b.nodes || [], edges = b.edges || [], W = 720, H = b.h || 220, NW = 60, mid = useId().replace(/:/g, '');
  const at: Record<string, [number, number]> = Object.fromEntries(nodes.map(n => [n.id, [n.x / 100 * W, n.y / 100 * H]]));
  const label = nodes.find(n => n.id) ? `Diagram: ${edges.map(e => `${nodes.find(n => n.id === e.from)?.label || e.from} to ${nodes.find(n => n.id === e.to)?.label || e.to}${e.label ? ` (${e.label})` : ''}`).join('; ')}` : 'Diagram';
  return (
    <>
      <div className="ct-dia" dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} className={cx(st !== 'done' && 'flow')} role="img" aria-label={label}>
          <defs><marker id={mid} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={8} markerHeight={8} orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" className="ct-ah" /></marker></defs>
          {edges.map((e, i) => {
            const [x1, y1] = at[e.from] || [0, 0], [x2, y2] = at[e.to] || [0, 0], v = Math.abs(y2 - y1) > Math.abs(x2 - x1);
            let d: string, lx: number, ly: number, anchor: 'middle' | 'start' | 'end' = 'middle';
            if (v) { const sy = y2 > y1 ? 1 : -1, a1 = y1 + sy * 18, a2 = y2 - sy * 20; d = `M${x1} ${a1}C${x1} ${(a1 + a2) / 2} ${x2} ${(a1 + a2) / 2} ${x2} ${a2}`; lx = (x1 + x2) / 2 + 10; ly = (y1 + y2) / 2 + 4; anchor = 'start'; }
            else { const sx = x2 > x1 ? 1 : -1, a1 = x1 + sx * NW, a2 = x2 - sx * (NW + 2), flat = Math.abs(y1 - y2) < 4; d = flat ? `M${a1} ${y1}L${a2} ${y2}` : `M${a1} ${y1}C${(a1 + a2) / 2} ${y1} ${(a1 + a2) / 2} ${y2} ${a2} ${y2}`; lx = (a1 + a2) / 2 + (flat ? 0 : sx * 8); ly = flat ? y1 - 8 : (y1 + y2) / 2 + 4; anchor = flat ? 'middle' : sx > 0 ? 'start' : 'end'; }
            return <g key={i}><path d={d} className={cx('ct-e', e.hot && 'hot')} markerEnd={`url(#${mid})`} />{e.label && <text x={lx} y={ly} className="ct-el" textAnchor={anchor}>{e.label}</text>}</g>;
          })}
          {nodes.map(n => { const [x, y] = at[n.id]!; return <g key={n.id} className={cx('ct-n', n.kind)} transform={`translate(${x - NW} ${y - 18})`}><rect width={NW * 2} height={36} rx={4} /><text x={NW} y={22}>{n.label}</text></g>; })}
        </svg>
      </div>
      {st === 'waiting' && <div className="ct-acts"><Btn kind="ink" k="↵" onClick={() => act('approve')}>This is right</Btn><Btn onClick={() => act('changes')}>Change it</Btn></div>}
    </>
  );
}

/** The built-in block bodies, by type. Pass `blocks` to the transcript to add kinds or replace these. */
export const BODIES: Record<string, React.ComponentType<BlockProps<any>>> = {
  text: TextBody, thinking: ThinkingBody, plan: PlanBody, swarm: SwarmBody, diff: DiffBody, files: FilesBody, terminal: TerminalBody,
  preview: PreviewBody, tests: TestsBody, timeline: TimelineBody, conflict: ConflictBody, choice: ChoiceBody, cost: CostBody, diagram: DiagramBody,
};
const BARE: Record<string, 1> = { text: 1, thinking: 1 };

/* what a finished block says about itself in its header */
function meta(b: Block): ReactNode {
  switch (b.type) {
    case 'plan': return `${plural((b.steps || []).length, 'step')} · ${plural((b.steps || []).reduce((n, s) => n + (s.agents || 1), 0), 'agent')}`;
    case 'swarm': return swarmMeta(b);
    case 'diff': case 'files': { const f = b.files || []; return <>{plural(f.length, 'file')} <PM add={f.reduce((n, x) => n + (x.add || 0), 0)} del={f.reduce((n, x) => n + (x.del || 0), 0)} /></>; }
    case 'timeline': return dur(b.ms || 0);
    case 'preview': return b.url;
    default: return null;
  }
}

/* ---------- a block: the shell every kind shares ---------- */
/** One block with its header (state, title, who made it), copy and permalink, folding, and keys: digits answer, Enter takes the main action. */
export const BlockView = memo(function BlockView({ block: b, turn }: { block: Block; turn: State }) {
  const ctx = useContext(TranscriptContext);
  const st: State = b.state || 'done';
  const [ok, setOk] = useState('');
  const [fold, setFold] = useState(!!b.folded);
  const ids = useId(), bodyId = 'ctb' + ids.replace(/:/g, ''), titleId = bodyId + 't';
  const act = useCallback((action: string, value?: unknown) => ctx.act({ block: b.id, type: b.type, action, value }), [ctx, b.id, b.type]);
  const Body = (ctx.blocks && ctx.blocks[b.type]) || BODIES[b.type];
  const bare = !!BARE[b.type] && !(ctx.blocks && ctx.blocks[b.type] && !BODIES[b.type]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const flash = (k: string) => { setOk(k); clearTimeout(t.current); t.current = setTimeout(() => setOk(''), 1200); };
  if (!Body) return null;
  const tools = (
    <>
      <button type="button" className="ct-ib" data-tip={ok === 'c' ? 'Copied' : 'Copy'} aria-label={ok === 'c' ? 'Copied' : 'Copy'} onClick={() => { copyText(toText(b)).then(ok => ok && flash('c')); }}><Icon i={ok === 'c' ? 'check' : 'copy'} /></button>
      <button type="button" className="ct-ib" data-tip={ok === 'l' ? 'Link copied' : 'Copy link'} aria-label={ok === 'l' ? 'Link copied' : 'Copy link'}
        onClick={() => { const u = location.href.split('#')[0] + '#ct-' + b.id; copyText(u).then(ok => ok && flash('l')); try { history.replaceState(null, '', '#ct-' + b.id); } catch { /* sandboxed */ } ctx.onLink && ctx.onLink(b.id); }}><Icon i={ok === 'l' ? 'check' : 'link'} /></button>
    </>
  );
  const keys = (e: RKeyboardEvent<HTMLDivElement>) => {
    const tg = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || tg.closest('input,textarea,[role=slider]')) return;
    const root = e.currentTarget;
    if (/^[1-9]$/.test(e.key)) { const btn = root.querySelectorAll<HTMLButtonElement>('.ct-acts .ct-b, .ct-opt')[+e.key - 1]; if (btn && !btn.disabled) { btn.click(); e.preventDefault(); } }
    else if (e.key === 'Enter' && tg === root) { const pbtn = root.querySelector<HTMLButtonElement>('.ct-b-ink'); if (pbtn) { pbtn.click(); e.preventDefault(); } }
  };
  const ghost = st === 'thinking' && b.type !== 'thinking';
  const word = st === 'done' ? null : stateWord(b, st);
  const by = b.by || (st === 'delegating' ? b.to : null);
  const byl: AgentRef[] = by ? (Array.isArray(by) ? by : [by]) : [];
  return (
    <div id={'ct-' + b.id} className={cx('ct-blk', 'ct-' + b.type, 'is-' + st, bare && 'bare')} data-block={b.id} data-state={st}
      role={bare ? undefined : 'group'} aria-labelledby={bare ? undefined : titleId} tabIndex={st === 'waiting' ? 0 : -1} onKeyDown={keys}>
      {!bare && (
        <div className="ct-bh">
          <button type="button" className="ct-bt" onClick={() => setFold(!fold)} aria-expanded={!fold} aria-controls={bodyId}>
            {word && <StateGlyph s={st} />}
            <span className="n" id={titleId}>{b.title || TITLES[b.type] || b.type.replace(/^x-/, '')}</span>
            {word ? <span className={cx('w', st === 'waiting' && 'ct-acc')}>{word}{b.since && st !== 'waiting' ? <> <Since at={b.since} /></> : null}</span> : <span className="w">{meta(b)}</span>}
            <span className={cx('ct-chev', !fold && 'open')}><Icon i="chev" s={12} /></span>
          </button>
          {byl.length > 0 && (
            <span className="ct-by">
              {byl.slice(0, 4).map((a, i) => <span key={a.id} className="ct-byi" style={vars({ '--d': i * 120 + 'ms' })}><Mark type={a.type} s={14} />{i === 0 && <span>{byl.length > 1 ? `${a.id} +${byl.length - 1}` : a.id}</span>}</span>)}
            </span>
          )}
          <span className="ct-tools">{tools}</span>
        </div>
      )}
      {bare && <span className="ct-tools float">{tools}</span>}
      <div id={bodyId} className={cx('ct-bb', st === 'planning' && 'draft', st === 'reviewing' && 'scan')} hidden={fold} aria-busy={ghost || undefined}>
        {!fold && (ghost ? <Ghost type={b.type} id={b.id} /> : <Body block={b} state={st} turn={turn} act={act} />)}
      </div>
    </div>
  );
});

/* ---------- turns ---------- */
/** The Captain's mark: big at the head of a turn, stepping while it works. */
export const CaptainMark = memo(function CaptainMark({ s = 32, work }: { s?: number; work?: boolean }) {
  return <span className={cx('ct-cap', work && 'work')}><Mark type="captain" s={s} work={work} /></span>;
});
export function YouTurn({ message: m }: { message: YouMessage }) {
  return <div className="ct-you"><div className="ct-you-b"><Prose text={m.text} /></div>{m.note && <div className="ct-you-n">{m.note}</div>}</div>;
}
export function CaptainTurn({ message: m, name }: { message: CaptainMessage; name: string }) {
  const st = m.state || 'done', live = st !== 'done';
  return (
    <div className={cx('ct-turn', live && 'live')}>
      <div className="ct-th">
        <CaptainMark s={32} work={live && st !== 'waiting'} />
        <span className="n">{m.name || name}</span>
        {live && <span className={cx('w', st === 'waiting' && 'ct-acc')}><StateGlyph s={st} />{STATES[st] || st}{m.since && st !== 'waiting' ? <Since at={m.since} fmt={clock} /> : null}</span>}
      </div>
      <div className="ct-tb">{(m.blocks || []).map(b => <BlockView key={b.id} block={b} turn={st} />)}</div>
      {!live && m.ms != null && <div className="ct-ev">{[`Worked for ${dur(m.ms)}`, m.agents ? plural(m.agents, 'agent') : '', m.cost != null ? money(m.cost) : ''].filter(Boolean).join(' · ')}</div>}
    </div>
  );
}
export function EventTurn({ message: m }: { message: EventMessage }) {
  return <div className={cx('ct-ev', m.tone)}>{m.tone === 'bad' && <Icon i="x" s={12} />}{m.text}</div>;
}
