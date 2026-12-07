import type { CursorPalette } from '@/components/ui/motion-cursor-multifollow';

export const DEFAULT_CURSOR_PALETTE: CursorPalette = {
  dot: '#ffffff',
  rings: ['#ff0088', '#dd00ee', '#9911ff', '#1e75f7'],
};

function toRgb(hex: string): [number, number, number] {
  const v = hex.trim().replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n) || full.length !== 6) return [255, 138, 92];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHsl([r, g, b]: [number, number, number]) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s, l };
}

function hsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(1, Math.max(0, s));
  const light = Math.min(1, Math.max(0, l));
  return `hsl(${hue.toFixed(1)} ${(sat * 100).toFixed(1)}% ${(light * 100).toFixed(1)}%)`;
}

/** WCAG relative luminance of a hex colour, 0 (black) – 1 (white). */
export function colourLuminance(hex: string): number {
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = toRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function backdropLuminance([r, g, b]: [number, number, number]) {
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Four concentric ring colours derived from the app accent, with a lightness
 * ramp that flips for bright wallpapers so the cursor stays readable.
 */
export function buildCursorPalette(accent: string, backdrop: number): CursorPalette {
  const { h, s } = toHsl(toRgb(accent));
  const bright = backdrop > 0.42;
  const saturation = Math.min(1, Math.max(0.52, s * 0.85 + 0.18));
  const spread = [-18, -6, 6, 18];
  const rings = spread.map((dh, i) =>
    hsl(
      h + dh,
      saturation,
      bright ? 0.36 + i * 0.035 : 0.6 + i * 0.055,
    ),
  );
  return {
    dot: bright ? '#0b0d13' : '#ffffff',
    rings,
  };
}

/** Average luminance of an image, sampled on a 16×16 canvas. */
export function sampleLuminance(src: string): Promise<number> {
  return new Promise((resolve) => {
    const fallback = 0.12;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(fallback);
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);
        let sum = 0;
        let weight = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3] / 255;
          if (a === 0) continue;
          sum += backdropLuminance([data[i], data[i + 1], data[i + 2]]) * a;
          weight += a;
        }
        resolve(weight > 0 ? sum / weight : fallback);
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = src;
  });
}
