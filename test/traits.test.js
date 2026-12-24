import { describe, it, expect } from 'vitest';
import fixture from './fixtures/traits-v1.json';
import { generate, HAIR_STYLES, HATS, PERSONALITY } from '../src/lib/avatar/traits.js';

describe('traits', () => {
  it('existing seeds keep their v1 look', () => {
    for (const old of fixture) expect(generate(old.seed)).toMatchObject(old);
  });

  it('is deterministic', () => {
    expect(generate(1234)).toEqual(generate(1234));
  });

  it('never puts a tall hairstyle under a hat', () => {
    for (let s = 0; s < 3000; s++) {
      const t = generate(s * 7919);
      if (t.hat) expect(HAIR_STYLES[t.hair].fitsUnderHat).toBe(true);
    }
  });

  it('personality and tweaks stay within their ranges', () => {
    for (let s = 0; s < 500; s++) {
      const t = generate(s * 104729);
      for (const [k, [lo, hi]] of Object.entries(PERSONALITY)) {
        expect(t.personality[k]).toBeGreaterThanOrEqual(lo);
        expect(t.personality[k]).toBeLessThanOrEqual(hi);
      }
      if (t.hat) {
        const [lo, hi] = HATS[t.hat].tilt ?? [0, 0];
        expect(t.hatTilt).toBeGreaterThanOrEqual(lo);
        expect(t.hatTilt).toBeLessThanOrEqual(hi);
      }
    }
  });
});
