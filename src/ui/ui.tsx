import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { toast } from '../kit';
import { cz } from '../lib/cz';
import type { Ending } from '../voice';
import { Icon, type IconName } from './icons';

/* ─── Page ────────────────────────────────────────────────────────── */

const PARENT_NAMES: Record<string, string> = {
  '/': 'Dnes',
  '/practice': 'Procvičování',
  '/exam': 'Maturita',
  '/review': 'Pokrok',
};

export function Back({ to, label, onClick }: { to?: string; label?: string; onClick?: () => void }) {
  const inner = (
    <>
      <Icon name="back" size={18} />
      {label ?? (to ? PARENT_NAMES[to] : undefined) ?? 'Zpět'}
    </>
  );
  return onClick || !to ? (
    <button type="button" className="back" onClick={onClick}>{inner}</button>
  ) : (
    <Link to={to} className="back">{inner}</Link>
  );
}

export function PageHead({ title, sub, back, backLabel, onBack, children }: {
  title: ReactNode;
  sub?: ReactNode;
  /** Path of the parent page (no link when missing). */
  back?: string;
  backLabel?: string;
  onBack?: () => void;
  /** Buttons on the right. */
  children?: ReactNode;
}) {
  return (
    <header>
      {(back || onBack) && <Back to={back} label={backLabel} onClick={onBack} />}
      <div className="page__head">
        <div className="min-w-0 flex-1">
          <h1 className="page__title">{title}</h1>
          {sub && <p className="page__sub">{typeof sub === 'string' ? cz(sub) : sub}</p>}
        </div>
        {children && <div className="flex shrink-0 items-center gap-1.5">{children}</div>}
      </div>
    </header>
  );
}

/** Small heading above a sheet, with an optional link or button on the right. */
export function Label({ children, side, id }: { children: ReactNode; side?: ReactNode; id?: string }) {
  return (
    <div className="label">
      <h2 id={id}>{children}</h2>
      {side}
    </div>
  );
}

/* ─── Rows ────────────────────────────────────────────────────────── */

/** A mark in front of a row: a line icon, or a few letters set in the dictionary face. */
export type Mark = { icon: IconName } | { text: string };

function MarkView({ mark }: { mark: Mark }) {
  return (
    <span className="row__mark" aria-hidden="true">
      {'icon' in mark ? <Icon name={mark.icon} /> : mark.text}
    </span>
  );
}

export function Row({ to, onClick, mark, name, desc, meta, wrap = false, nameLang, disabled }: {
  to?: string;
  onClick?: () => void;
  mark?: Mark;
  name: ReactNode;
  desc?: ReactNode;
  meta?: ReactNode;
  wrap?: boolean;
  nameLang?: 'en';
  disabled?: boolean;
}) {
  const inner = (
    <>
      {mark && <MarkView mark={mark} />}
      <span className="row__text">
        <span className="row__name" lang={nameLang}>{name}</span>
        {desc && <span className={`row__desc${wrap ? ' row__desc--wrap' : ''}`}>{desc}</span>}
      </span>
      {meta !== undefined && meta !== null && meta !== false && <span className="row__meta">{meta}</span>}
    </>
  );
  if (to) return <Link to={to} className="row">{inner}</Link>;
  if (onClick) return <button type="button" className="row" onClick={onClick} disabled={disabled}>{inner}</button>;
  return <div className="row">{inner}</div>;
}

/* ─── Controls ────────────────────────────────────────────────────── */

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
}

export function Seg<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: Choice<T>[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <select className="select" value={value} aria-label={label} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

/** Few options = segmented control, more = native select. */
export function Pick<T extends string>(props: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const chars = props.options.reduce((n, o) => n + o.label.length, 0);
  return props.options.length <= 5 && chars <= 24 ? <Seg {...props} /> : <Select {...props} />;
}

export function FormRow({ label, children, wide = false }: { label: ReactNode; children: ReactNode; wide?: boolean }) {
  const id = useId();
  return (
    <div className={`form__row${wide ? ' form__row--wide' : ''}`} role="group" aria-labelledby={id}>
      <span className="form__label" id={id}>{label}</span>
      {children}
    </div>
  );
}

/** Reads something aloud; `onClick` says how it ended, so the button knows whether it is being heard. */
export function Speak({ onClick, label = 'Přehrát výslovnost', slow = false }: { onClick: () => Promise<Ending>; label?: string; slow?: boolean }) {
  const [on, setOn] = useState(false);
  const run = useRef(0);
  async function hear() {
    const id = ++run.current;
    setOn(true);
    const how = await onClick();
    if (run.current === id) setOn(false);
    if (how === 'failed') toast(navigator.onLine ? 'Nahrávka se nenačetla. Zkus to ještě jednou.' : 'Bez internetu se tahle nahrávka nepustí.', { duration: 3500 });
  }
  return (
    <button type="button" className={`speak${on ? ' is-on' : ''}`} onClick={() => void hear()} aria-label={label} title={label}>
      <Icon name={slow ? 'slow' : 'speak'} />
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd" aria-hidden="true">{children}</kbd>;
}

export function Meter({ value, max = 1, label, color }: { value: number; max?: number; label?: string; color?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="meter" role="img" aria-label={label ?? `${Math.round(pct)} %`}>
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Fold({ title, open = false, children }: { title: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details className="fold" open={open}>
      <summary>{title}</summary>
      <div className="fold__body">{children}</div>
    </details>
  );
}

/** `heading`: the message is the whole page, so its title is the page heading. */
export function Empty({ title, children, action, heading = false }: { title: string; children?: ReactNode; action?: ReactNode; heading?: boolean }) {
  const Title = heading ? 'h1' : 'p';
  return (
    <div className="sheet empty">
      <Title className="empty__title">{title}</Title>
      {children && <div className="empty__text">{children}</div>}
      {action && <div className="empty__do">{action}</div>}
    </div>
  );
}

/** English text: sets the language (screen readers, hyphenation) and with it the serif face. */
export function En({ children, className }: { children: ReactNode; className?: string }) {
  return <span lang="en" className={className}>{children}</span>;
}

/** Focus the element when it appears, without scrolling the page. */
export function useFocusOnMount(ref: React.RefObject<HTMLElement | null>, when = true) {
  useEffect(() => {
    if (!when) return;
    const t = window.setTimeout(() => ref.current?.focus({ preventScroll: true }), 30);
    return () => window.clearTimeout(t);
  }, [ref, when]);
}
