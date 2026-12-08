import { useRef, useState } from 'react';
import { useApp, useFrame } from '../lib/hooks';
import {
  clockDigits,
  dateLine,
  humanDuration,
  last7Days,
  nextAlarmAt,
  parseDuration,
  phaseLabel,
  remainingOf,
  splitStopwatch,
  splitTime,
  stopwatchElapsed,
  todayKey,
  WEEKDAYS,
  WEEKDAY_NAMES,
} from '../lib/format';
import { actions } from '../lib/store';
import type { Alarm } from '../lib/types';
import { FlipClock } from './FlipClock';
import { Icon } from './Icon';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

/* ---------------------------------- shared --------------------------------- */

function Progress({ mode }: { mode: 'pomodoro' | 'timer' }) {
  const s = useApp();
  const fill = useRef<HTMLDivElement>(null);
  useFrame((now) => {
    const t = mode === 'pomodoro' ? s.pomodoro : s.timer;
    const rem = remainingOf(t, now);
    const frac = t.durationMs > 0 ? 1 - rem / t.durationMs : 0;
    if (fill.current) {
      fill.current.style.transform = `scaleX(${Math.min(1, Math.max(0, frac)).toFixed(4)})`;
    }
  });
  return (
    <div className="progress" role="presentation">
      <div className="progress__fill" ref={fill} />
    </div>
  );
}

function StopwatchCentis({ running }: { running: boolean }) {
  const s = useApp();
  const ref = useRef<HTMLSpanElement>(null);
  useFrame((now) => {
    if (!ref.current) return;
    ref.current.textContent = running ? `.${splitStopwatch(stopwatchElapsed(s.stopwatch, now)).centis}` : '';
  });
  return <span className="stopwatch__cs" ref={ref} />;
}

/* ----------------------------------- clock --------------------------------- */

export function ClockView() {
  const s = useApp();
  const st = s.settings;
  return (
    <div className="view">
      <p className="view__eyebrow">
        {st.clockLabel || (st.hour12 ? 'Local time · 12 hour' : 'Local time · 24 hour')}
      </p>
      <FlipClock value={clockDigits(s.now, st.hour12, st.showSeconds)} size="clock" pulse />
      {st.showDate ? <p className="view__date">{dateLine(s.now)}</p> : null}
    </div>
  );
}

/* --------------------------------- pomodoro -------------------------------- */

export function PomodoroView() {
  const s = useApp();
  const st = s.settings;
  const p = s.pomodoro;
  const rounds = st.pomodoro.rounds;
  const rem = remainingOf(p, s.now);
  const filled = p.round > 0 && p.round % rounds === 0 ? rounds : p.round % rounds;
  const today = s.history[todayKey(s.now)] ?? { sessions: 0, focusMin: 0 };
  const days = last7Days(s.now);
  const max = Math.max(1, ...days.map((d) => s.history[d.key]?.sessions ?? 0));

  return (
    <div className="view">
      <div className="status">
        <span className={`chip chip--accent ${p.running ? 'is-running' : ''}`}>{phaseLabel(p.phase)}</span>
        <span className="muted">
          Round {(p.round % rounds) + 1} of {rounds}
        </span>
        <span className="muted">
          {today.sessions} {today.sessions === 1 ? 'session' : 'sessions'} today
        </span>
      </div>

      <FlipClock value={splitTime(rem)} size="big" pulse={p.running} />
      <Progress mode="pomodoro" />

      <div className="controls">
        <button type="button" className="btn btn--ghost btn--icon" onClick={actions.resetCurrent} aria-label="Reset">
          <Icon name="reset" />
        </button>
        <LiquidButton
          type="button"
          size="xl"
          onClick={actions.toggleRun}
          className="liquid-cta rounded-full bg-primary/90 px-7 text-primary-foreground hover:bg-primary"
        >
          <span className="inline-flex items-center gap-2">
            <Icon name={p.running ? 'pause' : 'play'} />
            <span>{p.running ? 'Pause' : 'Start'}</span>
          </span>
        </LiquidButton>
        <button type="button" className="btn btn--ghost btn--icon" onClick={actions.skipPhase} aria-label="Skip phase">
          <Icon name="skip" />
        </button>
      </div>

      <div className="subtle-row">
        <button type="button" className="linkbtn" onClick={() => actions.adjust(5 * 60_000)}>
          +5 min
        </button>
        <button type="button" className="linkbtn" onClick={() => actions.adjust(-60_000)}>
          −1 min
        </button>
        <span className="dot-sep" aria-hidden />
        <div className="dots" aria-label={`${filled} of ${rounds} rounds complete`}>
          {Array.from({ length: rounds }).map((_, i) => (
            <span key={i} className={i < filled ? 'is-on' : ''} />
          ))}
        </div>
        <span className="dot-sep" aria-hidden />
        <span className="muted">{Math.round(today.focusMin)}m focused</span>
      </div>

      <div className="week" aria-label="Focus sessions over the last seven days">
          {days.map((d) => {
          const v = s.history[d.key]?.sessions ?? 0;
          return (
            <div className="week__day" key={d.key} title={`${v} sessions`}>
              <div className="week__bar">
                <span style={{ height: `${Math.max(v ? 12 : 3, Math.round((v / max) * 100))}%` }} />
              </div>
              <span className="week__label">{d.label}</span>
            </div>
          );
        })}
      </div>
      <p className="muted small pomodoro__stats">
        {today.sessions} {today.sessions === 1 ? 'session' : 'sessions'}, {Math.round(today.focusMin)} min today
      </p>
    </div>
  );
}

