import { chime, alarmStart } from './audio';
import { phaseDuration, todayKey } from './format';
import { actions, emitFrame, getState, nextPhaseOf, update } from './store';

let lastSecond = 0;
let lastCheck = 0;

function notifyBrowser(title: string, body: string) {
  const s = getState();
  if (!s.settings.notify) return;
  if (typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, silent: true });
  } catch {
    /* notification constructor can throw in some shells */
  }
}

function checkCompletions(now: number) {
  const s = getState();
  if (s.pomodoro.running && s.pomodoro.endsAt <= now) finishPomodoro(now);
  if (s.timer.running && s.timer.endsAt <= now) finishTimer(now);
}

function finishPomodoro(now: number) {
  const s = getState();
  const p = s.pomodoro;
  const cfg = s.settings.pomodoro;
  const wasFocus = p.phase === 'focus';
  const { phase, round } = nextPhaseOf(p, cfg);
  const duration = phaseDuration(cfg, phase);
  const key = todayKey(now);

  const history = wasFocus
    ? {
        ...s.history,
        [key]: {
          sessions: (s.history[key]?.sessions ?? 0) + 1,
          focusMin: (s.history[key]?.focusMin ?? 0) + Math.round(p.durationMs / 60_000),
        },
      }
    : s.history;

  update((x) => ({
    ...x,
    history,
    pomodoro: {
      phase,
      running: cfg.autoStart,
      durationMs: duration,
      remainingMs: duration,
      endsAt: cfg.autoStart ? now + duration : 0,
      round,
    },
    ringing: {
      id: 'pomodoro',
      kind: wasFocus ? 'focus' : 'break',
      label: wasFocus ? 'Focus session complete' : 'Break is over',
    },
  }));

  chime();
  notifyBrowser(
    wasFocus ? 'Focus session complete' : 'Break is over',
    wasFocus ? 'Nice work. Time to step away for a moment.' : 'Ready for the next session?',
  );
}

function finishTimer(now: number) {
  const s = getState();
  update((x) => ({
    ...x,
    timer: { ...x.timer, running: false, remainingMs: x.timer.durationMs, endsAt: 0 },
    ringing: { id: 'timer', kind: 'timer', label: s.timer.label || 'Timer finished' },
  }));
  chime();
  notifyBrowser('Timer finished', s.timer.label || 'Your timer is done.');
}

function checkAlarms(now: number) {
  const s = getState();
  if (s.ringing) return;
  for (const a of s.alarms) {
    if (!a.enabled) continue;
    const [h, m] = a.time.split(':').map(Number);
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    const diff = now - d.getTime();
    const dayOk = a.days.length === 0 || a.days.includes(d.getDay());
    if (dayOk && diff >= 0 && diff < 60_000 && a.lastFired !== d.getTime()) {
      update((x) => ({
        ...x,
        alarms: x.alarms.map((y) => (y.id === a.id ? { ...y, lastFired: d.getTime() } : y)),
        ringing: { id: a.id, kind: 'alarm', label: a.label || 'Alarm' },
      }));
      alarmStart();
      notifyBrowser('Alarm', a.label || a.time);
      return;
    }
  }
}

function secondTick(now: number) {
  const sec = Math.floor(now / 1000);
  if (sec === lastSecond) return;
  lastSecond = sec;
  update((x) => ({ ...x, now }));
}

function loop() {
  requestAnimationFrame(loop);
  const now = Date.now();
  emitFrame(now);
  if (now - lastCheck >= 200) {
    lastCheck = now;
    checkCompletions(now);
    checkAlarms(now);
  }
  secondTick(now);
}

let started = false;

export function startEngine() {
  if (started) return;
  started = true;
  lastSecond = Math.floor(Date.now() / 1000);
  requestAnimationFrame(loop);
  // rAF pauses in background tabs; this keeps timers and alarms honest.
  setInterval(() => {
    const now = Date.now();
    checkCompletions(now);
    checkAlarms(now);
    secondTick(now);
    emitFrame(now);
  }, 1000);
}

export { actions };
