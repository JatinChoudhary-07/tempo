import type { AppState, DigitFont, PomodoroConfig, Settings } from './types';

export interface WallpaperPreset {
  id: string;
  name: string;
  css: string;
}

export const WALLPAPERS: WallpaperPreset[] = [
  {
    id: 'aurora',
    name: 'Aurora',
    css:
      'radial-gradient(115% 85% at 12% 8%, #17414b 0%, rgba(23,65,75,0) 58%),' +
      'radial-gradient(90% 80% at 88% 18%, #3b2450 0%, rgba(59,36,80,0) 62%),' +
      'radial-gradient(120% 110% at 48% 108%, #0c3330 0%, rgba(12,51,48,0) 68%),' +
      'linear-gradient(155deg, #070a10 0%, #090c16 55%, #05060a 100%)',
  },
  {
    id: 'ember',
    name: 'Ember',
    css:
      'radial-gradient(100% 80% at 78% 6%, #5a2317 0%, rgba(90,35,23,0) 60%),' +
      'radial-gradient(90% 90% at 12% 72%, #3d1a2c 0%, rgba(61,26,44,0) 62%),' +
      'linear-gradient(165deg, #0b0708 0%, #100a0c 60%, #070406 100%)',
  },
  {
    id: 'deep',
    name: 'Deep sea',
    css:
      'radial-gradient(110% 90% at 20% 0%, #123b5e 0%, rgba(18,59,94,0) 58%),' +
      'radial-gradient(100% 90% at 92% 74%, #10243f 0%, rgba(16,36,63,0) 60%),' +
      'linear-gradient(150deg, #060a12 0%, #07101c 60%, #04070c 100%)',
  },
  {
    id: 'orchid',
    name: 'Orchid',
    css:
      'radial-gradient(100% 85% at 82% 10%, #4a2050 0%, rgba(74,32,80,0) 60%),' +
      'radial-gradient(110% 100% at 10% 90%, #2a1b4d 0%, rgba(42,27,77,0) 64%),' +
      'linear-gradient(160deg, #0a070f 0%, #0d0917 55%, #060409 100%)',
  },
  {
    id: 'forest',
    name: 'Forest',
    css:
      'radial-gradient(110% 90% at 15% 15%, #1c3a2a 0%, rgba(28,58,42,0) 60%),' +
      'radial-gradient(100% 100% at 90% 92%, #232f1b 0%, rgba(35,47,27,0) 62%),' +
      'linear-gradient(155deg, #060906 0%, #080d09 60%, #040604 100%)',
  },
  {
    id: 'dawn',
    name: 'Dawn',
    css:
      'radial-gradient(100% 80% at 20% 0%, #6a4030 0%, rgba(106,64,48,0) 56%),' +
      'radial-gradient(90% 80% at 85% 30%, #43314f 0%, rgba(67,49,79,0) 60%),' +
      'linear-gradient(160deg, #0c0909 0%, #0f0b0d 60%, #070505 100%)',
  },
  {
    id: 'mono',
    name: 'Mono',
    css:
      'radial-gradient(100% 80% at 50% 0%, #262a31 0%, rgba(38,42,49,0) 60%),' +
      'linear-gradient(160deg, #0a0b0d 0%, #0c0e11 55%, #060708 100%)',
  },
  {
    id: 'clear',
    name: 'Clean',
    css: 'linear-gradient(160deg, #08090c 0%, #060709 100%)',
  },
];

export const FONT_STACKS: Record<DigitFont, string> = {
  sans: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  mono: "ui-monospace, 'SF Mono', 'Cascadia Mono', 'Segoe UI Mono', Menlo, monospace",
  serif: "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Times New Roman', serif",
  wide: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

export const DEFAULT_POMODORO: PomodoroConfig = {
  focus: 25,
  short: 5,
  long: 15,
  rounds: 4,
  autoStart: false,
};

export const DEFAULT_SETTINGS: Settings = {
  hour12: false,
  showSeconds: true,
  showDate: true,
  flipMs: 520,
  flipSound: false,
  tickSound: false,
  volume: 0.5,
  notify: false,
  digitScale: 1,
  digitFont: 'sans',
  accent: '#ff8a5c',
  digitColor: '#f2f4f8',
  cardAlpha: 0.55,
  glassAlpha: 0.16,
  glassBlur: 22,
  glassBorder: 0.14,
  radius: 22,
  bgColor: '#07080c',
  reduceMotion: false,
  flipAnim: true,
  wallpaper: {
    preset: 'aurora',
    photo: 'moonlake',
    image: null,
    blur: 12,
    dim: 0.18,
    opacity: 1,
    noise: true,
    vignette: 0.5,
  },
  pomodoro: DEFAULT_POMODORO,
  presets: [5, 15, 25, 45, 60],
  clockLabel: '',
};

export function createDefaultState(now = Date.now()): AppState {
  const focusMs = DEFAULT_POMODORO.focus * 60_000;
  return {
    mode: 'clock',
    now,
    settings: DEFAULT_SETTINGS,
    pomodoro: {
      phase: 'focus',
      running: false,
      durationMs: focusMs,
      remainingMs: focusMs,
      endsAt: 0,
      round: 0,
    },
    timer: {
      running: false,
      durationMs: 25 * 60_000,
      remainingMs: 25 * 60_000,
      endsAt: 0,
      label: 'Timer',
    },
    stopwatch: { running: false, startedAt: 0, elapsed: 0, laps: [] },
    alarms: [],
    history: {},
    ringing: null,
    compact: false,
  };
}

export function wallpaperCss(id: string): string {
  return WALLPAPERS.find((w) => w.id === id)?.css ?? WALLPAPERS[0].css;
}
