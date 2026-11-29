'use client';
import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState,
  type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as RKeyboardEvent, type ReactNode, type TextareaHTMLAttributes,
} from 'react';
import { useComposer, type ComposerApi } from './captain-composer-core';
import { STYLES } from './captain-composer-styles';
import type { ComposerOptions, Mention, MentionItem } from './captain-composer-types';
import { BRANDS, findBrand, type Brand } from './captain-composer-brands';
import { MARKS, TYPE_MARK, type MarkName } from './captain-composer-marks';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
/** Your handler runs first; the composer's runs unless yours called preventDefault. */
function chain<E extends { defaultPrevented: boolean }>(yours: ((e: E) => void) | undefined, ours: ((e: E) => void) | undefined) {
  return (e: E) => { yours?.(e); if (!e.defaultPrevented) ours?.(e); };
}
/** Both always run: for bookkeeping (the drag depth) that must not be skipped when your handler calls preventDefault. */
function both<E>(yours: ((e: E) => void) | undefined, ours: (e: E) => void) {
  return (e: E) => { yours?.(e); ours(e); };
}
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* ---------- context ---------- */
const Ctx = createContext<ComposerApi | null>(null);
const NO_BRANDS: readonly Brand[] = [];
const BrandsCtx = createContext<readonly Brand[]>(NO_BRANDS);
/** The composer's state and actions, inside `Composer.Root`. */
export function useComposerContext(): ComposerApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('Composer parts must be inside <Composer.Root>.');
  return c;
}

/* ---------- small pieces ---------- */
// Enter sends without animation: the send box takes its new state in one frame, then transitions come back
function instant(from: HTMLElement) {
  const b = from.closest('.cap-composer')?.querySelector<HTMLElement>('.cap-send');
  if (!b) return;
  b.setAttribute('data-instant', '');
  requestAnimationFrame(() => requestAnimationFrame(() => b.removeAttribute('data-instant')));
}

function Icon({ d, size = 14 }: { d: string; size?: number }) {
  return <svg className="cap-icon" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true"><path d={d} /></svg>;
}
const I = {
  plus: 'M7.25 2h1.5v5.25H14v1.5H8.75V14h-1.5V8.75H2v-1.5h5.25z',
  chev: 'M4.2 6l3.8 3.8L11.8 6l1 1L8 11.8 3.2 7z',
  x: 'M4.3 3.2L8 6.9l3.7-3.7 1.1 1.1L9.1 8l3.7 3.7-1.1 1.1L8 9.1l-3.7 3.7-1.1-1.1L6.9 8 3.2 4.3z',
  file: 'M4 1.5h5.2L12.5 4.8V14.5H4zM8.5 2.5V5.5h3',
  check: 'M6.4 10.6l6.3-6.3 1.06 1.06L6.4 12.7 2.3 8.6l1.06-1.06z',
  pen: 'M10.9 2.2l2.9 2.9-7.9 7.9H3v-2.9z',
};

/** A 16x16 pixel mark for an agent type. `working` makes the lit pixels shimmer. */
export function Mark({ type, name, size = 14, working, label }: { type?: string; name?: MarkName; size?: number; working?: boolean; label?: string }) {
  const m = MARKS[name ?? TYPE_MARK[type ?? ''] ?? 'cube'];
  return (
    <svg className={cx('cap-mark', working && 'is-working')} viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges"
      style={{ color: type ? `var(--captain-type-${type}, var(--captain-ink-2))` : undefined }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={m.solid} /><path className="lit" d={m.lit} />
    </svg>
  );
}

/** The real brand mark for a model or connector name, or nothing. */
export function BrandMark({ name, size = 14 }: { name?: string; size?: number }) {
  const b = findBrand(name, useContext(BrandsCtx));
  if (!b) return null;
  return <svg className={cx('cap-brand', b.dark && 'is-dark')} viewBox={b.viewBox || '0 0 24 24'} width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: b.svg }} />;
}

