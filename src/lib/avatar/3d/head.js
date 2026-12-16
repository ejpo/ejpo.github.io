import * as THREE from 'three';

export const DEG = Math.PI / 180;
export const smoothstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

/** Unit direction from azimuth/elevation in degrees (azimuth 0 = facing +z, positive towards +x). */
export function dirFrom(az, el) {
  const a = az * DEG, e = el * DEG;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
}

/** Azimuth/elevation (degrees) of a unit direction. */
export function angles(d) {
  return { az: Math.atan2(d.x, d.z) / DEG, el: Math.asin(Math.max(-1, Math.min(1, d.y))) / DEG };
}

/** Head surface as a function of direction: an ellipsoid with a narrowed jaw. */
export function makeHeadSurface(shape) {
  const { headWidth: w, headHeight: h, headDepth: d, jaw } = shape;
  return (dir, out = new THREE.Vector3()) => {
    let x = dir.x * w, y = dir.y * h, z = dir.z * d;
    if (dir.y < 0) {
      const k = (-dir.y) ** 1.6;
      x *= 1 - jaw * k;
      z *= 1 - jaw * 0.45 * k;
    }
    return out.set(x, y, z);
  };
}

/** Point + outward normal on the head surface at (az, el), lifted by `lift`. */
export function surfaceFrame(surface, az, el, lift = 0) {
  const d = dirFrom(az, el);
  const p = surface(d);
  // numerical normal
  const e = 0.5;
  const pa = surface(dirFrom(az + e, el)).sub(surface(dirFrom(az - e, el)));
  const pe = surface(dirFrom(az, el + e)).sub(surface(dirFrom(az, el - e)));
  const n = new THREE.Vector3().crossVectors(pa, pe).normalize();
  if (n.dot(d) < 0) n.negate();
  return { pos: p.addScaledVector(n, lift), normal: n };
}

/** Place obj on the surface facing outwards (its local +z along the normal, +y roughly up). */
export function placeOnSurface(obj, surface, az, el, lift = 0) {
  const { pos, normal } = surfaceFrame(surface, az, el, lift);
  obj.position.copy(pos);
  const up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), normal, up);
  // lookAt points -z at target; flip so +z faces out
  obj.quaternion.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI));
  return obj;
}

export function headGeometry(surface) {
  const g = new THREE.SphereGeometry(1, 64, 48);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    surface(v, v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A shell around the head. thickness(az, el) > 0 sits outside the skin; <= 0 is tucked inside (hidden).
 * Used for hair, hats and beards.
 */
export function shellGeometry(surface, thickness, segments = [96, 72]) {
  const g = new THREE.SphereGeometry(1, segments[0], segments[1]);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    const { az, el } = angles(d);
    const t = thickness(az, el);
    surface(d, v);
    if (t > 0) v.addScaledVector(d, t);
    else v.multiplyScalar(0.9 + Math.max(-0.05, t));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Interpolate a hairline elevation around the head from front / side / back values. */
export function hairline(az, { front, side = front, back }) {
  const a = Math.abs(az);
  return a <= 90 ? lerp(front, side, smoothstep(0, 90, a)) : lerp(side, back, smoothstep(90, 180, a));
}
