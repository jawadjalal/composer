'use client';
// The composable parts: Root owns the messages and the list, Viewport draws them as an ARIA feed,
// Announcer reads what matters aloud, and the chips bring the reader back. CaptainTranscript puts them together.
import { createContext, forwardRef, memo, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as RKeyboardEvent, ReactNode } from 'react';
import type { ActionEvent, CaptainMessage, Message, TranscriptHandle, TranscriptProps } from './captain-transcript-types';
import { CaptainMark, CaptainTurn, EventTurn, Icon, StateGlyph, TranscriptContext, YouTurn } from './captain-transcript-blocks';
import type { TranscriptContextValue } from './captain-transcript-blocks';
import { cx, DOM, useAnnouncements, useIsoLayoutEffect, useTranscriptList } from './captain-transcript-core';
import type { ListRow, UseTranscriptList } from './captain-transcript-core';
import { CSS } from './captain-transcript-styles';
import { TOKENS } from './captain-transcript-tokens';

/* ---------- styles: injected once, unless the page already has them ---------- */
let injected = false;
function useStyles(on: boolean, el: React.RefObject<HTMLElement | null>) {
  useIsoLayoutEffect(() => {
    if (!on || injected || !DOM) return;
    injected = true;
    const cs = el.current ? getComputedStyle(el.current) : null;
    if (cs && cs.getPropertyValue('--captain-transcript-gutter').trim()) return; // styles.css is already on the page
    const add = (id: string, text: string) => { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = text; document.head.prepend(s); };
    add('captain-transcript-css', CSS);
    if (!getComputedStyle(document.documentElement).getPropertyValue('--captain-ground').trim()) add('captain-tokens-css', TOKENS);
  }, [on]);
}

/* ---------- the list context ---------- */
interface ListContextValue {
  list: UseTranscriptList;
  messages: Message[];
  name: string;
  label: string;
}
const ListContext = createContext<ListContextValue | null>(null);
/** The list state from inside a Transcript.Root: rows, scroll position, chips. For your own parts. */
export function useTranscript(): ListContextValue {
  const c = useContext(ListContext);
  if (!c) throw new Error('useTranscript() must be used inside <Transcript.Root>.');
  return c;
}

/* ---------- Root ---------- */
export interface RootProps extends TranscriptProps { children?: ReactNode }
/**
 * Owns the messages (controlled with `messages`, or uncontrolled with `defaultMessages` and the handle's
 * append and update), the virtual list, theme, accent and direction. Put Viewport, the chips and Announcer inside.
 */
