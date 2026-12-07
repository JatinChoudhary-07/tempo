import { useApp } from '../lib/hooks';
import { actions } from '../lib/store';
import { Icon } from './Icon';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const COPY = {
  focus: {
    eyebrow: 'Focus complete',
    body: 'Nice work. Stretch, get water, and start the break when you are ready.',
  },
  break: {
    eyebrow: 'Break over',
    body: 'Ease back in. Your next focus block is queued up.',
  },
  timer: {
    eyebrow: 'Time is up',
    body: 'Your countdown has finished.',
  },
  alarm: {
    eyebrow: 'Alarm',
    body: 'Your alarm is ringing.',
  },
};

export function Ringing() {
  const { ringing } = useApp();
  if (!ringing) return null;
  const copy = COPY[ringing.kind];

  return (
    <div className="ring" role="alertdialog" aria-modal="true" aria-label={copy.eyebrow}>
      <div className="ring__backdrop" />
      <div className="ring__card glass">
        <span className="ring__icon">
          <Icon name={ringing.kind === 'alarm' ? 'bell' : 'check'} size={22} />
        </span>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2 className="ring__title">{ringing.label}</h2>
        <p className="ring__body">{copy.body}</p>
        <div className="ring__actions">
          {ringing.kind === 'alarm' ? (
            <button type="button" className="btn btn--ghost" onClick={() => actions.snooze(5)}>
              Snooze 5 min
            </button>
          ) : null}
          <LiquidButton
            type="button"
            size="xl"
            onClick={actions.dismissRing}
            autoFocus
            className="liquid-cta rounded-full bg-primary/90 px-8 text-primary-foreground hover:bg-primary"
          >
            Dismiss
          </LiquidButton>
        </div>
      </div>
    </div>
  );
}