/** Close a popover on outside press and Escape; hand focus back to its button. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const close = useCallback((refocus = true) => { setOpen(false); if (refocus) btn.current?.focus(); }, []);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { const t = e.target as Node; if (!panel.current?.contains(t) && !btn.current?.contains(t)) close(false); };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open, close]);
  return { open, setOpen, close, btn, panel };
}

/* ---------- Root ---------- */
export interface RootProps extends ComposerOptions, Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit' | 'defaultValue'> {
  children?: ReactNode;
  /** Give the composer an accessible name (default "Message composer"). */
  label?: string;
  /** Skip the built-in stylesheet, for when you import captain-composer.css yourself or style from scratch. */
  unstyled?: boolean;
  /** The brand marks the model picker can show, matched by `ModelOption.brand` or the label. Import only the ones
   *  you use (`import { claude, openai } from './captain-composer-brands'`); `CaptainComposer` defaults to all 20. */
  brands?: readonly Brand[];
}

/** Holds the state and provides it to every part. Renders a form-like group with a live region for announcements. */
export const Root = /* @__PURE__ */ forwardRef<HTMLDivElement, RootProps>(function Root(props, ref) {
  const {
    value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel,
    children, className, label = 'Message composer', unstyled, brands = NO_BRANDS, onDragEnter, onDragLeave, onDragOver, onDrop, ...rest
  } = props;
  const api = useComposer({ value, defaultValue, onValueChange, status, onSubmit, onStop, disabled, disabledReason, queue, triggers, models, model, defaultModel,
    onModelChange, captain, defaultCaptain, onCaptainChange, accept, maxFileSize, maxAttachments, upload, agentLabel });
  const drop = api.getDropProps();
  return (
    <Ctx.Provider value={api}><BrandsCtx.Provider value={brands}>
      {/* React 19 hoists this into <head> once, however many composers render; SSR-safe */}
      {!unstyled && <style href="captain-composer" precedence="default">{STYLES}</style>}
      <div ref={ref} role="group" aria-label={label} className={cx('cap-composer', className)} data-status={api.status} data-disabled={disabled || undefined} {...rest} data-dragging={drop['data-dragging']} onDragEnter={both(onDragEnter, drop.onDragEnter)} onDragLeave={both(onDragLeave, drop.onDragLeave)} onDragOver={chain(onDragOver, drop.onDragOver)} onDrop={both(onDrop, drop.onDrop)}>
        {children}
        <div id={api.ids.live} className="cap-sr" role="status" aria-live="polite" aria-atomic="true">{api.announcement}</div>
      </div>
    </BrandsCtx.Provider></Ctx.Provider>
  );
});

/* ---------- Input ---------- */
export interface InputProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange'> {
  /** Grows with the text up to this many pixels, then scrolls. Default 240. */
  maxHeight?: number;
}

/** The text field. A textarea, so IME, spellcheck, autofill and screen readers behave natively. */
export const Input = /* @__PURE__ */ forwardRef<HTMLTextAreaElement, InputProps>(function Input({ className, maxHeight = 240, placeholder, onKeyDown, onPaste, onBlur, onSelect, onScroll, ...rest }, ref) {
  const c = useComposerContext();
  const p = c.getInputProps();
  const el = c.inputRef;
  useIso(() => {
    const t = el.current; if (!t) return;
    t.style.height = 'auto'; t.style.height = Math.min(maxHeight, t.scrollHeight) + 'px';
    t.style.overflowY = t.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [c.value, maxHeight]);
  const setRefs = (node: HTMLTextAreaElement | null) => {
    el.current = node;
    if (typeof ref === 'function') ref(node); else if (ref) ref.current = node;
  };
  const busyText = c.busy ? 'Add to the task' : undefined;
  // the empty field says who gets it: the Captain, or with it off, the model you picked
  const cur = c.models.find(m => m.id === c.model) ?? c.models[0];
  const ask = placeholder ?? (c.captain ? 'Ask the Captain' : cur ? `Ask ${cur.label}` : 'Message');
  const hl = useRef<HTMLDivElement>(null);
  const spans = mentionRanges(c.value, c.mentions);
  const sync = () => { if (hl.current && el.current) hl.current.scrollTop = el.current.scrollTop; };
  // the mirror takes the textarea's computed metrics, so the marks sit on the typed text whatever styles reach either
  useIso(() => {
    const h = hl.current, t = el.current; if (!h || !t) return;
    const cs = getComputedStyle(t);
    for (const k of MIRROR) h.style.setProperty(k, cs.getPropertyValue(k));
    sync();
  }, [c.value, spans.length > 0]);
  return (
    <div className="cap-well">
      {spans.length > 0 && (
        <div ref={hl} className="cap-hl" aria-hidden="true">
          {spans.map((r, i) => (r.m ? <mark key={i}>{c.value.slice(r.a, r.b)}</mark> : <span key={i}>{c.value.slice(r.a, r.b)}</span>))}
          {'\u200b'}
        </div>
      )}
      <textarea {...p} ref={setRefs} className={cx('cap-input', className)}
        placeholder={c.disabled && c.disabledReason ? c.disabledReason : c.status !== 'ready' && busyText ? busyText : ask}
        aria-label={rest['aria-label'] ?? 'Message'} {...rest}
        onKeyDown={chain(onKeyDown, e => { if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.nativeEvent.isComposing) instant(e.currentTarget); p.onKeyDown(e); })} onPaste={chain(onPaste, p.onPaste)} onBlur={chain(onBlur, p.onBlur)} onSelect={chain(onSelect, p.onSelect)}
        onScroll={both(onScroll, sync)} />
      <Menu />
    </div>
  );
});