export const Root = forwardRef<TranscriptHandle, RootProps>(function Root(props, ref) {
  const { messages: controlled, defaultMessages, onAction, theme, accent, name = 'Captain', width, overscan = 800, blocks, onLink, label = 'Conversation with the Captain', dir, injectStyles = true, className, style, children } = props;
  const [own, setOwn] = useState<Message[]>(() => defaultMessages || []);
  const messages = controlled || own;
  const msgRef = useRef(messages); msgRef.current = messages;
  // styles go in before the list measures its scroller: unstyled, the scroller is as tall as the whole thread
  const box = useRef<HTMLDivElement>(null);
  useStyles(injectStyles, box);
  const list = useTranscriptList(messages, overscan);

  const cb = useRef(onAction); cb.current = onAction;
  const ctx = useMemo<TranscriptContextValue>(() => ({ act: (e: ActionEvent) => cb.current && cb.current(e), onLink, blocks, name }), [onLink, blocks, name]);

  useImperativeHandle(ref, () => ({
    scrollToBlock: list.scrollToBlock,
    scrollToEnd: list.scrollToEnd,
    append: (...m: Message[]) => { if (controlled) warn('append'); else setOwn(x => [...x, ...m]); },
    update: (id, patch) => {
      if (controlled) { warn('update'); return; }
      setOwn(x => { const i = x.findIndex(m => m.id === id); if (i < 0) return x; const n = x.slice(); n[i] = typeof patch === 'function' ? patch(x[i]!) : ({ ...x[i]!, ...patch } as Message); return n; });
    },
    get messages() { return msgRef.current; },
    get element() { return box.current; },
  }), [list.scrollToBlock, list.scrollToEnd, controlled]);

  // a permalink in the address bar scrolls to its block once
  useEffect(() => { if (DOM && /^#ct-/.test(location.hash)) list.scrollToBlock(decodeURIComponent(location.hash.slice(4)), false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lc = useMemo<ListContextValue>(() => ({ list, messages, name, label }), [list, messages, name, label]);
  const st: CSSProperties = { ...(accent ? { ['--captain-accent' as string]: accent } : null), ...(width ? { ['--captain-transcript-width' as string]: width + 'px' } : null), ...style };
  return (
    <TranscriptContext.Provider value={ctx}>
      <ListContext.Provider value={lc}>
        <div ref={box} className={cx('ct', className)} data-theme={theme} dir={dir} style={st}>{children}</div>
      </ListContext.Provider>
    </TranscriptContext.Provider>
  );
});
const warn = (f: string) => { if (typeof console !== 'undefined') console.warn(`captain-transcript: ${f}() only works without the messages prop. Change messages instead.`); };

/* ---------- Viewport: the scrolling feed ---------- */
const Row = memo(function Row({ message: m, fresh, skim, height, pos, size, name }: ListRow & { pos: number; size: number; name: string }) {
  if (skim) return <div className="ct-row ct-skim" data-id={m.id} data-skim="" aria-hidden="true" style={{ height }}><i /><i /><i /></div>;
  const lab = m.role === 'you' ? 'You' : m.role === 'captain' ? (m.name || name) : undefined;
  const busy = m.role === 'captain' && (m.state || 'done') !== 'done' && m.state !== 'waiting';
  return (
    <article className={cx('ct-row', fresh && 'new')} data-role={m.role} data-id={m.id} aria-posinset={pos} aria-setsize={size} aria-label={lab} aria-busy={busy || undefined} tabIndex={-1}>
      {m.role === 'you' ? <YouTurn message={m} /> : m.role === 'captain' ? <CaptainTurn message={m} name={name} /> : <EventTurn message={m} />}
    </article>
  );
});
export interface ViewportProps { empty?: ReactNode; className?: string }
/** The scrolling thread. Only rows near the screen are in the DOM. PageDown and PageUp move between messages. */
export function Viewport({ empty, className }: ViewportProps) {
  const { list, messages, name, label } = useTranscript();
  const keys = useCallback((e: RKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'PageDown' && e.key !== 'PageUp') return;
    // fields and scrolling code keep their own paging
    if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),.ct-code-b,.ct-snip,.ct-term-o')) return;
    const art = (e.target as HTMLElement).closest('article');
    if (!art || !art.parentElement) return;
    let n = (e.key === 'PageDown' ? art.nextElementSibling : art.previousElementSibling) as HTMLElement | null;
    while (n && n.tagName !== 'ARTICLE') n = (e.key === 'PageDown' ? n.nextElementSibling : n.previousElementSibling) as HTMLElement | null;
    if (n) { e.preventDefault(); n.focus(); n.scrollIntoView({ block: 'nearest' }); }
  }, []);
  const last = messages[messages.length - 1] as CaptainMessage | undefined;
  const busy = !!last && last.role === 'captain' && (last.state || 'done') !== 'done' && last.state !== 'waiting';
  return (
    <div className={cx('ct-sc', className)} ref={list.scrollRef} onScroll={list.onScroll} onKeyDown={keys}>
      {messages.length === 0 && (empty ?? <div className="ct-empty"><CaptainMark s={48} /><span>Tell the {name} what to build.</span></div>)}
      <div className="ct-in" style={{ paddingTop: list.padTop, paddingBottom: list.padBottom }}>
        <div ref={list.rowsRef} className="ct-rows" role="feed" aria-label={label} aria-busy={busy || undefined}>
          {list.rows.map((r, i) => <Row key={r.message.id} {...r} pos={list.start + i + 1} size={messages.length} name={name} />)}
        </div>
      </div>
    </div>
  );
}

/* ---------- chips ---------- */
/** Holds the chips at the bottom of the transcript. */
export function Float({ children }: { children?: ReactNode }) { return <div className="ct-float">{children}</div>; }
/** Shows when the reader has scrolled up. Says how many messages arrived meanwhile. */
export function JumpToLatest({ children }: { children?: (unseen: number) => ReactNode }) {
  const { list } = useTranscript();
  if (list.atBottom) return null;
  return <button type="button" className="ct-chip" onClick={() => list.scrollToEnd(true)}><Icon i="down" s={12} />{children ? children(list.unseen) : list.unseen > 0 ? `${list.unseen} new` : 'Jump to latest'}</button>;
}
/** Shows when a block below the screen is waiting on you, and takes you to it. */
export function NeedsYou({ children }: { children?: (count: number) => ReactNode }) {
  const { list } = useTranscript();
  const w = list.waitingBelow;
  if (!w.length) return null;
  return <button type="button" className="ct-chip acc" onClick={() => { const [i, id] = w[w.length - 1]!; list.scrollToIndex(i, id, true); }}><StateGlyph s="waiting" />{children ? children(w.length) : `${w.length} needs you`}</button>;
}

/* ---------- Announcer ---------- */
/**
 * A visually hidden live log for screen readers: the Captain's state changes, blocks that start waiting
 * on you, replies once they finish streaming, and test results. Never word by word.
 */
export function Announcer() {
  const { messages, name } = useTranscript();
  const log = useAnnouncements(messages, name);
  return <div className="ct-sr" role="log" aria-live="polite" aria-relevant="additions">{log.map(a => <p key={a.id}>{a.text}</p>)}</div>;
}

/* ---------- the whole thing ---------- */
/** The transcript with every part in place. Use the parts under `Transcript` to arrange your own. */
export const CaptainTranscript = forwardRef<TranscriptHandle, TranscriptProps>(function CaptainTranscript({ empty, children, ...p }, ref) {
  return (
    <Root ref={ref} {...p}>
      <Viewport empty={empty} />
      <Float><NeedsYou /><JumpToLatest /></Float>
      <Announcer />
      {children}
    </Root>
  );
});

export const Transcript = { Root, Viewport, Float, JumpToLatest, NeedsYou, Announcer };
