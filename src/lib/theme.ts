import type { Settings } from './types';
import { FONT_STACKS } from './defaults';

/** Writes all theme values to :root so the pop-out window can copy them. */
export function applyTheme(s: Settings) {
  const root = document.documentElement;
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--accent', s.accent);
  set('--digit', s.digitColor);
  set('--card-alpha', String(s.cardAlpha));
  set('--glass-alpha', String(s.glassAlpha));
  set('--glass-blur', `${s.glassBlur}px`);
  set('--glass-border', String(s.glassBorder));
  set('--radius', `${s.radius}px`);
  set('--bg-base', s.bgColor);
  set('--digit-font', FONT_STACKS[s.digitFont]);
  root.dataset.font = s.digitFont;
  root.dataset.motion = s.reduceMotion ? 'reduce' : 'full';
}
