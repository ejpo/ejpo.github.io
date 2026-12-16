// One animation loop that runs the synth, analyses it, and hands the result to subscribers
// (the background, the avatar and the audio output all read from here).
import { FS } from './dsp.js';
import { createSynth, synthesize, analyze, harmony, LFO_HZ } from './synth.js';
import { live } from './audio.js';

const synth = createSynth();
const subscribers = new Set();
const pingListeners = new Set();

/** Everything a consumer might want, updated every frame. */
export const frame = {
  synth,
  params: null,
  now: 0,
  dt: 1 / 60,
  f0: 0,
  lfo: 0, // FM vibrato position (-1..1)
  rms: 0,
  centroid: 0,
  peakFreq: 0,
  low: 0,
  mid: 0,
  high: 0,
  harmony: 0,
  burst: 0,
  pingAge: Infinity, // seconds since the last click ping
  pointer: { x: 0, y: 0, nx: 0, ny: 0, active: false, idle: Infinity, seen: false },
  tone: { freq: 0, amp: 0 },
};

let raf = 0;
let running = false;

export function start(params) {
  frame.params = params;
  if (running) return stop;
  running = true;
  const p = frame.pointer;

  const onMove = (e) => {
    if (!p.seen && e.clientX === 0 && e.clientY === 0) return; // synthetic event some browsers fire on load
    p.x = e.clientX;
    p.y = e.clientY;
    p.active = e.pointerType !== 'touch' || e.buttons > 0;
    p.idle = 0;
    p.seen = true;
  };
  const onDown = (e) => {
    onMove(e);
    p.active = true;
    if (e.target.closest?.('.panel, button, a, [role=slider]')) return;
    ping(e.clientX, e.clientY);
  };
  const onUp = (e) => { if (e.pointerType === 'touch') p.active = false; };
  const onLeave = () => (p.active = false);
  addEventListener('pointermove', onMove);
  addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);
  document.documentElement.addEventListener('pointerleave', onLeave);

  let last = performance.now();
  const loop = (ms) => {
    raf = requestAnimationFrame(loop);
    frame.dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    frame.now = ms / 1000;
    const W = innerWidth, H = innerHeight;
    p.nx = p.x / W;
    p.ny = p.y / H;
    p.idle += frame.dt;

    const t = frame.tone;
    t.amp += ((p.active ? 0.25 + 0.75 * (1 - p.ny) : 0) - t.amp) * 0.15;
    t.freq = p.nx * (FS / 2);

    frame.f0 = synthesize(synth, params, t, frame.now);
    Object.assign(frame, analyze(synth));
    frame.lfo = Math.sin(2 * Math.PI * LFO_HZ * frame.now);
    frame.burst = synth.burst;
    frame.harmony = harmony(frame.f0, t.freq, t.amp);
    frame.pingAge += frame.dt;
    Object.assign(live, { f0: frame.f0, mouseFreq: t.freq, mouseAmp: t.amp, burst: synth.burst });

    for (const fn of subscribers) fn(frame);
  };
  raf = requestAnimationFrame(loop);

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
  }
  return stop;
}

export function ping(x, y) {
  synth.burst = 1;
  frame.pingAge = 0;
  for (const fn of pingListeners) fn(x, y);
}

/** Run fn(frame) every frame. Returns an unsubscribe function. */
export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function onPing(fn) {
  pingListeners.add(fn);
  return () => pingListeners.delete(fn);
}
