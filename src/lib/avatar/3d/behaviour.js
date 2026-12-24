// Turns the cursor + signal features into a pose. Pure logic (no three.js), so it can be tested.
import { Spring } from './motion.js';
import { MOUTHS } from '../traits.js';

const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const tri = (x) => 1 - 4 * Math.abs(((x % 1) + 1) % 1 - 0.5); // -1..1
const saw = (x) => 2 * (((x % 1) + 1) % 1) - 1;

/**
 * input: { now, dt, look: {x, y} (cursor relative to the avatar, 1 = circle radius), pointerIdle, pointerSeen,
 *          rms, low, wave, fm, noise, lfo, toneAmp, toneFreq, harmony, pingAge, reduced }
 */
export function createBehaviour(traits, rand = Math.random) {
  const P = traits.personality;
  const base = MOUTHS[traits.mouth];
  const snap = P.snappiness;
  const S = {
    eyeX: new Spring(0, 500, 0.9), eyeY: new Spring(0, 500, 0.9),
    yaw: new Spring(0, 60 * snap, 0.85), pitch: new Spring(0, 60 * snap, 0.85), roll: new Spring(0, 40 * snap, 0.7),
    headY: new Spring(0, 120, 0.6), torsoYaw: new Spring(0, 12, 1), torsoRoll: new Spring(0, 15, 0.9), torsoY: new Spring(0, 60, 0.7),
    hairX: new Spring(0, 90, 0.22), hairZ: new Spring(0, 90, 0.22),
    smile: new Spring(base.smile, 60, 1), open: new Spring(base.open, 160, 0.8), width: new Spring(base.width, 60, 1),
    teeth: new Spring(base.teeth, 60, 1), brow: new Spring(0, 90, 0.8), browTilt: new Spring(0, 90, 0.8),
    happy: new Spring(0, 8, 1), wince: new Spring(0, 40, 1), pop: new Spring(0.75, 140, 0.45),
  };
  const GESTURES = ['ears', 'scratch', 'cheer', 'flinch', 'groove', 'hug', 'wave'];
  const armSprings = [0, 1].map(() => Object.fromEntries(GESTURES.map((k) => [k, new Spring(0, k === 'flinch' ? 260 : 70, 0.85)])));
  let waveUntil = -1, waveNext = true, scratch = { until: -1, side: 1 };
  let wasIdle = true;
  let wander = { x: 0, y: 0, until: 0 };
  let nextBlink = 1.5;
  let blinkEnd = 0;
  let lastPing = Infinity;
  let prev = { yaw: 0, pitch: 0, roll: 0 };
  const jitter = { yaw: 0, pitch: 0, roll: 0 };

  function update(I) {
    const { now, dt } = I;
    const gain = I.reduced ? 0.3 : 1;
    const E = P.energy * gain;
    const level = clamp(I.rms * 1.8, 0, 1);

    // --- where to look ---
    let tx, ty;
    const following = I.pointerSeen && I.pointerIdle < 4;
    if (following) {
      tx = clamp(I.look.x / 1.6) * P.curiosity;
      ty = clamp(I.look.y / 1.6) * P.curiosity;
    } else {
      if (now > wander.until) {
        if (rand() < 0.15 * P.fidget) scratch = { until: now + 1.6, side: rand() < 0.5 ? -1 : 1 };
        const glancePanel = rand() < 0.2;
        wander = glancePanel
          ? { x: -0.9, y: 0.8, until: now + 1.2 }
          : { x: (rand() * 2 - 1) * 0.7, y: (rand() * 2 - 1) * 0.35, until: now + (1.2 + rand() * 2.5) / P.fidget };
      }
      tx = wander.x;
      ty = wander.y;
    }

    // --- signal reactions ---
    const robot = I.wave === 'SQR';
    let yawT = tx * 0.45, pitchT = ty * 0.32, rollT = 0, headYT = 0, torsoYT = 0;
    const g = level * E;
    switch (I.wave) {
      case 'SIN': rollT += Math.sin(now * Math.PI) * 0.09 * g; headYT += Math.sin(now * 2 * Math.PI) * 0.02 * g; break;
      case 'SQR': yawT = Math.round(yawT / 0.18) * 0.18; pitchT = Math.round(pitchT / 0.12) * 0.12 + (Math.sin(now * 4 * Math.PI) > 0 ? 0.05 : -0.02) * g; break;
      case 'SAW': rollT += saw(now * 0.8) * 0.14 * g; break;
      case 'TRI': headYT += Math.abs(tri(now * 1.6)) * 0.1 * g; torsoYT += Math.abs(tri(now * 1.6)) * 0.03 * g; break;
    }
    rollT += I.fm * 0.2 * I.lfo * (0.4 + g);

    // cursor tone: pitch → brows and mouth; loud → wince
    const toneOn = smooth(0.08, 0.25, I.toneAmp);
    const pitchN = clamp(Math.log2(Math.max(20, I.toneFreq) / 600) / 2.4) * toneOn;
    const wince = S.wince.step(smooth(0.82, 0.95, I.toneAmp) * gain, dt);
    const happy = S.happy.step(I.harmony > 0.4 ? 1 : 0, dt);

    // click ping: flinch
    if (I.pingAge < lastPing) {
      S.pitch.kick(-3 * E);
      S.headY.kick(0.6 * E);
      S.hairX.kick(-4 * E);
      S.hairZ.kick((rand() - 0.5) * 6 * E);
      blinkEnd = now + 0.14;
    }
    lastPing = I.pingAge;
    const flinch = Math.exp(-I.pingAge * 6);

    // wincing overrides looking at the cursor: turn away and duck
    yawT *= 1 - wince * 0.7;
    pitchT = pitchT * (1 - wince) + wince * 0.22;
    pitchT += -pitchN * 0.15 * (1 - wince) + happy * Math.sin(now * 4 * Math.PI) * 0.07 * E;
    yawT += wince * Math.sin(now * 28) * 0.04;
    torsoYT += wince * 0.1;

    // noise: shiver
    const shiver = I.reduced ? 0 : I.noise * 0.05 * P.energy;
    for (const k of Object.keys(jitter)) jitter[k] = jitter[k] * 0.6 + (rand() * 2 - 1) * shiver * 0.4;

    // --- springs ---
    if (robot) { S.yaw.k = S.pitch.k = 400 * snap; } else { S.yaw.k = S.pitch.k = 60 * snap; }
    const yaw = S.yaw.step(yawT, dt) + jitter.yaw;
    const pitch = S.pitch.step(pitchT, dt) + jitter.pitch;
    const roll = S.roll.step(rollT, dt) + jitter.roll;
    // hair lags behind head motion
    const dYaw = (yaw - prev.yaw) / Math.max(dt, 1e-3), dPitch = (pitch - prev.pitch) / Math.max(dt, 1e-3), dRoll = (roll - prev.roll) / Math.max(dt, 1e-3);
    prev = { yaw, pitch, roll };
    S.hairX.kick(-dPitch * 0.08 * dt * 60);
    S.hairZ.kick((-dRoll + dYaw * 0.3) * 0.08 * dt * 60);

    // blinking
    if (now > nextBlink) {
      blinkEnd = now + 0.12;
      nextBlink = now + (1.8 + rand() * 3.5) / P.fidget;
    }
    const blink = now < blinkEnd ? 1 : 0;
    const squint = Math.max(I.noise * 0.6 * gain, happy * 0.35);
    const eyeOpen = blink ? 0.1 : Math.max(0.12, (1 - squint * 0.6) * (1 - wince * 0.85) + flinch * 0.2);

    // mouth: base expression + reactions
    const sing = level > 0.2 && wince < 0.1 ? clamp(level - 0.2, 0, 0.6) * (0.5 + 0.5 * Math.sin(now * 9)) * E * 0.5 : 0;
    const ooh = Math.max(0, pitchN - 0.25) * (1 - wince) * (1 - happy);
    const frown = Math.max(0, -pitchN - 0.25);
    const smile = S.smile.step(clamp(base.smile + happy * 0.8 - frown * 1.2 - wince * 1.0 - ooh * 0.6), dt);
    const open = S.open.step(clamp(base.open * (1 - happy * 0.6) + sing + ooh * 0.7 + flinch * 0.4 + wince * 0.15 + happy * 0.2, 0, 1), dt);
    const width = S.width.step(clamp(base.width - ooh * 0.6 + wince * 0.3 + happy * (1.15 - base.width), 0.4, 1.4), dt);
    const teeth = S.teeth.step(Math.max(base.teeth, wince, happy), dt);

    // --- arms ---
    // wave hello when it appears, or when the cursor comes back after a while
    if (waveNext || (following && wasIdle)) { waveUntil = now + 2.2; waveNext = false; }
    wasIdle = !following && I.pointerIdle > 6;
    const grooveW = clamp(smooth(0.12, 0.45, I.rms) * P.energy * 0.9, 0, 1) * gain;
    const hugW = smooth(0.55, 0.95, I.noise);
    const arms = [-1, 1].map((side, i) => {
      let gx = 0, gy = 0;
      switch (I.wave) {
        case 'SIN': gx = Math.sin(now * Math.PI) * 0.3; gy = Math.cos(now * 2 * Math.PI) * 0.1; break;
        case 'SQR': gy = (Math.sin(now * 2 * Math.PI) > 0 ? 1 : -1) * side * 0.35; break;
        case 'SAW': gy = saw(now * 0.8 + i * 0.5) * 0.35; break;
        case 'TRI': gy = Math.abs(tri(now * 1.6)) * 0.5; gx = -side * Math.abs(tri(now * 1.6)) * 0.15; break;
      }
      const target = {
        ears: wince,
        cheer: happy,
        flinch: Math.exp(-I.pingAge * 5) * gain,
        hug: hugW * (1 - wince),
        wave: side > 0 && now < waveUntil ? 1 : 0,
        scratch: side === scratch.side && now < scratch.until && !following ? 1 : 0,
        groove: grooveW * (1 - wince) * (1 - happy),
      };
      const out = { gx: gx * gain, gy: gy * gain, wx: Math.sin(now * 12), bounce: Math.abs(Math.sin(now * 8)) };
      for (const k of GESTURES) out[k] = Math.max(0, armSprings[i][k].step(target[k], dt));
      return out;
    });

    return {
      arms,
      pop: S.pop.step(1, dt),
      eyeX: S.eyeX.step(clamp(tx * 1.3), dt),
      eyeY: S.eyeY.step(clamp(ty * 1.3), dt),
      eyeOpen,
      headYaw: yaw,
      headPitch: pitch,
      headRoll: roll,
      headY: S.headY.step(headYT - wince * 0.06, dt),
      torsoYaw: S.torsoYaw.step(tx * 0.15, dt),
      torsoRoll: S.torsoRoll.step(-tx * 0.03 + rollT * 0.3, dt),
      torsoY: S.torsoY.step(torsoYT, dt),
      breath: 1 + 0.012 * Math.sin(now * Math.PI * 0.5),
      browRaise: S.brow.step(clamp(pitchN * 0.8 + flinch * 0.8 + happy * 0.3 - wince * 0.6, -1, 1.2), dt),
      browTilt: S.browTilt.step(wince * 0.8 - frown * 0.5 + (traits.mouth === 'smirk' ? 0.25 : 0), dt),
      mouth: { smile, open, width, skew: base.skew, teeth },
      hairX: clamp(S.hairX.step(0, dt), -0.12, 0.12),
      hairZ: clamp(S.hairZ.step(0, dt), -0.12, 0.12),
      glitch: I.reduced ? 0 : smooth(0.45, 0.9, I.noise),
      happy,
      wince,
    };
  }

  /** Restart the pop-in animation (e.g. after a reroll). */
  function pop() {
    S.pop.value = 0.75;
    S.pop.vel = 0;
    waveNext = true;
  }
  return { update, pop };
}
