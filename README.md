# Tempo

A glassy split-flap clock for your desktop: pomodoro, countdowns, stopwatch and alarms in one calm,
customizable window. Built as a local web app so it runs on any machine with a browser, with a mini
widget and a real always-on-top pop-out.

![Tempo](https://img.shields.io/badge/stack-React%20%2B%20Vite%20%2B%20TypeScript-ff8a5c?style=flat-square)

## Run it

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173. Production build: `bun run build`, then serve `dist/`.

## Modes

| Tab | What it does |
| --- | --- |
| Clock | Split-flap local time, 12/24h, optional seconds and date |
| Pomodoro | Focus / short break / long break, round dots, auto-advance, +5 min, skip |
| Timer | Quick presets plus any duration (`45`, `1:30`, `0:00:10`) |
| Stopwatch | Laps with splits, centiseconds |
| Alarms | Daily or one-off alarms with labels, snooze, repeat-until-dismissed alert |

Pomodoro sessions and focused minutes are stored per day and shown as a seven-day strip.

## Customize

Everything lives in the drawer behind the gear (or `,`):

- **Wallpaper** — twelve 4K photographs (3840 × 2160, from Unsplash and WallpaperFlare and bundled in
  `public/wallpapers`), eight gradients, a solid base colour, or your own image (downscaled and kept
  locally). Blur, opacity, dim, vignette and film grain. Photo changes cross-fade into each other.
- **Pointer** — a four-ring liquid cursor that trails the mouse with springs; its colours are
  derived from the accent you pick and flip to darker, saturated tints over bright wallpapers. It
  collapses to a thin caret over text fields and hides on touch screens.
- **Glass** — panel tint, frost, edge light, corner radius, card depth.
- **Digits** — accent and digit colours, sans/mono/serif/wide, size, seconds, 24h, date, caption.
- **Motion & sound** — flip duration, volume, optional flip click and ticking (both off by default),
  reduce motion, desktop notifications.
- **Pomodoro** — focus/short/long lengths, rounds before a long break, auto-start.
- **Timer presets** — up to eight chips.

Settings, alarms and study history persist in `localStorage`.

## Window modes

- **Mini widget** (`C`) — a compact glass pill docked to the corner with digits, start/pause and reset.
- **Pop out** (`P`) — a Document Picture-in-Picture window that floats above other windows.
  Requires Chrome/Edge 116+; elsewhere Tempo tells you to use the mini widget instead.
- **Full screen** — press `F11` in the browser.

## Shortcuts

`Space` start/pause · `R` reset · `S` skip phase · `C` mini widget · `P` pop out · `,` settings ·
`1`–`5` switch tabs · `Esc` close.

## Performance

One `requestAnimationFrame` loop drives sub-second progress bars by writing CSS directly, so React
re-renders at most once a second and only changed digits animate. The flip itself is two CSS 3D
transforms per changed card with `will-change`, which keeps it smooth on high-refresh displays.
A one-second interval keeps timers and alarms accurate when the tab is hidden.

Everything is sized in `clamp()`/`vh` units, so the same layout fills a 1080p laptop or a 3840 × 2160
display; at 2000 px and wider an extra block in `styles.css` scales digits, chrome and the drawer
for 4K. Primary actions use the shadcn-style `LiquidButton` (`src/components/ui`) with an SVG
displacement filter for the liquid-glass refraction; rely on a Chromium-based browser for that effect.

## Notes and limits

- A browser window cannot be truly see-through to the desktop. "Background opacity" fades the
  wallpaper to the base colour; the pop-out and mini widget are the always-on-top surfaces.
- Pop-out uses `documentPictureInPicture`; when unavailable it reports the fallback rather than failing silently.
- Sound starts after your first interaction, per browser autoplay rules.
- The bundled 4K wallpapers add ~15 MB to the repo; only the picked one is decoded at runtime, and the
  picker uses 720 px thumbnails from `public/wallpapers/thumbs`.
- The app is local-first: no accounts, no network calls, no telemetry.
