import { describe, it, expect } from 'vitest';
import { FS, N } from '../src/lib/signal/dsp.js';
import { createSynth, synthesize, analyze, harmony } from '../src/lib/signal/synth.js';

const silent = { freq: 0, amp: 0 };
function run(params, tone = silent) {
  const s = createSynth();
  synthesize(s, params, tone, 0, () => 0.5);
  return analyze(s);
}

describe('synth features', () => {
  it('finds the peak and centroid of a pure sine', () => {
    const f = run({ wave: 'SIN', freq: 440, fm: 0, noise: 0 });
    expect(f.peakFreq).toBeCloseTo(440, -1);
    expect(Math.abs(f.centroid - 440)).toBeLessThan(60);
    expect(f.rms).toBeCloseTo(0.5 / Math.SQRT2, 2);
  });

  it('puts a low sine in the low band and a high one in the high band', () => {
    const lo = run({ wave: 'SIN', freq: 100, fm: 0, noise: 0 });
    const hi = run({ wave: 'SIN', freq: 2000, fm: 0, noise: 0 });
    expect(lo.low).toBeGreaterThan(lo.high * 10);
    expect(hi.high).toBeGreaterThan(hi.low * 10);
  });

  it('a square wave has a higher centroid than a sine at the same pitch', () => {
    const sin = run({ wave: 'SIN', freq: 200, fm: 0, noise: 0 });
    const sqr = run({ wave: 'SQR', freq: 200, fm: 0, noise: 0 });
    expect(sqr.centroid).toBeGreaterThan(sin.centroid * 1.5);
  });

  it('the mouse tone shows up as the peak when loud', () => {
    const f = run({ wave: 'SIN', freq: 200, fm: 0, noise: 0 }, { freq: 3000, amp: 1 });
    expect(f.peakFreq).toBeCloseTo(3000, -2);
  });

  it('detects harmonics', () => {
    expect(harmony(200, 600, 0.5)).toBeCloseTo(1);
    expect(harmony(200, 700, 0.5)).toBe(0);
    expect(harmony(200, 600, 0.05)).toBe(0);
    expect(harmony(200, 2000, 0.5)).toBe(0); // beyond 8th harmonic
  });

  it('constants are sane', () => {
    expect(N & (N - 1)).toBe(0);
    expect(FS / N).toBe(8);
  });
});
