import type { Alarm, AppState, Mode, PomodoroState, Settings, Wallpaper } from './types';
import { createDefaultState, DEFAULT_SETTINGS } from './defaults';
import { phaseDuration, remainingOf, stopwatchElapsed } from './format';
import { alarmStart, alarmStop, setVolume, unlockAudio } from './audio';

const KEY = 'tempo.state.v1';

const subs = new Set<() => void>();
const frameSubs = new Set<(now: number) => void>();

function loadState(): AppState {
  const base = createDefaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppState> & { settings?: Partial<Settings> };
    const prefersReduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reduceMotion = parsed.settings?.reduceMotion ?? prefersReduce;
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      reduceMotion,
      flipAnim: reduceMotion ? false : (parsed.settings?.flipAnim ?? DEFAULT_SETTINGS.flipAnim),
      wallpaper: { ...DEFAULT_SETTINGS.wallpaper, ...(parsed.settings?.wallpaper ?? {}) },
      pomodoro: { ...DEFAULT_SETTINGS.pomodoro, ...(parsed.settings?.pomodoro ?? {}) },
      presets: Array.isArray(parsed.settings?.presets) ? parsed.settings!.presets! : DEFAULT_SETTINGS.presets,
    };
    const focusMs = phaseDuration(settings.pomodoro, 'focus');
    return {
      ...base,
      mode: (parsed.mode as Mode) ?? base.mode,
      settings,
      alarms: Array.isArray(parsed.alarms) ? (parsed.alarms as Alarm[]) : [],
      history: parsed.history ?? {},
      compact: Boolean(parsed.compact),
      pomodoro: { ...base.pomodoro, durationMs: focusMs, remainingMs: focusMs },
    };
  } catch {
    return base;
  }
}

let state: AppState = loadState();
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let saved = {
  settings: state.settings,
  alarms: state.alarms,
  history: state.history,
  mode: state.mode,
  compact: state.compact,
};

export function getState(): AppState {
  return state;
}

export function subscribe(fn: () => void): () => void {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

export function onFrame(fn: (now: number) => void): () => void {
  frameSubs.add(fn);
  return () => {
    frameSubs.delete(fn);
  };
}

export function emitFrame(now: number) {
  frameSubs.forEach((fn) => fn(now));
}

export function update(fn: (s: AppState) => AppState) {
  const next = fn(state);
  if (next === state) return;
  state = next;
  subs.forEach((fn2) => fn2());
  schedulePersist();
}

function persistNow() {
  saved = {
    settings: state.settings,
    alarms: state.alarms,
    history: state.history,
    mode: state.mode,
    compact: state.compact,
  };
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        mode: state.mode,
        settings: state.settings,
        alarms: state.alarms,
        history: state.history,
        compact: state.compact,
      }),
    );
  } catch {
    /* storage full (usually a large wallpaper) — keep running in memory */
  }
}

function schedulePersist() {
  if (
    state.settings === saved.settings &&
    state.alarms === saved.alarms &&
    state.history === saved.history &&
    state.mode === saved.mode &&
    state.compact === saved.compact
  ) {
    return;
  }
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(persistNow, 700);
}

export function nextPhaseOf(p: PomodoroState, cfg: Settings['pomodoro']): { phase: PomodoroState['phase']; round: number } {
  if (p.phase !== 'focus') return { phase: 'focus', round: p.round };
  const round = p.round + 1;
  return { phase: round % Math.max(1, cfg.rounds) === 0 ? 'long' : 'short', round };
}

function nowMs() {
  return Date.now();
}

