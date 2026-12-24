import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { TOPS, ME, shade } from '../../traits.js';
import { smoothstep, lerp } from '../head.js';

/** Torso profile (radius, y) from the neck down, in torso-local units (y = 0 at the top). */
export function profile(shape) {
  const W = shape.shoulderWidth, n = shape.neckRadius;
  const curve = new THREE.SplineCurve([
    new THREE.Vector2(n * 0.9, 0.06),
    new THREE.Vector2(n * 1.6, -0.04),
    new THREE.Vector2(W * 0.72, -0.26),
    new THREE.Vector2(W * 0.95, -0.62),
    new THREE.Vector2(W * 0.92, -1.2),
    new THREE.Vector2(W * 0.88, -3.4),
  ]);
  return curve.getSpacedPoints(64);
}

/** Torso radius at height y. */
export function radiusAt(pts, y) {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].y <= y) {
      const a = pts[i - 1], b = pts[i];
      const t = (y - a.y) / (b.y - a.y || 1);
      return a.x + (b.x - a.x) * t;
    }
  }
  return pts[pts.length - 1].x;
}
const frontZ = (pts, y, depth) => radiusAt(pts, y) * depth;

/** Point on the torso at angle phi (0 = front, ±π/2 = sides) and height y, with its outward normal. */
function torsoFrame(pts, depth, phi, y) {
  const at = (p, yy) => {
    const r = radiusAt(pts, yy);
    return new THREE.Vector3(Math.sin(p) * r, yy, Math.cos(p) * r * depth);
  };
  const pos = at(phi, y);
  const dy = at(phi, y - 0.01).sub(at(phi, y + 0.01));
  const dp = at(phi + 0.01, y).sub(at(phi - 0.01, y));
  const n = new THREE.Vector3().crossVectors(dp, dy).normalize();
  if (n.dot(new THREE.Vector3(pos.x, 0, pos.z)) < 0) n.negate();
  return { pos, normal: n };
}

/**
 * A hood lying on the shoulders: a tube that follows the torso surface around the back of the neck,
 * thick at the back and tapering to a V at the chest. Half sunk into the torso so there's no seam,
 * with a darker lining on the side facing the neck.
 */
function hoodGeometry(pts, depth, H, outer, lining) {
  const SEG = 72, RING = 18, MAXT = (163 * Math.PI) / 180;
  const centers = [], frames = [];
  for (let i = 0; i <= SEG; i++) {
    const s = (i / SEG) * 2 - 1; // -1..1 across the back
    const u = Math.abs(s); // 0 at the back, 1 at the front ends
    const phi = Math.PI + s * MAXT;
    const y = -0.08 - 0.08 * smoothstep(0, 0.6, u) - H.drop * smoothstep(0.62, 1, u);
    const { pos, normal } = torsoFrame(pts, depth, phi, y);
    const taper = Math.min(1, (1 - u) * 14); // close the ends
    const h = lerp(H.back, H.front, u ** 1.3) * taper;
    const w = lerp(H.width, H.front * 1.6, u ** 1.5) * Math.max(0.15, taper);
    centers.push(pos.addScaledVector(normal, h * 0.4));
    frames.push({ normal, h, w });
  }
  const P = [], C = [], idx = [];
  const col = new THREE.Color(), cO = new THREE.Color(outer), cL = new THREE.Color(lining);
  for (let i = 0; i <= SEG; i++) {
    const c = centers[i];
    const T = centers[Math.min(SEG, i + 1)].clone().sub(centers[Math.max(0, i - 1)]).normalize();
    const N = frames[i].normal.clone().addScaledVector(T, -frames[i].normal.dot(T)).normalize();
    const B = new THREE.Vector3().crossVectors(T, N);
    // which way is "towards the neck" for the lining
    const toNeck = new THREE.Vector3(-c.x, 0, -c.z).normalize();
    for (let j = 0; j < RING; j++) {
      const a = (j / RING) * Math.PI * 2;
      const off = B.clone().multiplyScalar(Math.cos(a) * frames[i].w).addScaledVector(N, Math.sin(a) * frames[i].h);
      P.push(c.x + off.x, c.y + off.y, c.z + off.z);
      const inner = off.clone().normalize().dot(toNeck);
      col.copy(cO).lerp(cL, smoothstep(0.1, 0.5, inner) * smoothstep(-0.2, 0.3, Math.sin(a)));
      C.push(col.r, col.g, col.b);
    }
  }
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < RING; j++) {
      const a = i * RING + j, b = i * RING + ((j + 1) % RING), c = a + RING, d = b + RING;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geometry: g, ends: [centers[1], centers[SEG - 1]] };
}

/** Repeating fabric texture (for sleeves). */
export function fabric(t) {
  const T = TOPS[t.top];
  if (!T.pattern) return null;
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.fillStyle = t.c1;
  c.fillRect(0, 0, S, S);
  c.fillStyle = t.c2;
  if (T.pattern === 'check') {
    c.globalAlpha = 0.5;
    c.fillRect(20, 0, 22, S);
    c.fillRect(0, 20, S, 22);
  } else {
    c.fillRect(0, 0, S, S / 2);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(T.pattern === 'check' ? 3 : 1, T.pattern === 'check' ? 3 : 4);
  return tex;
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
  if (T.hood) {
    const { geometry, ends } = hoodGeometry(pts, depth, T.hood, shade(t.c1, -0.08), shade(t.c1, -0.45));
    g.add(part(geometry, toon('#ffffff', { vertexColors: true })));
    if (T.neckline === 'hood') {
      // drawstrings hang from the hood's two front ends
      for (const end of ends) {
        const len = 0.6;
        const top = end.clone();
        const bottom = new THREE.Vector3(end.x * 0.8, end.y - len, frontZ(pts, end.y - len, depth) + 0.04);
        const mid = top.clone().lerp(bottom, 0.5);
        mid.z = Math.max(mid.z, frontZ(pts, mid.y, depth) + 0.05);
        const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([top, mid, bottom]), 12, 0.02, 6);
        g.add(new THREE.Mesh(cord, toon(t.c2)));
        const tip = part(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 8), toon(shade(t.c2, -0.2)), { outline: 0.01 });
        tip.position.copy(bottom).add(new THREE.Vector3(0, -0.04, 0));
        g.add(tip);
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
