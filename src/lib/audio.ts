let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let volume = 0.5;
let alarmTimer: ReturnType<typeof setInterval> | null = null;

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ac();
}

export function setVolume(v: number) {
  volume = v;
  if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
}

function tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const c = ac();
  if (!c || !master) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.05);
}

/** The soft mechanical click of a split-flap card. */
export function clickSound() {
  const c = ac();
  if (!c || !master) return;
  const length = Math.floor(c.sampleRate * 0.05);
  const buf = c.createBuffer(1, length, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2100 + Math.random() * 900;
  filter.Q.value = 1.1;
  const g = c.createGain();
  g.gain.value = 0.18;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

export function tickSound() {
  tone(1320, 0, 0.045, 0.05, 'triangle');
}

export function chime() {
  const notes = [659.25, 880, 1174.66];
  notes.forEach((n, i) => tone(n, i * 0.14, 0.9, 0.13, 'sine'));
  tone(329.63, 0, 1.4, 0.06, 'sine');
}

export function alarmStart() {
  alarmStop();
  const blast = () => {
    [880, 1174.66].forEach((n, i) => {
      tone(n, i * 0.18, 0.22, 0.2, 'square');
      tone(n / 2, i * 0.18, 0.22, 0.1, 'sine');
    });
  };
  blast();
  alarmTimer = setInterval(blast, 1200);
}

export function alarmStop() {
  if (alarmTimer) {
    clearInterval(alarmTimer);
    alarmTimer = null;
  }
}

export function speakPreview() {
  chime();
}
