import type { Alarm, PomodoroConfig, Phase, StopwatchState, Timed } from './types';

export function remainingOf(t: Timed, now: number): number {
  if (!t.running) return Math.max(0, t.remainingMs);
  return Math.max(0, t.endsAt - now);
}

/** mm:ss, or h:mm:ss when the value is an hour or longer (or forced). */
export function splitTime(ms: number, forceHours = false): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = forceHours || h > 0 ? [h, m, s] : [m, s];
  return parts.map((p) => String(p).padStart(2, '0')).join(':');
}

/** Stopwatch style m:ss.cc */
export function splitStopwatch(ms: number): { main: string; centis: string } {
  const total = Math.max(0, Math.floor(ms));
  const cs = Math.floor((total % 1000) / 10);
  const secs = Math.floor(total / 1000);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const base = h > 0 ? `${h}:${String(m).padStart(2, '0')}` : String(m).padStart(2, '0');
  return { main: `${base}:${String(s).padStart(2, '0')}`, centis: String(cs).padStart(2, '0') };
}

export function stopwatchElapsed(st: StopwatchState, now: number): number {
  const base = st.running ? st.elapsed + (now - st.startedAt) : st.elapsed;
  return Math.max(0, base);
}

export function clockDigits(now: number, hour12: boolean, withSeconds: boolean): string {
  const d = new Date(now);
  let h = d.getHours();
  if (hour12) h = h % 12 || 12;
  const parts = [String(h).padStart(2, '0'), String(d.getMinutes()).padStart(2, '0')];
  if (withSeconds) parts.push(String(d.getSeconds()).padStart(2, '0'));
  return parts.join(':');
}

export function dateLine(now: number): string {
  return new Date(now).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function phaseDuration(config: PomodoroConfig, phase: Phase): number {
  const mins = phase === 'focus' ? config.focus : phase === 'short' ? config.short : config.long;
  return Math.max(10_000, mins * 60_000);
}

export function phaseLabel(phase: Phase): string {
  return phase === 'focus' ? 'Focus' : phase === 'short' ? 'Short break' : 'Long break';
}

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function humanDuration(ms: number): string {
  const secs = Math.round(ms / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function nextAlarmAt(a: Alarm, now = Date.now()): number | null {
  if (!a.enabled) return null;
  const [h, m] = a.time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  for (let i = 0; i < 8; i++) {
    const cand = new Date(now);
    cand.setDate(cand.getDate() + i);
    cand.setHours(h, m, 0, 0);
    if (cand.getTime() <= now) continue;
    if (a.days.length === 0 || a.days.includes(cand.getDay())) return cand.getTime();
  }
  return null;
}

/** Accepts "25", "25:00", "1:30:00" and returns milliseconds. */
export function parseDuration(raw: string): number | null {
  const txt = raw.trim();
  if (!txt) return null;
  if (/^\d+(\.\d+)?$/.test(txt)) {
    const mins = Number(txt);
    if (mins <= 0) return null;
    return Math.round(mins * 60_000);
  }
  const parts = txt.split(':').map((p) => Number(p));
  if (parts.some((p) => Number.isNaN(p) || p < 0)) return null;
  if (parts.length === 2) return Math.round((parts[0] * 60 + parts[1]) * 1000);
  if (parts.length === 3) return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000);
  return null;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function last7Days(now: number): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    out.push({ key: todayKey(d.getTime()), label: WEEKDAY_NAMES[d.getDay()][0] });
  }
  return out;
}
