import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="sec">
      <h3 className="sec__title">{title}</h3>
      {hint ? <p className="sec__hint">{hint}</p> : null}
      <div className="sec__body">{children}</div>
    </section>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <label className="ctl ctl--slider">
      <span className="ctl__head">
        <span>{label}</span>
        <span className="ctl__val">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint ? <span className="ctl__hint">{hint}</span> : null}
    </label>
  );
}

export function Switch({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <button
      type="button"
      className={`switch ${checked ? 'is-on' : ''}`}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="switch__track" aria-hidden>
        <span className="switch__thumb" />
      </span>
      <span className="switch__text">
        <span>{label}</span>
        {hint ? <span className="ctl__hint">{hint}</span> : null}
      </span>
    </button>
  );
}

export function Segmented({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  label?: string;
}) {
  return (
    <div className="ctl">
      {label ? <span className="ctl__head"><span>{label}</span></span> : null}
      <div className="seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={o.value === value ? 'is-on' : ''}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="ctl ctl--color">
      <span className="ctl__head">
        <span>{label}</span>
        <span className="ctl__val ctl__val--mono">{value.toUpperCase()}</span>
      </span>
      <span className="colorfield">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      </span>
    </label>
  );
}

export function TextCommit({
  value,
  onCommit,
  placeholder,
  label,
  hint,
}: {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
  label?: string;
  hint?: string;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="ctl">
      {label ? <span className="ctl__head"><span>{label}</span></span> : null}
      <input
        data-cursor-text
        className="text"
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onCommit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
      />
      {hint ? <span className="ctl__hint">{hint}</span> : null}
    </label>
  );
}
