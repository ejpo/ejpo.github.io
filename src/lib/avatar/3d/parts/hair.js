import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { DEG, shellGeometry, hairline, smoothstep, lerp, dirFrom } from '../head.js';
import { HAIR_STYLES } from '../../traits.js';

/**
 * Hair from HAIR_STYLES parameters. `hatLine(az)` (optional) is the elevation above which a hat
 * covers the head: hair there is flattened so it stays under the hat.
 */
export function buildHair(t, surface, hatLine = null) {
  const S = HAIR_STYLES[t.hair];
  const g = new THREE.Group();
  if (!S || !S.volume) return g;
  const mat = toon(t.hairColor);
  const vol = S.volume * t.hairVolume;

  const thickness = (az, el) => {
    let line = hairline(az, S.hairline);
    const a = Math.abs(az);
    if (S.fringe && a < 80) {
      const fw = Math.cos(az * DEG) ** 2;
      const x = Math.abs(((az * S.fringe.teeth) / 160 + 0.5) % 1 - 0.5) * 2;
      line -= S.fringe.depth * fw * (1 - x);
    }
    if (S.part) line += S.part.raise * Math.exp(-(((az - S.part.at) / S.part.width) ** 2));
    if (S.ears) line = lerp(line, Math.max(line, 14), Math.exp(-(((a - 88) / 16) ** 2)));
    const cover = smoothstep(line - 1.5, line + 1.5, el);
    if (cover <= 0.02) return -1;

    let th = vol;
    if (S.spikes) {
      const { count, rows, height } = S.spikes;
      const f = (0.5 + 0.5 * Math.cos(count * az * DEG)) ** 6 * (0.5 + 0.5 * Math.cos(rows * Math.PI * ((el - 30) / 60))) ** 4;
      th += height * f * smoothstep(12, 35, el);
    }
    if (S.quiff) th += S.quiff * Math.exp(-((az / 30) ** 2) - ((el - 46) / 17) ** 2);
    if (S.curls) th += S.curls * (0.5 + 0.5 * Math.sin(az * DEG * 13) * Math.sin(el * DEG * 13));
    if (hatLine && el > hatLine(az) - 4) th = Math.min(th, 0.03);
    return lerp(-0.05, th, cover);
  };
  g.add(part(shellGeometry(surface, thickness), mat));

  if (S.back) {
    const L = S.back;
    const pts = [
      new THREE.Vector2(1.0, 0.45),
      new THREE.Vector2(1.08, 0),
      new THREE.Vector2(1.08, -0.6),
      new THREE.Vector2(1.14, -0.6 - L * 0.6),
      new THREE.Vector2(1.18, -0.6 - L),
    ];
    const span = S.ears ? 150 : 200;
    const geo = new THREE.LatheGeometry(pts, 32, Math.PI - (span / 2) * DEG, span * DEG);
    geo.scale(1, 1, 0.95);
    g.add(part(geo, toon(t.hairColor, { side: THREE.DoubleSide }), { outline: false }));
  }

  if (S.bun) {
    const bun = part(new THREE.SphereGeometry(S.bun, 24, 16), mat);
    const d = dirFrom(180, 62);
    bun.position.copy(surface(d)).addScaledVector(d, vol + S.bun * 0.7);
    g.add(bun);
  }
  return g;
}
