// Optional sound: mirrors the visual signal generator with WebAudio.
const TYPES = { SIN: 'sine', SQR: 'square', SAW: 'sawtooth', TRI: 'triangle' };

/** Shared live values written by the background each frame. */
export const live = { f0: 220, mouseFreq: 0, mouseAmp: 0, burst: 0 };

let ctx = null;
let nodes = null;
let timer = null;

export function startAudio(getParams) {
  ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.07;
  master.connect(ctx.destination);

  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  oscGain.gain.value = 0.5;
  osc.connect(oscGain).connect(master);

  const tone = ctx.createOscillator();
  const toneGain = ctx.createGain();
  toneGain.gain.value = 0;
  tone.connect(toneGain).connect(master);

  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0;
  noise.connect(noiseGain).connect(master);

  osc.start();
  tone.start();
  noise.start();
  nodes = { osc, tone, toneGain, noiseGain };

  timer = setInterval(() => {
    const p = getParams();
    const now = ctx.currentTime;
    osc.type = TYPES[p.wave];
    osc.frequency.setTargetAtTime(live.f0, now, 0.02);
    tone.frequency.setTargetAtTime(Math.max(20, live.mouseFreq), now, 0.02);
    toneGain.gain.setTargetAtTime(live.mouseAmp * 0.6, now, 0.03);
    noiseGain.gain.setTargetAtTime(p.noise * 0.35 + live.burst * 0.8, now, 0.02);
  }, 30);
}

export function stopAudio() {
  clearInterval(timer);
  ctx?.close();
  ctx = nodes = null;
}
