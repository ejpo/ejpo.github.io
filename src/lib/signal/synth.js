// Pure signal synthesis + analysis: no DOM, so it can be unit tested.
import { FS, N, fft, hann, harmonics } from './dsp.js';

export const BINS = N / 2;
export const LFO_HZ = 0.35; // FM vibrato rate
export const DB_FLOOR = -66;

export function createSynth() {
  return {
    buf: new Float64Array(N),
    re: new Float64Array(N),
    im: new Float64Array(N),
    mag: new Float64Array(BINS), // linear magnitude per bin
    level: new Float64Array(BINS), // 0..1 display level (dB scaled), unsmoothed
    phase: 0,
    mphase: 0,
    burst: 0,
  };
}

/**
 * Fill s.buf with one block.
 * params: { wave, freq, fm, noise }   tone: { freq, amp }   now: seconds
 * Returns the instantaneous fundamental f0.
 */
export function synthesize(s, params, tone, now, rand = Math.random) {
  const f0 = params.freq * (1 + params.fm * 0.3 * Math.sin(2 * Math.PI * LFO_HZ * now));
  const hs = harmonics(params.wave, f0);
  for (let i = 0; i < N; i++) {
    s.phase = (s.phase + f0 / FS) % 1;
    s.mphase = (s.mphase + tone.freq / FS) % 1;
    let v = 0;
    for (const [k, a] of hs) v += a * Math.sin(2 * Math.PI * k * s.phase);
    v = v * 0.5 + tone.amp * 0.7 * Math.sin(2 * Math.PI * s.mphase);
    v += (params.noise * 0.6 + s.burst) * (rand() * 2 - 1);
    s.buf[i] = v;
  }
  s.burst *= 0.82;
  return f0;
}

const BAND_EDGES = [0, 300, 1500, FS / 2];

/** FFT the current block and derive features. */
export function analyze(s) {
  const { buf, re, im, mag, level } = s;
  let energy = 0;
  for (let i = 0; i < N; i++) {
    energy += buf[i] * buf[i];
    re[i] = buf[i] * hann[i];
    im[i] = 0;
  }
  fft(re, im);
  let sum = 0, wsum = 0, peak = 1;
  const bands = [0, 0, 0];
  for (let b = 0; b < BINS; b++) {
    const m = (Math.hypot(re[b], im[b]) * 4) / N;
    mag[b] = m;
    level[b] = Math.max(0, Math.min(1, (20 * Math.log10(m + 1e-9) - DB_FLOOR) / -DB_FLOOR));
    const f = (b * FS) / N;
    if (b > 0) {
      sum += m;
      wsum += m * f;
      if (m > mag[peak]) peak = b;
    }
    bands[f < BAND_EDGES[1] ? 0 : f < BAND_EDGES[2] ? 1 : 2] += m * m;
  }
  // parabolic interpolation around the peak bin
  let pf = peak;
  if (peak > 0 && peak < BINS - 1) {
    const [a, b, c] = [mag[peak - 1], mag[peak], mag[peak + 1]];
    const d = a - 2 * b + c;
    if (d !== 0) pf = peak + (0.5 * (a - c)) / d;
  }
  return {
    rms: Math.sqrt(energy / N),
    centroid: sum > 0 ? wsum / sum : 0,
    peakFreq: (pf * FS) / N,
    low: Math.sqrt(bands[0]),
    mid: Math.sqrt(bands[1]),
    high: Math.sqrt(bands[2]),
  };
}

/** 0..1: how closely the tone sits on a harmonic (1..8) of f0 (within 8% of f0). */
export function harmony(f0, toneFreq, toneAmp) {
  if (toneAmp < 0.15 || f0 <= 0) return 0;
  const k = Math.round(toneFreq / f0);
  if (k < 1 || k > 8) return 0;
  const err = Math.abs(toneFreq - k * f0) / f0;
  return Math.max(0, 1 - err / 0.08);
}
