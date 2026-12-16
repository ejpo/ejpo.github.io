import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { TOPS, ME } from '../../traits.js';
import { profile, radiusAt, fabric } from './tops.js';

const UP = new THREE.Vector3(0, -1, 0); // bones point down their local -y

/**
 * Two-bone IK: elbow position for a shoulder S reaching for P, bending towards `pole`.
 * Returns the (reach-clamped) hand position too.
 */
export function solveArm(S, P, L1, L2, pole) {
  const d = P.clone().sub(S);
  let dist = d.length();
  const dn = dist > 1e-6 ? d.divideScalar(dist) : new THREE.Vector3(0, -1, 0);
  dist = Math.min(L1 + L2 - 1e-3, Math.max(Math.abs(L1 - L2) + 0.05, dist));
  const hand = S.clone().addScaledVector(dn, dist);
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
  const a = Math.acos(cosA);
  const perp = pole.clone().addScaledVector(dn, -pole.dot(dn));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, -1).addScaledVector(dn, -dn.z);
  perp.normalize();
  const elbow = S.clone().addScaledVector(dn, Math.cos(a) * L1).addScaledVector(perp, Math.sin(a) * L1);
  return { elbow, hand };
}

export function buildArms(t, shape) {
  const T = TOPS[t.top];
  const { upperArm: L1, forearm: L2, armRadius: R, handSize } = shape;
  const pts = profile(shape);
  const g = new THREE.Group();
  const tex = fabric(t);
  const sleeve = tex ? toon('#ffffff', { map: tex }) : toon(t.c1);
  const skin = toon(ME.skin);
  const long = T.sleeves !== 'short';

  const shoulderY = -0.5;
  const shoulderX = radiusAt(pts, shoulderY) - R * 0.55;
  const upperGeo = new THREE.CapsuleGeometry(R, L1, 6, 14).translate(0, -L1 / 2, 0);
  const lowerGeo = new THREE.CapsuleGeometry(R * 0.85, L2 * 0.9, 6, 14).translate(0, -L2 * 0.45, 0);
  const shortSleeveGeo = new THREE.CylinderGeometry(R * 1.22, R * 1.3, L1 * 0.55, 16).translate(0, -L1 * 0.22, 0);
  const sphere = new THREE.SphereGeometry(1, 18, 12);
  const thumbGeo = new THREE.CapsuleGeometry(0.045, 0.08, 4, 8);

  const arms = [-1, 1].map((side) => {
    const S = new THREE.Vector3(side * shoulderX, shoulderY, 0);
    const shoulder = part(new THREE.SphereGeometry(R * 1.3, 18, 12), sleeve);
    shoulder.position.copy(S);
    const upper = new THREE.Group();
    upper.position.copy(S);
    upper.add(part(upperGeo, long ? sleeve : skin));
    if (!long) upper.add(part(shortSleeveGeo, sleeve));
    const lower = new THREE.Group();
    lower.add(part(lowerGeo, long ? sleeve : skin));
    const hand = new THREE.Group();
    const palm = part(sphere, skin);
    palm.scale.set(0.15, 0.18, 0.11).multiplyScalar(handSize);
    palm.position.y = -0.1 * handSize;
    const thumb = part(thumbGeo, skin, { outline: 0.012 });
    thumb.position.set(-side * 0.1, -0.06, 0.05).multiplyScalar(handSize);
    thumb.rotation.z = side * 0.6;
    hand.add(palm, thumb);
    g.add(shoulder, upper, lower, hand);
    return { side, S, upper, lower, hand };
  });

  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const pole = new THREE.Vector3();
  /** targets: [left, right] hand positions in torso space. */
  function pose(targets) {
    for (const a of arms) {
      const target = targets[a.side < 0 ? 0 : 1];
      // elbows bend outwards and back; more outwards when the hand is up high
      pole.set(a.side * 0.9, -0.35 + Math.max(0, target.y) * 0.2, -0.55).normalize();
      const { elbow, hand } = solveArm(a.S, target, L1, L2, pole);
      a.upper.quaternion.copy(q.setFromUnitVectors(UP, dir.copy(elbow).sub(a.S).normalize()));
      a.lower.position.copy(elbow);
      a.lower.quaternion.copy(q.setFromUnitVectors(UP, dir.copy(hand).sub(elbow).normalize()));
      a.hand.position.copy(hand);
      a.hand.quaternion.copy(a.lower.quaternion);
    }
  }

  const W = shape.shoulderWidth;
  const rest = [-1, 1].map((s) => new THREE.Vector3(s * (W * 0.95 + 0.28), shoulderY - (L1 + L2) * 0.92, 0.2));
  return { group: g, pose, rest, reach: L1 + L2 };
}
