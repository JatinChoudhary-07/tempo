import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { clickSound, tickSound } from '../lib/audio';
import { useApp } from '../lib/hooks';
import { FlipCard } from './FlipCard';

export function FlipClock({
  value,
  size = 'clock',
  pulse = false,
}: {
  value: string;
  size?: 'clock' | 'big' | 'mini';
  pulse?: boolean;
}) {
  const { settings } = useApp();
  const animate = !settings.reduceMotion && settings.flipAnim;
  const chars = value.split('');
  const previous = useRef(value);

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    if (settings.flipSound) clickSound();
    if (settings.tickSound) tickSound();
  }, [value, settings.flipSound, settings.tickSound]);

  return (
    <div
      className={`flipclock flipclock--${size} ${pulse ? 'is-running' : ''}`}
      style={{ '--scale': settings.digitScale } as CSSProperties}
      role="timer"
      aria-label={value}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">{value}</span>
      {chars.map((c, i) =>
        c === ':' ? (
          <span key={`colon-${i}`} className="flipclock__colon" aria-hidden="true">
            <i />
            <i />
          </span>
        ) : (
          <FlipCard key={i} value={c} animate={animate} duration={settings.flipMs} />
        ),
      )}
    </div>
  );
}
