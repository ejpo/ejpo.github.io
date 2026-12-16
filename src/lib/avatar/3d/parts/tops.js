import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { TOPS, ME, shade } from '../../traits.js';

/** Torso profile (radius, y) from the neck down, in torso-local units (y = 0 at the top). */
function profile(shape) {
  const W = shape.shoulderWidth, n = shape.neckRadius;
  const curve = new THREE.SplineCurve([
    new THREE.Vector2(n * 0.9, 0.06),
    new THREE.Vector2(n * 1.6, -0.04),
    new THREE.Vector2(W * 0.72, -0.28),
    new THREE.Vector2(W * 0.97, -0.75),
    new THREE.Vector2(W, -1.4),
    new THREE.Vector2(W * 1.02, -3.4),
  ]);
  return curve.getSpacedPoints(48);
}

/** Front surface z of the torso at height y. */
function frontZ(pts, y, depth) {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].y <= y) {
      const a = pts[i - 1], b = pts[i];
      const t = (y - a.y) / (b.y - a.y || 1);
      return (a.x + (b.x - a.x) * t) * depth;
    }
  }
  return pts[pts.length - 1].x * depth;
}

/** Paint the shirt front: canvas covers x ∈ [-2, 2], y ∈ [0, -4] seen from the front. */
function paint(t, T, shape) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const X = (x) => ((x + 2) / 4) * S;
  const Y = (y) => (-y / 4) * S;
  const dark = shade(t.c1, -0.25);
  c.fillStyle = t.c1;
  c.fillRect(0, 0, S, S);

  if (T.pattern === 'check') {
    c.globalAlpha = 0.5;
    c.fillStyle = t.c2;
    for (let i = 0; i < S; i += 36) { c.fillRect(i + 12, 0, 12, S); c.fillRect(0, i + 12, S, 12); }
    c.globalAlpha = 0.25;
    c.fillStyle = ME.outline;
    for (let i = 0; i < S; i += 36) c.fillRect(0, i + 17, S, 2);
    c.globalAlpha = 1;
  } else if (T.pattern === 'stripes') {
    c.fillStyle = t.c2;
    for (let i = 0; i < S; i += 28) c.fillRect(0, i, S, 13);
  }

  c.lineJoin = c.lineCap = 'round';
  const n = shape.neckRadius;
  const poly = (pts, fill, stroke, w = 6) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
  };
  const line = (pts, stroke, w = 5) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
    c.strokeStyle = stroke; c.lineWidth = w; c.stroke();
  };

  switch (T.neckline) {
    case 'v':
      poly([[-n * 1.3, 0], [0, -0.75], [n * 1.3, 0]], ME.skin, dark, 10);
      break;
    case 'zip':
      poly([[-n * 1.2, 0], [0, -0.85], [n * 1.2, 0]], t.c2);
      line([[0, -0.85], [0, -4]], dark, 6);
      for (let y = -0.95; y > -4; y -= 0.08) line([[-0.03, y], [0.03, y]], dark, 2);
      break;
    case 'collar':
      line([[0, -0.2], [0, -4]], shade(t.c1, -0.35), 4);
      for (const y of [-0.75, -1.25, -1.75, -2.25]) {
        c.beginPath(); c.arc(X(0.07), Y(y), 7, 0, Math.PI * 2); c.fillStyle = ME.outline; c.fill();
      }
      break;
    case 'jacket':
      poly([[-n * 1.4, 0.05], [0, -2.4], [n * 1.4, 0.05]], t.c2);
      poly([[-n * 1.4, 0.05], [-0.62, -0.7], [-0.18, -1.2]], shade(t.c1, 0.2), ME.outline, 4);
      poly([[n * 1.4, 0.05], [0.62, -0.7], [0.18, -1.2]], shade(t.c1, 0.2), ME.outline, 4);
      line([[-0.18, -1.2], [-0.1, -4]], ME.outline, 4);
      line([[0.18, -1.2], [0.1, -4]], ME.outline, 4);
      break;
  }
  if (T.logo) {
    c.beginPath(); c.arc(X(0), Y(-1.25), 0.32 * (S / 4), 0, Math.PI * 2);
    c.fillStyle = t.c2; c.fill(); c.strokeStyle = ME.outline; c.lineWidth = 5; c.stroke();
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = -0.22 + (0.44 * i) / 40;
      const y = -1.25 + Math.sin((i / 40) * Math.PI * 2) * 0.1;
      i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y));
    }
    c.lineWidth = 7; c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

export function buildTop(t, shape) {
  const T = TOPS[t.top];
  const g = new THREE.Group();
  const pts = profile(shape);
  const depth = shape.torsoDepth;

  // lathe faces point outwards when the profile runs bottom → top
  const geo = new THREE.LatheGeometry([...pts].reverse(), 64, Math.PI);
  geo.scale(1, 1, depth);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 2) / 4, -pos.getY(i) / 4);
  g.add(part(geo, toon('#ffffff', { map: paint(t, T, shape) })));

  const dark = toon(shade(t.c1, -0.25));
  const base = toon(t.c1);
  const n = shape.neckRadius;

  if (T.neckline === 'crew') {
    const ring = part(new THREE.TorusGeometry(n * 1.08, 0.055, 10, 40).rotateX(Math.PI / 2), dark, { outline: 0.012 });
    ring.position.y = 0.02;
    ring.scale.z = 0.95;
    g.add(ring);
  }
  if (T.neckline === 'hood' || T.neckline === 'zip') {
    const hood = part(new THREE.TorusGeometry(0.58, 0.2, 12, 36).rotateX(Math.PI / 2 - 0.35), dark);
    hood.position.set(0, 0.05, -0.12);
    hood.scale.set(1.1, 1, 0.85);
    g.add(hood);
    if (T.neckline === 'hood') {
      for (const side of [-1, 1]) {
        const y0 = -0.1, len = 0.7;
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 6), toon(t.c2));
        cord.position.set(side * 0.16, y0 - len / 2, frontZ(pts, y0 - len / 2, depth) + 0.03);
        cord.rotation.x = -0.25;
        const tip = part(new THREE.SphereGeometry(0.045, 10, 8), toon(t.c2), { outline: 0.01 });
        tip.position.set(side * 0.16, y0 - len, frontZ(pts, y0 - len, depth) + 0.04);
        g.add(cord, tip);
      }
    }
  }
  if (T.neckline === 'collar') {
    for (const side of [-1, 1]) {
      const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(side * 0.36, 0.02), new THREE.Vector2(side * 0.08, -0.34)]);
      const flap = part(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), toon(shade(t.c1, 0.25)), { outline: 0.012 });
      flap.position.set(side * 0.04, 0.06, n + 0.02);
      flap.rotation.x = -0.5;
      g.add(flap);
    }
  }
  if (T.neckline === 'turtle') {
    const tube = part(new THREE.CylinderGeometry(n * 1.18, n * 1.3, 0.5, 28), base);
    tube.position.y = 0.2;
    g.add(tube);
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.44, 0.01), dark);
      const a = (i / 3) * 0.9;
      rib.position.set(Math.sin(a) * n * 1.26, 0.2, Math.cos(a) * n * 1.26);
      rib.rotation.y = a;
      g.add(rib);
    }
  }
  return g;
}
