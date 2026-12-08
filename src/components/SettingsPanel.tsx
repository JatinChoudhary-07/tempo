import { useRef, useState } from 'react';
import { WALLPAPERS } from '../lib/defaults';
import { PHOTO_WALLPAPERS, photoById, photoThumb } from '../lib/wallpapers';
import { useApp } from '../lib/hooks';
import { fileToDataUrl } from '../lib/image';
import { actions } from '../lib/store';
import { Icon } from './Icon';
import { ColorField, Section, Segmented, Slider, Switch, TextCommit } from './ui';

export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useApp();
  const st = s.settings;
  const fileRef = useRef<HTMLInputElement>(null);
  const [armed, setArmed] = useState(false);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await fileToDataUrl(file);
      actions.patchWallpaper({ image: url });
    } catch {
      /* keep the current wallpaper if the file cannot be decoded */
    }
  };

  const commitPresets = (txt: string) => {
    const nums = txt
      .split(/[,\s]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 240);
    const uniq = Array.from(new Set(nums)).sort((a, b) => a - b).slice(0, 8);
    if (uniq.length) actions.setPresets(uniq);
  };

  const toggleNotify = async (next: boolean) => {
    if (next && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return;
      } catch {
        return;
      }
    }
    actions.patchSettings({ notify: next });
  };

  return (
    <aside className={`panel glass ${open ? 'is-open' : ''}`} aria-label="Customize">
      <header className="panel__head">
        <div>
          <p className="eyebrow">Customize</p>
          <h2>Make it yours</h2>
        </div>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Close settings">
          <Icon name="x" />
        </button>
      </header>

      <div className="panel__scroll">
        <Section title="Wallpaper" hint="Twelve curated 4K photographs, a gradient, or your own image. Changes apply live.">
          <div className="photogrid">
            {PHOTO_WALLPAPERS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`photo ${
                  st.wallpaper.photo === p.id && !st.wallpaper.image ? 'is-on' : ''
                }`}
                onClick={() => actions.patchWallpaper({ photo: p.id, image: null })}
                title={`${p.name} — ${p.credit}`}
              >
                <img src={photoThumb(p.id)} alt={p.name} loading="lazy" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <p className="photo-note">
            {st.wallpaper.photo
              ? `${photoById(st.wallpaper.photo)?.name ?? ''} · 3840 × 2160 · ${
                  photoById(st.wallpaper.photo)?.credit ?? ''
                }`
              : '4K photographs from Unsplash and WallpaperFlare.'}
          </p>

          <p className="subhead">Gradients</p>
          <div className="wallgrid">
            {WALLPAPERS.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`wall ${
                  st.wallpaper.preset === w.id && !st.wallpaper.photo && !st.wallpaper.image ? 'is-on' : ''
                }`}
                onClick={() => actions.patchWallpaper({ preset: w.id, photo: null, image: null })}
              >
                <span className="wall__swatch" style={{ background: w.css }} />
                <span className="wall__name">{w.name}</span>
              </button>
            ))}
          </div>

          <div className="inline">
            <button type="button" className="minibtn" onClick={() => fileRef.current?.click()}>
              <Icon name="image" size={16} />
              Upload image
            </button>
            {st.wallpaper.image ? (
              <button type="button" className="minibtn minibtn--quiet" onClick={() => actions.patchWallpaper({ image: null })}>
                Remove image
              </button>
            ) : null}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          </div>

          <Slider
            label="Wallpaper blur"
            value={st.wallpaper.blur}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => actions.patchWallpaper({ blur: v })}
          />
          <Slider
            label="Background opacity"
            value={Math.round(st.wallpaper.opacity * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => actions.patchWallpaper({ opacity: v / 100 })}
            hint="0% shows only the base colour underneath."
          />
          <Slider
            label="Dim"
            value={Math.round(st.wallpaper.dim * 100)}
            min={0}
            max={90}
            unit="%"
            onChange={(v) => actions.patchWallpaper({ dim: v / 100 })}
          />
          <Slider
            label="Vignette"
            value={Math.round(st.wallpaper.vignette * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => actions.patchWallpaper({ vignette: v / 100 })}
          />
          <ColorField label="Base colour" value={st.bgColor} onChange={(v) => actions.patchSettings({ bgColor: v })} />
          <Switch
            label="Film grain"
            checked={st.wallpaper.noise}
            onChange={(v) => actions.patchWallpaper({ noise: v })}
          />
        </Section>

        <Section title="Glass" hint="How much the floating panels frost the wallpaper behind them.">
          <Slider
            label="Panel tint"
            value={Math.round(st.glassAlpha * 100)}
            min={0}
            max={60}
            unit="%"
            onChange={(v) => actions.patchSettings({ glassAlpha: v / 100 })}
          />
          <Slider
            label="Frost"
            value={st.glassBlur}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => actions.patchSettings({ glassBlur: v })}
          />
          <Slider
            label="Edge light"
            value={Math.round(st.glassBorder * 100)}
            min={0}
            max={50}
            unit="%"
            onChange={(v) => actions.patchSettings({ glassBorder: v / 100 })}
          />
          <Slider
            label="Corner radius"
            value={st.radius}
            min={0}
            max={36}
            unit="px"
            onChange={(v) => actions.patchSettings({ radius: v })}
          />
          <Slider
            label="Card depth"
            value={Math.round(st.cardAlpha * 100)}
            min={10}
            max={95}
            unit="%"
            onChange={(v) => actions.patchSettings({ cardAlpha: v / 100 })}
          />
        </Section>

        <Section title="Digits">
          <ColorField label="Accent" value={st.accent} onChange={(v) => actions.patchSettings({ accent: v })} />
          <ColorField
            label="Digit colour"
            value={st.digitColor}
            onChange={(v) => actions.patchSettings({ digitColor: v })}
          />
          <Segmented
            label="Typeface"
            value={st.digitFont}
            onChange={(v) => actions.patchSettings({ digitFont: v as typeof st.digitFont })}
            options={[
              { value: 'sans', label: 'Sans' },
              { value: 'mono', label: 'Mono' },
              { value: 'serif', label: 'Serif' },
              { value: 'wide', label: 'Wide' },
            ]}
          />
          <Slider
            label="Digit size"
            value={Math.round(st.digitScale * 100)}
            min={60}
            max={140}
            unit="%"
            onChange={(v) => actions.patchSettings({ digitScale: v / 100 })}
          />
          <Switch label="24-hour clock" checked={!st.hour12} onChange={(v) => actions.patchSettings({ hour12: !v })} />
          <Switch label="Show seconds" checked={st.showSeconds} onChange={(v) => actions.patchSettings({ showSeconds: v })} />
          <Switch label="Show date" checked={st.showDate} onChange={(v) => actions.patchSettings({ showDate: v })} />
          <TextCommit
            label="Clock caption"
            value={st.clockLabel}
            placeholder="e.g. Revision block"
            onCommit={(v) => actions.patchSettings({ clockLabel: v })}
          />
        </Section>

        <Section title="Motion & sound" hint="Flip sound is off by default — ticking is opt-in.">
          <Slider
            label="Flip duration"
            value={st.flipMs}
            min={200}
            max={900}
            step={20}
            unit="ms"
            onChange={(v) => actions.patchSettings({ flipMs: v })}
          />
          <Slider
            label="Volume"
            value={Math.round(st.volume * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => actions.patchSettings({ volume: v / 100 })}
          />
          <Switch label="Flip click" checked={st.flipSound} onChange={(v) => actions.patchSettings({ flipSound: v })} />
          <Switch label="Ticking" checked={st.tickSound} onChange={(v) => actions.patchSettings({ tickSound: v })} />
          <Switch
            label="Flip animation"
            checked={st.flipAnim}
            onChange={(v) => actions.patchSettings({ flipAnim: v })}
            hint="Turn off for instant digit changes."
          />
          <Switch
            label="Reduce motion"
            checked={st.reduceMotion}
            onChange={(v) => actions.patchSettings({ reduceMotion: v })}
            hint="Stops the card animation, keeps the timer exact."
          />
          <Switch
            label="Desktop notifications"
            checked={st.notify}
            onChange={(v) => void toggleNotify(v)}
            hint="So you notice a finished session in another window."
          />
        </Section>

        <Section title="Pomodoro" hint="Defaults from the original technique: 25 / 5, long break after 4.">
          <Slider
            label="Focus"
            value={st.pomodoro.focus}
            min={1}
            max={90}
            unit=" min"
            onChange={(v) => actions.patchPomodoro({ focus: v })}
          />
          <Slider
            label="Short break"
            value={st.pomodoro.short}
            min={1}
            max={30}
            unit=" min"
            onChange={(v) => actions.patchPomodoro({ short: v })}
          />
          <Slider
            label="Long break"
            value={st.pomodoro.long}
            min={5}
            max={60}
            unit=" min"
            onChange={(v) => actions.patchPomodoro({ long: v })}
          />
          <Slider
            label="Rounds before long break"
            value={st.pomodoro.rounds}
            min={2}
            max={8}
            onChange={(v) => actions.patchPomodoro({ rounds: v })}
          />
          <Switch
            label="Auto-start next phase"
            checked={st.pomodoro.autoStart}
            onChange={(v) => actions.patchPomodoro({ autoStart: v })}
            hint="Off means you choose when the next block begins."
          />
        </Section>

        <Section title="Timer presets">
          <TextCommit
            label="Presets (minutes, comma separated)"
            value={st.presets.join(', ')}
            onCommit={commitPresets}
            hint="Up to eight. Used as quick-start chips on the Timer tab."
          />
        </Section>

        <Section title="Reset">
          <button
            type="button"
            className={`minibtn ${armed ? 'minibtn--danger' : ''}`}
            onClick={() => {
              if (!armed) {
                setArmed(true);
                return;
              }
              actions.resetAll();
              setArmed(false);
            }}
          >
            {armed ? 'Tap again to confirm reset' : 'Reset all settings'}
          </button>
        </Section>
      </div>

      <footer className="panel__foot">
        <span className="kbd">Space</span> start
        <span className="kbd">R</span> reset
        <span className="kbd">S</span> skip
        <span className="kbd">C</span> mini
        <span className="kbd">P</span> pop out
      </footer>
    </aside>
  );
}
