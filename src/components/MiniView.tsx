import { useRef } from 'react';
import { useFrame, useApp } from '../lib/hooks';
import { clockDigits, dateLine, phaseLabel, remainingOf, splitStopwatch, splitTime, stopwatchElapsed } from '../lib/format';
import { actions } from '../lib/store';
import { FlipClock } from './FlipClock';
import { Icon } from './Icon';

function miniData(s: ReturnType<typeof useApp>) {
  if (s.mode === 'pomodoro') {
    return {
      value: splitTime(remainingOf(s.pomodoro, s.now)),
      label: phaseLabel(s.pomodoro.phase),
      sub: `Round ${(s.pomodoro.round % s.settings.pomodoro.rounds) + 1}/${s.settings.pomodoro.rounds}`,
      running: s.pomodoro.running,
    };
  }
  if (s.mode === 'timer') {
    return {
      value: splitTime(remainingOf(s.timer, s.now)),
      label: s.timer.label || 'Timer',
      sub: s.timer.running ? 'Running' : 'Paused',
      running: s.timer.running,
    };
  }
  if (s.mode === 'stopwatch') {
    return {
      value: splitStopwatch(stopwatchElapsed(s.stopwatch, s.now)).main,
      label: 'Stopwatch',
      sub: s.stopwatch.laps.length ? `${s.stopwatch.laps.length} laps` : 'Ready',
      running: s.stopwatch.running,
    };
  }
  return {
    value: clockDigits(s.now, s.settings.hour12, s.settings.showSeconds),
    label: dateLine(s.now),
    sub: '',
    running: false,
  };
}

export function MiniView({
  inPip = false,
  onOpenSettings,
}: {
  inPip?: boolean;
  onOpenSettings?: () => void;
}) {
  const s = useApp();
  const { value, label, sub, running } = miniData(s);
  const csRef = useFrameCentis(s.mode === 'stopwatch' && s.stopwatch.running);

  return (
    <div className={`mini glass ${inPip ? 'mini--pip' : ''}`}>
      <div className="mini__body">
        <div className="mini__meta">
          <span className="mini__dot" aria-hidden />
          <span className="mini__label">{label}</span>
          {sub ? <span className="mini__sub">{sub}</span> : null}
        </div>
        <div className="mini__digits">
          <FlipClock value={value} size="mini" />
          {s.mode === 'stopwatch' ? <span className="mini__centis" ref={csRef} /> : null}
        </div>
      </div>
      <div className="mini__actions">
        <button
          type="button"
          className="mbtn mbtn--primary"
          onClick={actions.toggleRun}
          aria-label={running ? 'Pause' : 'Start'}
          title={running ? 'Pause (space)' : 'Start (space)'}
        >
          <Icon name={running ? 'pause' : 'play'} size={18} />
        </button>
        <button type="button" className="mbtn" onClick={actions.resetCurrent} aria-label="Reset" title="Reset (R)">
          <Icon name="reset" size={17} />
        </button>
        {!inPip && onOpenSettings ? (
          <button type="button" className="mbtn" onClick={onOpenSettings} aria-label="Customize" title="Customize">
            <Icon name="settings" size={17} />
          </button>
        ) : null}
        {!inPip ? (
          <button
            type="button"
            className="mbtn"
            onClick={() => actions.toggleCompact(false)}
            aria-label="Expand"
            title="Back to full view (C)"
          >
            <Icon name="expand" size={16} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function useFrameCentis(active: boolean) {
  const s = useApp();
  const ref = useRefSpan();
  useFrame((now) => {
    if (!ref.current) return;
    if (!active) {
      ref.current.textContent = '';
      return;
    }
    const { centis } = splitStopwatch(stopwatchElapsed(s.stopwatch, now));
    ref.current.textContent = `.${centis}`;
  });
  return ref;
}

function useRefSpan() {
  return useRef<HTMLSpanElement>(null);
}
