import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { setVolume } from './lib/audio';
import { wallpaperCss } from './lib/defaults';
import { useApp } from './lib/hooks';
import { openPopout, pipSupported } from './lib/pip';
import { actions } from './lib/store';
import { applyTheme } from './lib/theme';
import type { Mode } from './lib/types';
import { Icon } from './components/Icon';
import type { IconName } from './components/Icon';
import { MiniView } from './components/MiniView';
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

function Background() {
  const { settings } = useApp();
  const w = settings.wallpaper;

  // Build one style object: mixing the `background` shorthand with a later
  // `backgroundImage: undefined` would clear the wallpaper entirely.
  const wall = {
    background: w.image
      ? `url(${JSON.stringify(w.image)}) center / cover no-repeat`
      : wallpaperCss(w.preset),
    opacity: w.opacity,
    filter: w.image ? `blur(${w.blur}px) saturate(1.06)` : 'none',
    transform: w.image ? 'scale(1.1)' : 'scale(1)',
  };

  return (
    <div className="bg" style={{ background: settings.bgColor }} aria-hidden="true">
      <div className="bg__wall" style={wall} />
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
  const [toast, setToast] = useState<string | null>(null);
  const winRef = useRef<Window | null>(null);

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
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const handlePopout = useCallback(async () => {
    if (winRef.current && !winRef.current.closed) {
      winRef.current.focus();
      return;
    }
    if (!pipSupported()) {
      setToast('Pop-out needs Chrome or Edge. Use the mini widget with C instead.');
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
      setToast('Pop-out stays above other windows. Press C to dock back.');
    } catch {
      setToast('Could not open a pop-out window here.');
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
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
        case 'r':
          actions.resetCurrent();
          break;
        case 's':
          actions.skipPhase();
          break;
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
  }, [handlePopout]);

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
              <span><span className="kbd">Space</span> start / pause</span>
              <span><span className="kbd">R</span> reset</span>
              <span><span className="kbd">S</span> skip</span>
              <span><span className="kbd">C</span> mini</span>
              <span><span className="kbd">P</span> pop out</span>
            </footer>
          </div>
        )}

        <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <Ringing />
        {toast ? <div className="toast glass">{toast}</div> : null}
      </div>

      {pipMount ? createPortal(<MiniView inPip />, pipMount) : null}
    </>
  );
}