// what a className or style on Input usually changes; the textarea's own UA resets are matched in the CSS
const MIRROR = ['top', 'right', 'bottom', 'left'].map(s => 'padding-' + s).concat('font-family font-size font-weight line-height letter-spacing text-align direction overflow-y'.split(' '));

/** Where each picked mention sits in the text: whole tokens only, so a half-deleted one stops being marked. */
function mentionRanges(value: string, mentions: readonly Mention[]) {
  const hits: { a: number; b: number }[] = [];
  for (const m of mentions) {
    const t = m.trigger + m.label;
    for (let i = value.indexOf(t); i >= 0; i = value.indexOf(t, i + 1)) {
      const before = value[i - 1] ?? ' ', after = value[i + t.length] ?? ' ';
      if (/\s/.test(before) && /\s/.test(after)) hits.push({ a: i, b: i + t.length });
    }
  }
  if (!hits.length) return [];
  // at the same start, the longer mention wins (@Claude Code over @Claude)
  hits.sort((x, y) => x.a - y.a || y.b - x.b);
  const out: { a: number; b: number; m: boolean }[] = [];
  let at = 0;
  for (const h of hits) { if (h.a < at) continue; if (h.a > at) out.push({ a: at, b: h.a, m: false }); out.push({ ...h, m: true }); at = h.b; }
  if (at < value.length) out.push({ a: at, b: value.length, m: false });
  return out;
}

/* ---------- the @ and / menu ---------- */
function ItemMark({ item }: { item: MentionItem }) {
  if (item.kind === 'file') return <span className="cap-im"><Icon d={I.file} /></span>;
  if (item.kind === 'skill') return <span className="cap-im cap-slash" aria-hidden="true">/</span>;
  return <span className="cap-im"><Mark type={item.type ?? 'captain'} /></span>;
}

