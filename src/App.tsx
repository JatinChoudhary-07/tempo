import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { setVolume } from './lib/audio';
import { buildCursorPalette, sampleLuminance } from './lib/cursor-theme';
import { wallpaperCss } from './lib/defaults';
import { useApp } from './lib/hooks';
import { openPopout, pipSupported } from './lib/pip';
import { actions } from './lib/store';
import { applyTheme } from './lib/theme';
import { remainingOf, stopwatchElapsed } from './lib/format';
import type { Mode, Settings } from './lib/types';
import { photoUrl } from './lib/wallpapers';
import { Icon } from './components/Icon';
import type { IconName } from './components/Icon';
import { MiniView } from './components/MiniView';
import { CursorMultifollow } from './components/ui/motion-cursor-multifollow';
import { Ringing } from './components/Ringing';
import { SettingsPanel } from './components/SettingsPanel';
import { AlarmsView, ClockView, PomodoroView, StopwatchView, TimerView } from './components/views';

const MODES: { id: Mode; label: string; icon: IconName }[] = [
  { id: 'clock', label: 'Clock', icon: 'clock' },
  { id: 'pomodoro', label: 'Pomodoro', icon: 'pomodoro' },
  { id: 'timer', label: 'Timer', icon: 'timer' },
  { id: 'stopwatch', label: 'Stopwatch', icon: 'stopwatch' },
  { id: 'alarms', label: 'Alarms', icon: 'bell' },
];

interface WallLayer {
  key: string;
  bleed: boolean;
  style: CSSProperties;
}

function wallLayer(settings: Settings): WallLayer {
  const w = settings.wallpaper;
  if (w.image) {
    return {
      key: `img:${w.image.slice(-64)}`,
      bleed: w.blur > 0,
      style: {
        background: `url(${JSON.stringify(w.image)}) center / cover no-repeat`,
        filter: `blur(${w.blur}px) saturate(1.06)`,
        transform: 'scale(1.06)',
      },
    };
  }
  if (w.photo) {
    return {
      key: `photo:${w.photo}`,
      bleed: w.blur > 0,
      style: {
        background: `url(${JSON.stringify(photoUrl(w.photo))}) center / cover no-repeat`,
        filter: w.blur ? `blur(${w.blur}px) saturate(1.06)` : 'none',
        transform: w.blur ? 'scale(1.06)' : 'none',
      },
    };
  }
  return { key: `preset:${w.preset}`, bleed: false, style: { background: wallpaperCss(w.preset) } };
}

function Background() {
  const { settings } = useApp();
  const w = settings.wallpaper;
  const layer = useMemo(() => wallLayer(settings), [settings.wallpaper]);
  const lastKey = useRef(layer.key);
  const [stack, setStack] = useState<WallLayer[]>([layer]);
  const reduceMotion = settings.reduceMotion;

  // Crossfade: keep the outgoing wallpaper mounted underneath while the new
  // 4K image fades in on top. Disabled under reduced motion.
  useEffect(() => {
    if (lastKey.current === layer.key) {
      setStack((s) => s.map((l, i) => (i === s.length - 1 ? layer : l)));
      return;
    }
    lastKey.current = layer.key;
    if (reduceMotion) {
      setStack([layer]);
      return;
    }
    setStack((s) => [s[s.length - 1], layer]);
    const t = setTimeout(() => setStack((s) => s.slice(-1)), 1100);
    return () => clearTimeout(t);
  }, [layer, reduceMotion]);

  return (
    <div className="bg" style={{ background: settings.bgColor }} aria-hidden="true">
      {stack.map((l, i) => (
        <div
          key={`${l.key}-${i}`}
                      className={`bg__wall ${l.bleed ? 'is-blurred' : ''} ${
            !reduceMotion && stack.length > 1 && i === stack.length - 1 ? 'is-entering' : ''
          }`}
          style={{ ...l.style, opacity: w.opacity, '--wall-opacity': w.opacity } as CSSProperties}
        />
      ))}
      <div
        className="bg__dim"
        style={{ background: `linear-gradient(180deg, rgba(0,0,0,${w.dim * 0.55}) 0%, rgba(0,0,0,${w.dim}) 100%)` }}
      />
      <div className="bg__vignette" style={{ opacity: w.vignette }} />
      {w.noise ? <div className="bg__noise" /> : null}
      <div className="bg__sheen" />
    </div>
  );
}

