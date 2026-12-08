export type Mode = 'clock' | 'pomodoro' | 'timer' | 'stopwatch' | 'alarms';
export type Phase = 'focus' | 'short' | 'long';
export type DigitFont = 'sans' | 'mono' | 'serif' | 'wide';
export type RingKind = 'focus' | 'break' | 'timer' | 'alarm';

export interface Wallpaper {
  preset: string;
  photo: string | null;
  image: string | null;
  blur: number;
  dim: number;
  opacity: number;
  noise: boolean;
  vignette: number;
}

export interface PomodoroConfig {
  focus: number;
  short: number;
  long: number;
  rounds: number;
  autoStart: boolean;
}

export interface Settings {
  hour12: boolean;
  showSeconds: boolean;
  showDate: boolean;
  flipMs: number;
  flipSound: boolean;
  tickSound: boolean;
  volume: number;
  notify: boolean;
  digitScale: number;
  digitFont: DigitFont;
  accent: string;
  digitColor: string;
  cardAlpha: number;
  glassAlpha: number;
  glassBlur: number;
  glassBorder: number;
  radius: number;
  bgColor: string;
  reduceMotion: boolean;
  flipAnim: boolean;
  wallpaper: Wallpaper;
  pomodoro: PomodoroConfig;
  presets: number[];
  clockLabel: string;
}

export interface Timed {
  running: boolean;
  endsAt: number;
  remainingMs: number;
}

export interface PomodoroState extends Timed {
  phase: Phase;
  durationMs: number;
  round: number;
}

export interface CountdownState extends Timed {
  durationMs: number;
  label: string;
}

export interface StopwatchState {
  running: boolean;
  startedAt: number;
  elapsed: number;
  laps: number[];
}

export interface Alarm {
  id: string;
  time: string;
  label: string;
  days: number[];
  enabled: boolean;
  lastFired?: number;
}

export interface Ring {
  id: string;
  kind: RingKind;
  label: string;
}

export interface DayStat {
  sessions: number;
  focusMin: number;
}

export interface AppState {
  mode: Mode;
  now: number;
  settings: Settings;
  pomodoro: PomodoroState;
  timer: CountdownState;
  stopwatch: StopwatchState;
  alarms: Alarm[];
  history: Record<string, DayStat>;
  ringing: Ring | null;
  compact: boolean;
}
