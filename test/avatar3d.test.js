import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { generate, HAIR, HAT_LIST, GLASSES_LIST, TOP_LIST, FACIAL_LIST, MOUTH_LIST, HAIR_STYLES } from '../src/lib/avatar/traits.js';
import { createBehaviour } from '../src/lib/avatar/3d/behaviour.js';

// three needs a canvas for painted textures; a no-op 2D context is enough to build geometry in Node.
beforeAll(() => {
  const ctx = new Proxy({}, { get: (_, k) => (k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
});

function finite(obj) {
  let bad = 0, verts = 0;
  obj.traverse((o) => {
    const p = o.geometry?.attributes?.position;
    if (!p) return;
    verts += p.count;
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) bad++;
  });
  return { bad, verts };
}

const base = generate(42);
const variants = [
  ...HAIR.map((hair) => ({ hair, hat: null })),
  ...HAT_LIST.map((hat) => ({ hat, hair: 'messy' })),
  ...GLASSES_LIST.map((glasses) => ({ glasses })),
  ...TOP_LIST.map((top) => ({ top })),
  ...FACIAL_LIST.map((facial) => ({ facial })),
  ...MOUTH_LIST.map((mouth) => ({ mouth })),
  { earring: true, freckles: true },
];

describe('3D avatar', async () => {
  const { buildAvatar } = await import('../src/lib/avatar/3d/build.js');

  it.each(variants.map((v) => [JSON.stringify(v), v]))('builds %s', (_, v) => {
    const a = buildAvatar({ ...base, ...v });
    const { bad, verts } = finite(a.root);
    expect(bad).toBe(0);
    expect(verts).toBeGreaterThan(1000);
    const b = createBehaviour({ ...base, ...v }, () => 0.5);
    a.apply(b.update({ now: 1, dt: 1 / 60, look: { x: 0.5, y: -0.2 }, pointerIdle: 0, pointerSeen: true, rms: 0.4, low: 0.2,
      wave: 'SIN', fm: 0.3, noise: 0.2, lfo: 0.5, toneAmp: 0.5, toneFreq: 900, harmony: 0, pingAge: 0.1, reduced: false }));
    a.dispose();
  });

  it('keeps hats over the hair (hair is flattened under hats)', () => {
    for (const hat of HAT_LIST) for (const hair of HAIR.filter((h) => HAIR_STYLES[h].fitsUnderHat)) {
      const a = buildAvatar({ ...base, hat, hair });
      const box = new THREE.Box3().setFromObject(a.rig.hatPivot);
      expect(box.isEmpty()).toBe(false);
      a.dispose();
    }
  });
});

describe('behaviour', () => {
  const run = (over, frames = 120) => {
    const b = createBehaviour(base, () => 0.5);
    let p;
    for (let i = 0; i < frames; i++) {
      p = b.update({ now: i / 60, dt: 1 / 60, look: { x: 0, y: 0 }, pointerIdle: 0, pointerSeen: true, rms: 0.2, low: 0.1,
        wave: 'SIN', fm: 0, noise: 0, lfo: 0, toneAmp: 0, toneFreq: 600, harmony: 0, pingAge: Infinity, reduced: false, ...over });
    }
    return p;
  };
  it('turns its head towards the cursor', () => {
    expect(run({ look: { x: 1.5, y: 0 } }).headYaw).toBeGreaterThan(0.2);
    expect(run({ look: { x: -1.5, y: 0 } }).headYaw).toBeLessThan(-0.2);
    expect(run({ look: { x: 0, y: 1.5 } }).headPitch).toBeGreaterThan(0.1);
  });
  it('winces at a very loud tone', () => {
    const p = run({ toneAmp: 0.98, toneFreq: 2000 });
    expect(p.wince).toBeGreaterThan(0.8);
    expect(p.eyeOpen).toBeLessThan(0.4);
  });
  it('smiles when the tone is on a harmonic', () => {
    const p = run({ toneAmp: 0.5, toneFreq: 660, harmony: 1 }, 240);
    expect(p.happy).toBeGreaterThan(0.8);
    expect(p.mouth.smile).toBeGreaterThan(run({}).mouth.smile);
  });
  it('makes an "ooh" for high tones and frowns for low ones', () => {
    expect(run({ toneAmp: 0.5, toneFreq: 4000 }).mouth.open).toBeGreaterThan(0.25);
    expect(run({ toneAmp: 0.5, toneFreq: 80 }).mouth.smile).toBeLessThan(0);
  });
  it('reduced motion damps reactions', () => {
    const full = run({ noise: 1 });
    const calm = run({ noise: 1, reduced: true });
    expect(calm.glitch).toBe(0);
    expect(full.glitch).toBeGreaterThan(0.5);
  });
});

describe('arms', () => {
  const run = (over, frames = 180) => {
    const b = createBehaviour(base, () => 0.5);
    let p;
    for (let i = 0; i < frames; i++) {
      p = b.update({ now: 10 + i / 60, dt: 1 / 60, look: { x: 0, y: 0 }, pointerIdle: 0, pointerSeen: true, rms: 0.05, low: 0,
        wave: 'SIN', fm: 0, noise: 0, lfo: 0, toneAmp: 0, toneFreq: 600, harmony: 0, pingAge: Infinity, reduced: false, ...over });
    }
    return p.arms;
  };
  it('waves hello first, then rests', () => {
    const b = createBehaviour(base, () => 0.5);
    const inp = { dt: 1 / 60, look: { x: 0, y: 0 }, pointerIdle: 0, pointerSeen: true, rms: 0, low: 0, wave: 'SIN', fm: 0, noise: 0,
      lfo: 0, toneAmp: 0, toneFreq: 600, harmony: 0, pingAge: Infinity, reduced: false };
    let p;
    for (let i = 0; i < 40; i++) p = b.update({ ...inp, now: i / 60 });
    expect(p.arms[1].wave).toBeGreaterThan(0.5);
    for (let i = 40; i < 400; i++) p = b.update({ ...inp, now: i / 60 });
    expect(p.arms[1].wave).toBeLessThan(0.05);
  });
  it('covers its ears when it winces', () => {
    const a = run({ toneAmp: 0.98, toneFreq: 2000 });
    expect(a[0].ears).toBeGreaterThan(0.7);
    expect(a[1].ears).toBeGreaterThan(0.7);
  });
  it('cheers on a harmonic, hugs itself in noise, dances to a loud signal', () => {
    expect(run({ harmony: 1, toneAmp: 0.5, toneFreq: 660 }, 300)[0].cheer).toBeGreaterThan(0.7);
    expect(run({ noise: 1 })[0].hug).toBeGreaterThan(0.7);
    expect(run({ rms: 0.6 })[0].groove).toBeGreaterThan(0.5);
  });

  it('IK reaches targets within range and clamps the rest', async () => {
    const { solveArm } = await import('../src/lib/avatar/3d/parts/arms.js');
    const S = new THREE.Vector3(1, 0, 0);
    const near = solveArm(S, new THREE.Vector3(1.5, -1.2, 0.4), 0.95, 0.9, new THREE.Vector3(1, -0.3, -0.5).normalize());
    expect(near.hand.distanceTo(new THREE.Vector3(1.5, -1.2, 0.4))).toBeLessThan(1e-6);
    expect(near.elbow.distanceTo(S)).toBeCloseTo(0.95, 5);
    expect(near.elbow.distanceTo(near.hand)).toBeCloseTo(0.9, 5);
    const far = solveArm(S, new THREE.Vector3(1, 5, 0), 0.95, 0.9, new THREE.Vector3(1, 0, 0));
    expect(far.hand.distanceTo(S)).toBeLessThan(1.85 + 1e-6);
  });
});