export default function App() {
  const s = useApp();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pipMount, setPipMount] = useState<HTMLElement | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [wallLuma, setWallLuma] = useState(0.12);
  const winRef = useRef<Window | null>(null);

  // The cursor rings take their colours from the accent and the wallpaper, so
  // both theme changes and wallpaper swaps recolour them.
  const wallpaper = s.settings.wallpaper;
  useEffect(() => {
    const src = wallpaper.image ?? (wallpaper.photo ? photoUrl(wallpaper.photo) : null);
    if (!src) {
      setWallLuma(0.12);
      return;
    }
    let alive = true;
    void sampleLuminance(src).then((luma) => {
      if (alive) setWallLuma(luma);
    });
    return () => {
      alive = false;
    };
  }, [wallpaper.image, wallpaper.photo]);

  const cursorPalette = useMemo(
    () =>
      buildCursorPalette(
        s.settings.accent,
        wallLuma * wallpaper.opacity * (1 - wallpaper.dim * 0.8),
      ),
    [s.settings.accent, wallLuma, wallpaper.opacity, wallpaper.dim],
  );

  useEffect(() => {
    applyTheme(s.settings);
    setVolume(s.settings.volume);
    if (pipMount) {
      const doc = pipMount.ownerDocument;
      doc.documentElement.style.cssText = document.documentElement.style.cssText;
      doc.documentElement.dataset.font = document.documentElement.dataset.font ?? 'sans';
      doc.documentElement.dataset.motion = document.documentElement.dataset.motion ?? 'full';
    }
  }, [s.settings, pipMount]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 5000 : 3800);
    return () => clearTimeout(t);
  }, [toast]);

  // Keep the tab title in sync with running sessions.
  useEffect(() => {
    const fmt = (ms: number) => {
      const t = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(t / 3600);
      const m = Math.floor((t % 3600) / 60);
      const sec = t % 60;
      if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
      return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    };
    let title = 'Tempo — flip clock & study timer';
    if (s.mode === 'pomodoro' && s.pomodoro.running) {
      const rem = remainingOf(s.pomodoro, s.now);
      const phase =
        s.pomodoro.phase === 'focus'
          ? 'Focus'
          : s.pomodoro.phase === 'short'
            ? 'Break'
            : 'Long break';
      title = `${fmt(rem)} · ${phase}`;
    } else if (s.mode === 'timer' && s.timer.running) {
      title = `Timer ${fmt(remainingOf(s.timer, s.now))}`;
    } else if (s.mode === 'stopwatch' && s.stopwatch.running) {
      title = `Stopwatch ${fmt(stopwatchElapsed(s.stopwatch, s.now))}`;
    }
    document.title = title;
  }, [s]);

  const handlePopout = useCallback(async () => {
    if (winRef.current && !winRef.current.closed) {
      winRef.current.focus();
      return;
    }
    if (!pipSupported()) {
      setToast({ msg: 'Pop-out needs Chrome or Edge. Use the mini widget with C instead.' });
      return;
    }
    try {
      const win = await openPopout();
      if (!win) return;
      winRef.current = win;
      const mount = win.document.createElement('div');
      mount.id = 'tempo-pip';
      win.document.body.appendChild(mount);
      setPipMount(mount);
      win.addEventListener('pagehide', () => {
        winRef.current = null;
        setPipMount(null);
      });
      setToast({ msg: 'Pop-out stays above other windows. Press C to dock back.' });
    } catch {
      setToast({ msg: 'Could not open a pop-out window here.' });
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // While the completion ring is open, Space/Enter dismiss it.
      if (document.querySelector('[role="alertdialog"]')) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          actions.dismissRing();
        }
        return;
      }
      // Don't hijack keyboard activation of interactive elements.
      if (
        t &&
        (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(t.tagName) ||
          !!t.closest('button, a, [role="switch"], [role="button"]'))
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        actions.dismissRing();
        setSettingsOpen(false);
        actions.toggleCompact(false);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        actions.toggleRun();
        return;
      }
      switch (e.key.toLowerCase()) {
        case 'r': {
          const s0 = s;
          const now = Date.now();
          let elapsed = 0;
          if (s0.mode === 'pomodoro') elapsed = s0.pomodoro.running ? s0.pomodoro.durationMs - remainingOf(s0.pomodoro, now) : 0;
          else if (s0.mode === 'timer') elapsed = s0.timer.running ? s0.timer.durationMs - remainingOf(s0.timer, now) : 0;
          else if (s0.mode === 'stopwatch') elapsed = stopwatchElapsed(s0.stopwatch, now);
          if (elapsed > 60_000) {
            if (undoTimer.current) clearTimeout(undoTimer.current);
            setToast({ msg: 'Reset in 5s', undo: () => { if (undoTimer.current) clearTimeout(undoTimer.current); setToast(null); } });
            undoTimer.current = setTimeout(() => {
              actions.resetCurrent();
              setToast(null);
            }, 5000);
          } else {
            actions.resetCurrent();
          }
          break;
        }
        case 's': {
          const s0 = s;
          const now = Date.now();
          let elapsed = 0;
          if (s0.mode === 'pomodoro') elapsed = s0.pomodoro.running ? s0.pomodoro.durationMs - remainingOf(s0.pomodoro, now) : 0;
          else if (s0.mode === 'timer') elapsed = s0.timer.running ? s0.timer.durationMs - remainingOf(s0.timer, now) : 0;
          else if (s0.mode === 'stopwatch') elapsed = s0.stopwatch.laps.length > 0 ? 1 : 0; // skip clears laps
          if (elapsed > 60_000 || (s0.mode === 'stopwatch' && s0.stopwatch.laps.length > 0)) {
            if (undoTimer.current) clearTimeout(undoTimer.current);
            setToast({ msg: 'Skip in 5s', undo: () => { if (undoTimer.current) clearTimeout(undoTimer.current); setToast(null); } });
            undoTimer.current = setTimeout(() => {
              actions.skipPhase();
              setToast(null);
            }, 5000);
          } else {
            actions.skipPhase();
          }
          break;
        }
        case 'c':
          actions.toggleCompact();
          break;
        case 'p':
          void handlePopout();
          break;
        case ',':
          setSettingsOpen((v) => !v);
          break;
        case '1':
          actions.setMode('clock');
          break;
        case '2':
          actions.setMode('pomodoro');
          break;
        case '3':
          actions.setMode('timer');
          break;
        case '4':
          actions.setMode('stopwatch');
          break;
        case '5':
          actions.setMode('alarms');
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePopout, s]);

  const view =
    s.mode === 'pomodoro' ? (
      <PomodoroView />
    ) : s.mode === 'timer' ? (
      <TimerView />
    ) : s.mode === 'stopwatch' ? (
      <StopwatchView />
    ) : s.mode === 'alarms' ? (
      <AlarmsView />
    ) : (
      <ClockView />
    );

  return (
    <>
      <div className={`app ${s.compact ? 'app--compact' : ''}`} data-drawer={settingsOpen}>
        <Background />

        {s.compact ? (
          <div className="compact-wrap">
            <MiniView onOpenSettings={() => setSettingsOpen(true)} />
          </div>
        ) : (
          <div className="shell">
            <header className="topbar">
              <div className="brand">
                <span className="brand__mark" aria-hidden>
                  <i />
                  <i />
                </span>
                <span className="brand__name">Tempo</span>
              </div>

              <nav className="modes glass" aria-label="Timer mode">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={s.mode === m.id ? 'is-on' : ''}
                    onClick={() => actions.setMode(m.id)}
                    aria-pressed={s.mode === m.id}
                    title={`${m.label} (${MODES.indexOf(m) + 1})`}
                  >
                    <Icon name={m.icon} size={16} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </nav>

              <div className="tools">
                <button type="button" className="iconbtn" onClick={() => void handlePopout()} title="Pop out (P)" aria-label="Pop out mini window">
                  <Icon name="pip" />
                </button>
                <button type="button" className="iconbtn" onClick={() => actions.toggleCompact(true)} title="Mini widget (C)" aria-label="Mini widget">
                  <Icon name="collapse" />
                </button>
                <button
                  type="button"
                  className={`iconbtn ${settingsOpen ? 'is-on' : ''}`}
                  onClick={() => setSettingsOpen((v) => !v)}
                  title="Customize (,)" aria-label="Customize"
                >
                  <Icon name="settings" />
                </button>
              </div>
            </header>

            <main className="stage" key={s.mode}>
              {view}
            </main>

            <footer className="foot">
              {['pomodoro', 'timer', 'stopwatch'].includes(s.mode) ? (
                <>
                  <span><span className="kbd">Space</span> start / pause</span>
                  <span><span className="kbd">R</span> reset</span>
                  <span><span className="kbd">S</span> skip</span>
                </>
              ) : null}
              <span><span className="kbd">C</span> mini</span>
              <span><span className="kbd">P</span> pop out</span>
              <span><span className="kbd">,</span> settings</span>
              <span><span className="kbd">1</span>–<span className="kbd">5</span> tabs</span>
            </footer>
          </div>
        )}

        <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <Ringing />
        {toast ? (
          <div className="toast glass">
            <span>{toast.msg}</span>
            {toast.undo ? (
              <button type="button" className="linkbtn" onClick={toast.undo}>
                Undo
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <CursorMultifollow palette={cursorPalette} />

      {pipMount ? createPortal(<MiniView inPip />, pipMount) : null}
    </>
  );
}
