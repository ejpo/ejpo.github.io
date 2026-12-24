import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { DEG, shellGeometry, smoothstep, lerp, dirFrom } from '../head.js';
import { HATS, shade } from '../../traits.js';

const lineFn = ({ front, back }) => (az) => lerp(front, back, smoothstep(0, 180, Math.abs(az)));

/** Returns { group, line } where line(az) is the hat's lower edge (for flattening hair), or null. */
export function buildHat(t, surface) {
  const g = new THREE.Group();
  if (!t.hat) return { group: g, line: null };
  const H = HATS[t.hat];
  const mat = toon(t.hatColor);
  const dark = toon(shade(t.hatColor, -0.25));
  let line = H.line ? lineFn(H.line) : null;

  const shell = (lower, upper, th, m = mat) => {
    const geo = shellGeometry(surface, (az, el) => {
      const lo = lower(az);
      const cover = smoothstep(lo - 1, lo + 1, el) * (upper ? smoothstep(upper(az) + 1, upper(az) - 1, el) : 1);
      return cover > 0.02 ? lerp(-0.05, th, cover) : -1;
    }, [72, 48]);
    g.add(part(geo, m));
  };

  // the point on the front of the hat's lower edge, and the edge's tilt
  const edge = (az) => {
    const d = dirFrom(az, line(az));
    return surface(d).addScaledVector(d, H.thickness ?? 0.1);
  };

  switch (t.hat) {
    case 'beanie': {
      shell(line, null, H.thickness);
      const cuffTop = (az) => line(az) + H.cuff.height;
      shell(line, cuffTop, H.cuff.thickness, dark);
      if (t.pompom) {
        const p = part(new THREE.SphereGeometry(0.24, 20, 14), toon(shade(t.hatColor, 0.4)));
        p.position.set(0, surface(new THREE.Vector3(0, 1, 0)).y + H.thickness + 0.18, 0);
        g.add(p);
      }
      break;
    }
    case 'cap':
    case 'backcap': {
      shell(line, null, H.thickness);
      const { length, width, droop, back } = H.brim;
      const s = new THREE.Shape();
      s.absellipse(0, 0, width, 0.9 + length, 0, Math.PI, false);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 32 });
      geo.rotateX(Math.PI / 2);
      // curve the brim down at the sides
      const bp = geo.attributes.position;
      for (let i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - 0.35 * bp.getX(i) ** 2);
      geo.computeVertexNormals();
      const brim = part(geo, mat, { outline: 0.015 });
      const front = edge(0);
      const pivot = new THREE.Group();
      pivot.position.set(0, front.y, 0.1);
      pivot.add(brim);
      pivot.rotation.x = droop;
      if (back) {
        pivot.position.z = -0.1;
        pivot.position.y = edge(180).y;
        pivot.rotation.y = Math.PI;
      }
      g.add(pivot);
      if (H.strap) {
        const strap = part(new THREE.BoxGeometry(0.34, 0.12, 0.05), dark, { outline: 0.012 });
        const p = edge(0);
        strap.position.set(0, p.y + 0.06, p.z + 0.01);
        g.add(strap);
      }
      break;
    }
    case 'bucket': {
      shell(line, null, H.thickness);
      const f = edge(0), b = edge(180);
      const r = 1.0 + H.thickness;
      const geo = new THREE.CylinderGeometry(r, r + H.flare.width, H.flare.droop, 48, 1, true);
      const brim = part(geo, toon(t.hatColor, { side: THREE.DoubleSide }), { outline: false });
      brim.position.set(0, (f.y + b.y) / 2 - H.flare.droop / 2 + 0.04, (f.z + b.z) / 2);
      brim.rotation.x = -Math.atan2(f.y - b.y, f.z - b.z);
      brim.scale.z = 0.97;
      g.add(brim);
      break;
    }
    case 'headband': {
      const top = (az) => line(az) + H.band;
      shell(line, top, H.thickness);
      line = null; // doesn't flatten hair
      break;
    }
    case 'headphones': {
      const band = part(new THREE.TorusGeometry(1.24, H.band, 10, 48, Math.PI), mat);
      band.scale.y = 1.06;
      g.add(band);
      const cupGeo = new THREE.CylinderGeometry(H.cups, H.cups, 0.22, 28).rotateZ(Math.PI / 2);
      for (const side of [-1, 1]) {
        const cup = part(cupGeo, mat);
        cup.position.set(side * 1.1, -0.02, 0);
        g.add(cup);
        const ring = part(new THREE.TorusGeometry(H.cups * 0.75, 0.04, 8, 24).rotateY(Math.PI / 2), dark, { outline: false });
        ring.position.set(side * 1.22, -0.02, 0);
        g.add(ring);
      }
      const mic = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.12, -0.15, 0.15), new THREE.Vector3(-0.95, -0.7, 0.55), new THREE.Vector3(-0.45, -0.85, 0.95),
      ]);
      g.add(part(new THREE.TubeGeometry(mic, 20, 0.025, 6), dark, { outline: false }));
      const tip = part(new THREE.SphereGeometry(0.07, 12, 8), dark, { outline: 0.012 });
      tip.position.copy(mic.getPoint(1));
      g.add(tip);
      break;
    }
    case 'beret': {
      const b = part(new THREE.SphereGeometry(1, 32, 20), mat);
      b.scale.set(H.size, 0.3, H.size * 0.95);
      b.position.set(0.1, 0.98, -0.05);
      g.add(b);
      const stem = part(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 8), mat, { outline: 0.012 });
      stem.position.set(0.1, 1.3, -0.05);
      g.add(stem);
      line = lineFn({ front: 42, back: 30 });
      break;
    }
  }

  g.rotation.z = t.hatTilt;
  return { group: g, line };
}