/* ---------------------------------- timer ---------------------------------- */

export function TimerView() {
  const s = useApp();
  const st = s.settings;
  const t = s.timer;
  const rem = remainingOf(t, s.now);
  const [draft, setDraft] = useState('');

  const startCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const ms = parseDuration(draft);
    if (!ms) return;
    actions.setTimer(ms, true, 'Custom timer');
    setDraft('');
  };

  return (
    <div className="view">
      <div className="status">
        <span className="chip chip--accent">{t.running ? 'Running' : rem === t.durationMs ? 'Ready' : 'Paused'}</span>
        <span className="muted">{t.label}</span>
      </div>

      <FlipClock value={splitTime(rem, true)} size="big" pulse={t.running} />
      <Progress mode="timer" />

      <div className="controls">
        <button type="button" className="btn btn--ghost btn--icon" onClick={actions.resetCurrent} aria-label="Reset">
          <Icon name="reset" />
        </button>
        <LiquidButton
          type="button"
          size="xl"
          onClick={actions.toggleRun}
          className="liquid-cta rounded-full bg-primary/90 px-7 text-primary-foreground hover:bg-primary"
        >
          <span className="inline-flex items-center gap-2">
            <Icon name={t.running ? 'pause' : 'play'} />
            <span>{t.running ? 'Pause' : 'Start'}</span>
          </span>
        </LiquidButton>
        <button type="button" className="btn btn--ghost btn--icon" onClick={() => actions.adjust(60_000)} aria-label="Add one minute">
          <Icon name="plus" />
        </button>
      </div>

      <div className="chips">
        {st.presets.map((m) => (
          <button
            key={m}
            type="button"
            className={`chipbtn ${t.durationMs === m * 60_000 ? 'is-on' : ''}`}
            onClick={() => actions.setTimer(m * 60_000)}
          >
            {m}
            <small>m</small>
          </button>
        ))}
      </div>

      <form className="customform" onSubmit={startCustom}>
        <input
          data-cursor-text
          className="text text--time"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Any duration — 45 or 1:30:00"
          aria-label="Custom duration"
          inputMode="numeric"
        />
        <LiquidButton type="submit" size="lg" className="rounded-full px-6 text-white">
          Set
        </LiquidButton>
      </form>
    </div>
  );
}

/* -------------------------------- stopwatch -------------------------------- */

