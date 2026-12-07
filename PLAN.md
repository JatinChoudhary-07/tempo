# Build plan — Tempo flip clock & study timer

Request: a cool flip-clock study tool for a laptop — pomodoro, timers, alarms — highly customizable
(transparency, wallpaper, everything), glassmorphism, 120 Hz smooth, usable as a pop-up or a mini
widget on a small part of the screen. Research first, then plan, then implement phase by phase with a
check-and-fix pass after each.

---

## Research notes

What makes split-flap clocks read as "real":
- Four layers per card: static top, static bottom, folding top leaf (old digit), folding bottom leaf
  (new digit). The old value shows until the midpoint, then the new one lands. Real CSS perspective
  plus `backface-visibility: hidden`, not a cross-fade.
  <https://dev.to/jeason_li_2a921781568e802/building-a-minimal-flip-clock-in-the-browser-astro-react-lh6>
  <https://fx.hot.page/split-flap>
- Only animate digits that change; respect `prefers-reduced-motion`.
  <https://uicookies.com/html-clock>
- The premium reference products treat animation physics (bounce, perspective, depth, stagger) and
  sound as first-class settings, alongside flap shape, typography, backgrounds and overlay effects.
  <https://flipcloc.com/features>

What pomodoro/study users repeatedly ask for:
- An always-on-top window that does not obstruct their work, with keyboard start/stop so they never
  reach for the mouse. <https://www.reddit.com/r/productivity/comments/12tu6l2/>
- The countdown as the single largest element; avoid layout shift as digits change; break/focus
  colour difference. <https://community.focusme.com/t/improve-usability-of-timer/870>
- Ticking/flip sound must be optional (many users mute everything).
  <https://feedback.structured.app/p/focus-timer-improvements>
- Optional auto-advance: some want continuous pomodoros, others want to confirm each block, plus an
  easy "extend this session" button. <https://community.toggl.com/t/pomodoro-timer-improvements-on-macos/3474>
- A missed break should nag until acknowledged, not send one dismissible notification.
  <https://www.reddit.com/r/pomodoro/comments/1y3j5c5/>
- Defaults must stick; floating mode still needs reset, not just start/stop.
  <https://apps.apple.com/us/app/pop-out-timer-stopwatch-clock/id1352722326>

Design decisions taken from that:
1. Digits are the hero; chrome stays quiet.
2. Always-on-top via Document PiP (no native install), plus a docked mini widget.
3. Sound off by default; every motion setting readable and reversible.
4. Completion shows a full-screen alert that stays until dismissed.
5. Auto-advance is opt-in; +5 min / skip / reset always available, including in the mini widget.

---

## Phase 0 — Research & references
- [x] Split-flap mechanics, glass UI references, pomodoro feature feedback (links above)
- [x] Confirm constraints: browser-only, local-first, no native build step

## Phase 1 — Foundation
- [x] Vite + React + TypeScript scaffold, loopback dev server
- [x] Design tokens: wallpaper layer, glass surface, digits, accent
- [x] `README.md`, `.gitignore`, git repository

## Phase 2 — Timing engine
- [x] Store with `useSyncExternalStore`, immutable snapshots, debounced persistence
- [x] Deadline-based countdowns (wall-clock, drift-free), pause/resume, +/-, skip
- [x] Single rAF loop for 120 Hz visuals; 1 s interval fallback for hidden tabs
- [x] Completion handling, phase advance, per-day session history
- [x] Alarms: daily/one-off, next-occurrence text, fire-once guard, snooze

## Phase 3 — Flip clock
- [x] Four-layer split-flap card with 3D leaves, seam, edge light
- [x] Only changed digits animate; memoized cards; reduce-motion fallback
- [x] Scales from full screen to the mini widget; optional seconds and 12/24h

## Phase 4 — Modes
- [x] Clock with date and caption
- [x] Pomodoro with phase chip, round dots, progress, week strip, sessions today
- [x] Timer with presets and free-form duration parsing
- [x] Stopwatch with laps/splits and live centiseconds
- [x] Alarms list + add form + ringing alert

## Phase 5 — Customization
- [x] Wallpaper: 12 bundled 4K photographs (Unsplash / WallpaperFlare), 8 gradient presets, solid base,
      uploaded/URL image, blur, opacity, dim, vignette, grain; photo swaps cross-fade
- [x] Liquid glass: layered specular highlight, slow light sweep, shadcn `LiquidButton` for primary actions
- [x] Theme-aware multifollow cursor: four spring-trailed rings coloured from the accent and a
      sampled wallpaper luminance (light rings on dark photos, darker saturated rings on bright ones);
      thin caret over text fields; native pointer hidden only where the cursor renders
- [x] Glass: tint, frost, edge light, radius, card depth
- [x] Digits: accent, colour, typeface, size, 24h, seconds, date, caption
- [x] Motion & sound: flip duration, volume, flip click, ticking, reduce motion, notifications
- [x] Pomodoro lengths/rounds/auto-start, timer presets
- [x] Live application without reloads; settings persist

## Phase 6 — Window modes
- [x] Docked mini widget with start/pause, reset, customize, expand
- [x] Document Picture-in-Picture pop-out with theme + stylesheet copying and graceful fallback
- [x] Keyboard map: space, R, S, C, P, `,`, 1–5, Esc
- [x] Drawer shifts the stage so the clock stays visible while customizing

## Phase 7 — Verification
- [x] Tailwind v4 wired through `@tailwindcss/vite` with `@theme` tokens mapped to the app palette and
      preflight layered so utilities outrank base resets (verified `bg-primary/90`, `text-primary-foreground`)
- [x] Wallpaper picker: 12 thumbs load at 720 × 405, selecting one cross-fades a 3840 × 2160 layer,
      gradient clicks clear the photo, the choice persists
- [x] 4K layout at 3840 × 2160: clock cards 245 px, drawer 540 px, CTA 196 px, no horizontal overflow
- [x] `tsc -b && vite build` passes
- [x] Dev server answers 200; no console errors after fixes
- [x] Timer end-to-end: custom 5 s countdown fires the "Time is up" alert, resets to ready
- [x] Pomodoro start decrements, progress bar advances, Pause label swaps
- [x] Alarm creation persists; repeat day + next-occurrence text correct
- [x] Live wallpaper swap updates the background and persists
- [x] Layout has no horizontal overflow at 1440×900, 820×600 and 390×844; clock fits its panel
- [x] Fixed during checks: React shorthand wiping the wallpaper, drawer covered the clock,
      oversized colon dots, aria-hidden on a focused drawer, Vite watcher crash on locked files
- [ ] Pop-out window render — automation opened a blank popup instead of a PiP window; needs a manual
      check in Chrome/Edge on this machine
- [ ] Audio + 120 Hz smoothness — browser was backgrounded during checks, so animation/audio were not
      observed live (the hidden tab also freezes CSS transitions at frame 0, which is why sizes were
      read with transitions disabled)

## Phase 8 — Ideas not built (deliberately out of scope)
- Tray/desktop app wrapper (Electron or Tauri) for true desktop transparency and global hotkeys
- Multiple saved themes / shareable theme strings
- Task list or subject tags attached to focus sessions
- Weekly/monthly statistics beyond the 7-day strip
- MSN/ambient soundscapes and a screensaver mode