export const actions = {
  setMode(mode: Mode) {
    update((s) => (s.mode === mode ? s : { ...s, mode }));
  },

  toggleCompact(next?: boolean) {
    update((s) => ({ ...s, compact: next ?? !s.compact }));
  },

  patchSettings(patch: Partial<Settings>) {
    update((s) => {
      const settings = { ...s.settings, ...patch };
      if (patch.reduceMotion === true) settings.flipAnim = false;
      if (patch.volume !== undefined) setVolume(patch.volume);
      return { ...s, settings };
    });
  },

  patchWallpaper(patch: Partial<Wallpaper>) {
    update((s) => ({
      ...s,
      settings: { ...s.settings, wallpaper: { ...s.settings.wallpaper, ...patch } },
    }));
  },

  patchPomodoro(patch: Partial<Settings['pomodoro']>) {
    update((s) => {
      const config = { ...s.settings.pomodoro, ...patch };
      let pomodoro = s.pomodoro;
      if (!pomodoro.running) {
        const dur = phaseDuration(config, pomodoro.phase);
        pomodoro = { ...pomodoro, durationMs: dur, remainingMs: dur };
      }
      return { ...s, settings: { ...s.settings, pomodoro: config }, pomodoro };
    });
  },

  setPresets(presets: number[]) {
    update((s) => ({ ...s, settings: { ...s.settings, presets } }));
  },

  /** Start or pause whatever the active tab is showing. */
  toggleRun() {
    unlockAudio();
    update((s) => {
      const now = nowMs();
      if (s.mode === 'pomodoro') {
        const p = s.pomodoro;
        if (p.running) {
          return { ...s, pomodoro: { ...p, running: false, remainingMs: remainingOf(p, now) } };
        }
        const rem = p.remainingMs > 0 ? p.remainingMs : p.durationMs;
        return { ...s, pomodoro: { ...p, running: true, remainingMs: rem, endsAt: now + rem } };
      }
      if (s.mode === 'timer') {
        const t = s.timer;
        if (t.running) {
          return { ...s, timer: { ...t, running: false, remainingMs: remainingOf(t, now) } };
        }
        const rem = t.remainingMs > 0 ? t.remainingMs : t.durationMs;
        return { ...s, timer: { ...t, running: true, remainingMs: rem, endsAt: now + rem } };
      }
      if (s.mode === 'stopwatch') {
        const st = s.stopwatch;
        if (st.running) {
          const elapsed = stopwatchElapsed(st, now);
          return { ...s, stopwatch: { ...st, running: false, elapsed } };
        }
        return { ...s, stopwatch: { ...st, running: true, startedAt: now } };
      }
      return s;
    });
  },

  resetCurrent() {
    update((s) => {
      if (s.mode === 'pomodoro') {
        const dur = phaseDuration(s.settings.pomodoro, s.pomodoro.phase);
        return {
          ...s,
          pomodoro: { ...s.pomodoro, running: false, durationMs: dur, remainingMs: dur, endsAt: 0 },
          ringing: null,
        };
      }
      if (s.mode === 'timer') {
        return {
          ...s,
          timer: { ...s.timer, running: false, remainingMs: s.timer.durationMs, endsAt: 0 },
          ringing: null,
        };
      }
      if (s.mode === 'stopwatch') {
        return { ...s, stopwatch: { running: false, startedAt: 0, elapsed: 0, laps: [] } };
      }
      return s;
    });
  },

  skipPhase() {
    update((s) => {
      if (s.mode === 'pomodoro') {
        const { phase, round } = nextPhaseOf(s.pomodoro, s.settings.pomodoro);
        const dur = phaseDuration(s.settings.pomodoro, phase);
        return {
          ...s,
          pomodoro: { ...s.pomodoro, phase, round, running: false, durationMs: dur, remainingMs: dur, endsAt: 0 },
        };
      }
      if (s.mode === 'timer') {
        return {
          ...s,
          timer: { ...s.timer, running: false, remainingMs: s.timer.durationMs, endsAt: 0 },
        };
      }
      if (s.mode === 'stopwatch') {
        return { ...s, stopwatch: { ...s.stopwatch, laps: [] } };
      }
      return s;
    });
  },

  /** Add (or remove) time on the active countdown. */
  adjust(deltaMs: number) {
    update((s) => {
      const now = nowMs();
      if (s.mode === 'pomodoro') {
        const p = s.pomodoro;
        const rem = Math.max(1000, remainingOf(p, now) + deltaMs);
        return {
          ...s,
          pomodoro: {
            ...p,
            remainingMs: rem,
            durationMs: Math.max(p.durationMs, rem),
            endsAt: p.running ? now + rem : p.endsAt,
          },
        };
      }
      if (s.mode === 'timer') {
        const t = s.timer;
        const rem = Math.max(1000, remainingOf(t, now) + deltaMs);
        return {
          ...s,
          timer: {
            ...t,
            remainingMs: rem,
            durationMs: Math.max(t.durationMs, rem),
            endsAt: t.running ? now + rem : t.endsAt,
          },
        };
      }
      return s;
    });
  },

  setTimer(ms: number, start = true, label = 'Timer') {
    unlockAudio();
    update((s) => ({
      ...s,
      mode: 'timer',
      timer: {
        running: start,
        durationMs: ms,
        remainingMs: ms,
        endsAt: start ? nowMs() + ms : 0,
        label,
      },
    }));
  },

  lap() {
    update((s) => {
      const st = s.stopwatch;
      if (!st.running) return s;
      const t = elapsedOf(st, nowMs());
      return { ...s, stopwatch: { ...st, laps: [t, ...st.laps] } };
    });
  },

  addAlarm(alarm: Omit<Alarm, 'id' | 'enabled'>) {
    const id = Math.random().toString(36).slice(2, 10);
    update((s) => ({ ...s, alarms: [...s.alarms, { ...alarm, id, enabled: true }] }));
  },

  toggleAlarm(id: string) {
    update((s) => ({
      ...s,
      alarms: s.alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled, lastFired: undefined } : a)),
    }));
  },

  removeAlarm(id: string) {
    update((s) => ({ ...s, alarms: s.alarms.filter((a) => a.id !== id) }));
  },

  dismissRing() {
    alarmStop();
    update((s) => (s.ringing ? { ...s, ringing: null } : s));
  },

  resetAll() {
    const fresh = createDefaultState();
    update((s) => ({ ...fresh, mode: s.mode }));
  },

  snooze(minutes: number) {
    alarmStop();
    update((s) => (s.ringing ? { ...s, ringing: null } : s));
    const ms = minutes * 60_000;
    setTimeout(() => {
      update((s) => ({
        ...s,
        ringing: { id: 'snooze', kind: 'alarm', label: `Snoozed ${minutes} min` },
      }));
      alarmStart();
    }, ms);
  },
};

/** Backwards-compatible helper used by components that only need elapsed time. */
export function elapsedOf(st: AppState['stopwatch'], now: number): number {
  return stopwatchElapsed(st, now);
}
