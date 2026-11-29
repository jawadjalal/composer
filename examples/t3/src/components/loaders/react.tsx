'use client';
/* Captain loaders for React. makeLoader(def) turns any loader definition into a component.
   The server renders a sized, labelled box; the motion mounts on the client, so there is no layout shift. */
import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react';
import { mount, sizeOf, type Instance, type LoaderDef, type LoaderProps } from './core';

export interface LoaderComponentProps extends LoaderProps {
  /** show the label as visible text beside the loader (it is always there for screen readers) */
  showLabel?: boolean;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

const SR: CSSProperties = {
  position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden',
  clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
};

export function makeLoader<S>(def: LoaderDef<S>) {
  function Loader(props: LoaderComponentProps): ReactElement {
    const { className, style, id, showLabel, ...rest } = props;
    const art = useRef<HTMLSpanElement>(null);
    const inst = useRef<Instance | null>(null);
    const latest = useRef<LoaderProps>(rest);
    latest.current = rest;

    useEffect(() => {
      const el = art.current;
      if (!el) return;
      const i = mount(el, def, latest.current);
      inst.current = i;
      return () => { i.destroy(); inst.current = null; };
    }, []);

    const key = JSON.stringify(rest);
    useEffect(() => { inst.current?.update(latest.current); }, [key]);

    const { w, h, text } = sizeOf(def, rest);
    const label = (rest.done && rest.doneLabel) || rest.label || def.label || 'Loading';
    const words = rest.text == null ? label : Array.isArray(rest.text) ? rest.text.reduce((a, b) => (b.length > a.length ? b : a), '') : rest.text;
    const box: CSSProperties = text
      ? { display: 'inline-block', fontSize: h / 2, lineHeight: 1, minWidth: `${words.length * .62}em`, minHeight: '1em' }
      : { display: 'inline-block', width: w, height: h, flex: 'none' };

    return (
      <span
        role="status"
        aria-live="polite"
        id={id}
        className={className ? `cl ${className}` : 'cl'}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '.5em', position: 'relative', verticalAlign: 'middle', ...style }}
      >
        <span ref={art} aria-hidden="true" className="cl-art" style={{ position: 'relative', ...box }} />
        {showLabel ? <span className="cl-label">{label}</span> : <span style={SR}>{label}</span>}
      </span>
    );
  }
  Loader.displayName = def.name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
  return Loader;
}