export function StopwatchView() {
  const s = useApp();
  const sw = s.stopwatch;
  const elapsed = stopwatchElapsed(sw, s.now);
  const { main } = splitStopwatch(elapsed);

  return (
    <div className="view">
      <div className="status">
        <span className="chip chip--accent">{sw.running ? 'Running' : elapsed > 0 ? 'Paused' : 'Ready'}</span>
        <span className="muted">{sw.laps.length} laps</span>
      </div>

      <div className="stopwatch">
        <FlipClock value={main} size="big" pulse={sw.running} />
        <StopwatchCentis running={sw.running} />
      </div>

      <div className="controls">
        <button
          type="button"
          className="btn btn--ghost btn--icon"
          onClick={actions.lap}
          aria-label="Record lap"
          disabled={!sw.running}
        >
          <Icon name="stopwatch" />
        </button>
        <LiquidButton
          type="button"
          size="xl"
          onClick={actions.toggleRun}
          className="liquid-cta rounded-full bg-primary/90 px-7 text-primary-foreground hover:bg-primary"
        >
          <span className="inline-flex items-center gap-2">
            <Icon name={sw.running ? 'pause' : 'play'} />
            <span>{sw.running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start'}</span>
          </span>
        </LiquidButton>
        <button type="button" className="btn btn--ghost btn--icon" onClick={actions.resetCurrent} aria-label="Reset">
          <Icon name="reset" />
        </button>
      </div>

      {sw.laps.length ? (
        <ul className="laps">
          {sw.laps.map((lap, i) => {
            const prev = sw.laps[i + 1] ?? 0;
            return (
              <li key={`${lap}-${i}`} className={i === 0 ? 'is-latest' : ''}>
                <span>Lap {sw.laps.length - i}</span>
                <span className="laps__split">+{splitStopwatch(lap - prev).main}</span>
                <span className="laps__time">{splitStopwatch(lap).main}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">Tap lap to record a split.</p>
      )}
    </div>
  );
}

/* --------------------------------- alarms ---------------------------------- */

export function AlarmsView() {
  const s = useApp();
  const [time, setTime] = useState('07:00');
  const [label, setLabel] = useState('');
  const [days, setDays] = useState<number[]>([]);

  const sorted = [...s.alarms].sort((a, b) => a.time.localeCompare(b.time));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!time) return;
    actions.addAlarm({ time, label: label.trim() || 'Alarm', days: [...days].sort(), lastFired: undefined });
    setLabel('');
  };

  const toggleDay = (d: number) => {
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  };

  const nextText = (a: Alarm) => {
    if (!a.enabled) return 'Off';
    const at = nextAlarmAt(a, s.now);
    if (!at) return '';
    return `in ${humanDuration(at - s.now)}`;
  };

  return (
    <div className="view view--alarms">
      <p className="view__eyebrow">Alarms</p>

      <form className="alarmform glass" onSubmit={add}>
        <div className="alarmform__top">
          <input
            data-cursor-text
            type="time"
            className="text text--time alarmform__time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label="Alarm time"
            required
          />
          <input
            data-cursor-text
            className="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (optional)"
            aria-label="Alarm label"
          />
        </div>
        <div className="alarmform__bottom">
          <div className="days" role="group" aria-label="Repeat days">
            {WEEKDAYS.map((d, i) => (
              <button
                key={i}
                type="button"
                className={days.includes(i) ? 'is-on' : ''}
                onClick={() => toggleDay(i)}
                aria-pressed={days.includes(i)}
              >
                {d}
              </button>
            ))}
          </div>
          <LiquidButton
            type="submit"
            size="lg"
            className="rounded-full bg-primary/90 px-6 text-primary-foreground hover:bg-primary"
          >
            <span className="inline-flex items-center gap-2">
              <Icon name="plus" size={16} />
              Add
            </span>
          </LiquidButton>
        </div>
        <p className="ctl__hint">
          {days.length ? `Repeats ${days.map((d) => WEEKDAY_NAMES[d]).join(', ')}` : 'No days selected — rings once'}
        </p>
      </form>

      <div className="alarms">
        {sorted.length === 0 ? (
          <p className="muted small">No alarms yet. Set one for the start of your study block.</p>
        ) : null}
        {sorted.map((a) => (
          <div className={`alarm ${a.enabled ? '' : 'is-off'}`} key={a.id}>
            <div className="alarm__main">
              <span className="alarm__time">{a.time}</span>
              <div className="alarm__meta">
                <span>{a.label}</span>
                <span className="alarm__days">
                  {a.days.length ? a.days.map((d) => WEEKDAY_NAMES[d]).join(' · ') : 'Once'}
                </span>
              </div>
            </div>
            <div className="alarm__right">
              <span className="alarm__next">{nextText(a)}</span>
              <button
                type="button"
                className={`switch switch--bare ${a.enabled ? 'is-on' : ''}`}
                role="switch"
                aria-checked={a.enabled}
                aria-label={`${a.label} ${a.enabled ? 'on' : 'off'}`}
                onClick={() => actions.toggleAlarm(a.id)}
              >
                <span className="switch__track">
                  <span className="switch__thumb" />
                </span>
              </button>
              <button type="button" className="iconbtn iconbtn--small" onClick={() => actions.removeAlarm(a.id)} aria-label={`Delete ${a.label}`}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