/** The suggestion list for `@` and `/`. Rendered by `Composer.Input`; you rarely place it yourself. */
export function Menu() {
  const c = useComposerContext();
  if (!c.menu) return null;
  const { items, trigger } = c.menu;
  return (
    <div className="cap-pop cap-menu" {...c.getMenuProps()}>
      {items.length === 0 && <div className="cap-empty" role="presentation">{trigger.char === '/' ? 'No command matches' : 'No match'}</div>}
      {items.map((it, i) => (
        <div key={it.id} className="cap-row" {...c.getOptionProps(i)}>
          <ItemMark item={it} />
          <span className="cap-row-l">{trigger.char === '/' ? '/' : ''}{it.label}</span>
          {it.description && <span className="cap-row-d">{it.description}</span>}
          {it.shortcut && <kbd className="cap-kbd">{it.shortcut}</kbd>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Toolbar and helpers ---------- */
export const Toolbar = /* @__PURE__ */ forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Toolbar({ className, ...rest }, ref) {
  return <div ref={ref} role="toolbar" aria-label="Message options" aria-orientation="horizontal" className={cx('cap-toolbar', className)} {...rest} />;
});
export function Spacer() { return <span className="cap-spacer" aria-hidden="true" />; }

/* ---------- Send ---------- */
/** Send; the same box becomes Stop (a square) while a turn runs. */
export const Send = /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Send({ className, onClick, ...rest }, ref) {
  const c = useComposerContext();
  const p = c.getSendProps();
  return (
    <button ref={ref} {...p} className={cx('cap-send', className)} data-mode={c.sendMode} title={p['aria-label']} {...rest}
      onClick={chain(onClick, () => { p.onClick(); c.focus(); })}>
      <svg className="cap-send-g cap-send-up" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M7 11.5V2.9M3.4 6.5 7 2.9l3.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <svg className="cap-send-g cap-send-stop" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><rect x="2" y="2" width="10" height="10" rx="2" fill="currentColor" /></svg>
    </button>
  );
});

/* ---------- Attachments ---------- */
/** The + button: opens the file picker. */
export const AttachButton = /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function AttachButton({ className, onClick, ...rest }, ref) {
  const c = useComposerContext();
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <button ref={ref} type="button" className={cx('cap-ctl cap-icon-btn', className)} aria-label="Attach files" title="Attach files" disabled={c.disabled} {...rest}
        onClick={chain(onClick, () => file.current?.click())}>
        <Icon d={I.plus} size={15} />
      </button>
      <input ref={file} type="file" multiple hidden tabIndex={-1} aria-hidden="true" accept={c.accept}
        onChange={e => { if (e.target.files) c.addFiles(e.target.files); e.target.value = ''; c.focus(); }} />
    </>
  );
});

const fmt = (b?: number) => (b == null ? '' : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
/** The attached files, each with a remove button. Renders nothing when empty. */
export function Attachments({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.attachments.length) return null;
  return (
    <ul className={cx('cap-atts', className)} aria-label="Attachments">
      {c.attachments.map(a => (
        <li key={a.id} className="cap-att" data-status={a.status}>
          {a.url && a.type?.startsWith('image/') ? <img className="cap-att-img" src={a.url} alt="" /> : <span className="cap-att-ic"><Icon d={I.file} /></span>}
          <span className="cap-att-t">
            <span className="cap-att-n">{a.name}</span>
            <span className="cap-att-m">{a.status === 'error' ? a.error : a.status === 'uploading' ? 'Uploading' : fmt(a.size)}</span>
          </span>
          <button type="button" className="cap-att-x" aria-label={`Remove ${a.name}`} onClick={() => { c.removeAttachment(a.id); c.focus(); }}><Icon d={I.x} size={12} /></button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Model picker ---------- */
/** A button that opens a listbox of models, with real provider marks. */
export function ModelPicker({ className }: { className?: string }) {
  const c = useComposerContext();
  const models = c.models;
  const pop = usePopover();
  const [active, setActive] = useState(0);
  const id = useId();
  const cur = models.find(m => m.id === c.model) ?? models[0];
  useEffect(() => { if (pop.open) { setActive(Math.max(0, models.findIndex(m => m.id === c.model))); pop.panel.current?.focus(); } }, [pop.open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!models.length) return null;
  const choose = (i: number) => { const m = models[i]; if (!m) return; c.setModel(m.id); c.say(`Model: ${m.label}`); pop.close(); };
  const key = (e: RKeyboardEvent) => {
    const n = models.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((active - 1 + n) % n); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(n - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') { e.preventDefault(); pop.close(); }
    else if (e.key === 'Tab') pop.close(false);
  };
  return (
    <div className={cx('cap-anchor', className)}>
      <button ref={pop.btn} type="button" className="cap-ctl" aria-haspopup="listbox" aria-expanded={pop.open} aria-controls={pop.open ? `${id}-lb` : undefined}
        aria-label={`Model: ${cur?.label}`} onClick={() => pop.setOpen(!pop.open)}
        onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pop.setOpen(true); } }}>
        <BrandMark name={cur?.brand ?? cur?.label} />
        <span>{cur?.label}</span>
        <Icon d={I.chev} size={12} />
      </button>
      {pop.open && (
        <div ref={pop.panel} id={`${id}-lb`} className="cap-pop cap-list" role="listbox" aria-label="Model" tabIndex={-1}
          aria-activedescendant={`${id}-o${active}`} onKeyDown={key}>
          {models.map((m, i) => (
            <div key={m.id} id={`${id}-o${i}`} role="option" aria-selected={m.id === c.model} className={cx('cap-row', i === active && 'is-active')}
              onMouseMove={() => setActive(i)} onClick={() => choose(i)}>
              <span className="cap-im"><BrandMark name={m.brand ?? m.label} /></span>
              <span className="cap-row-l">{m.label}</span>
              {m.id === c.model && <span className="cap-row-check"><Icon d={I.check} size={12} /></span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Captain ---------- */
/** The Captain toggle. On, the Captain plans the work and decides the swarm; off, one agent answers. */
export function Captain({ className }: { className?: string }) {
  const c = useComposerContext();
  const on = c.captain !== false;
  // in a custom layout with no captain passed, what the toggle shows is what gets sent
  useEffect(() => { if (c.captain === undefined) c.setCaptain(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className={cx('cap-ctl cap-captain', className)} aria-pressed={on} disabled={c.disabled}
      onClick={() => { c.setCaptain(!on); c.say(on ? 'Captain off' : 'Captain on'); }}>
      <Mark type="captain" />
      <span>Captain</span>
    </button>
  );
}

/* ---------- Queue ---------- */
/** Messages waiting for the turn to end. Each can be edited back into the field or removed. */
export function Queue({ className }: { className?: string }) {
  const c = useComposerContext();
  if (!c.queue.length) return null;
  return (
    <ol className={cx('cap-queue', className)} aria-label={`Queued, ${c.queue.length} waiting`}>
      {c.queue.map((m, i) => (
        <li key={m.id} className="cap-q">
          <span className="cap-q-n cap-num" aria-hidden="true">{i + 1}</span>
          <span className="cap-q-t">{m.text || `${m.attachments.length} file${m.attachments.length === 1 ? '' : 's'}`}</span>
          <button type="button" className="cap-q-b" aria-label={`Edit queued message ${i + 1}`} onClick={() => c.editQueued(m.id)}><Icon d={I.pen} size={12} /></button>
          <button type="button" className="cap-q-b" aria-label={`Remove queued message ${i + 1}`} onClick={() => c.removeQueued(m.id)}><Icon d={I.x} size={12} /></button>
        </li>
      ))}
    </ol>
  );
}

/* ---------- the default layout ---------- */

export interface CaptainComposerProps extends RootProps {
  placeholder?: string;
  /** Hide the Captain toggle. */
  noCaptain?: boolean;
}

/** The field, attach, the model, the Captain and send. Use the parts directly when you want a different layout. */
export const CaptainComposer = /* @__PURE__ */ forwardRef<HTMLDivElement, CaptainComposerProps>(function CaptainComposer(
  { placeholder, noCaptain, brands = BRANDS, ...root }, ref,
) {
  // the toggle starts on when nothing is passed, so the state starts there too
  const defaultCaptain = root.defaultCaptain ?? (noCaptain || root.captain !== undefined ? undefined : true);
  return (
    <Root ref={ref} {...root} brands={brands} defaultCaptain={defaultCaptain}>
      <Attachments />
      <Queue />
      <Input placeholder={placeholder} />
      <Toolbar>
        <AttachButton />
        <ModelPicker />
        {!noCaptain && <Captain />}
        <Spacer />
        <Send />
      </Toolbar>
    </Root>
  );
});

/** The parts, as one namespace: `<Composer.Root>`, `<Composer.Input>`... */
export const Composer = { Root, Input, Menu, Toolbar, Spacer, Send, AttachButton, Attachments, ModelPicker, Captain, Queue };
