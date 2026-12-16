import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { surfaceFrame, DEG } from '../head.js';
import { GLASSES } from '../../traits.js';

/** Lens outlines in unit space (x outward from the nose, y up). */
const OUTLINES = {
  round: () => circle(1, 1),
  square: () => roundRect(1.15, 0.82, 0.25),
  aviator: () => [[-1, 0.7], [1, 0.75], [1.05, 0.1], [0.7, -0.75], [0, -0.95], [-0.65, -0.6], [-1, 0]],
  wayfarer: () => [[-1.05, 0.72], [1.15, 0.78], [1.0, -0.45], [0.3, -0.75], [-0.75, -0.55]],
  '3d': () => roundRect(1.1, 0.75, 0.05),
  heart: () => Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [x / 15, y / 15 + 0.15];
  }),
  monocle: () => circle(1, 1),
};
function circle(rx, ry, n = 32) {
  return Array.from({ length: n }, (_, i) => [rx * Math.cos((i / n) * 2 * Math.PI), ry * Math.sin((i / n) * 2 * Math.PI)]);
}
function roundRect(w, h, r) {
  const pts = [];
  for (const [cx, cy, a0] of [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]]) {
    for (let i = 0; i <= 6; i++) {
      const a = (a0 + i * 15) * DEG;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return pts;
}

// 0 = empty, 1 = black, 2 = white (highlight)
const PIXEL = [
  '111111111111111111',
  '011111100011111100',
  '001211000001211000',
  '000110000000110000',
];

export function buildGlasses(t, surface, shape) {
  const g = new THREE.Group();
  if (!t.glasses) return g;
  const G = GLASSES[t.glasses];
  const frameMat = toon(G.frame);
  const scale = 0.2 * G.size * shape.eyeSize;
  const eye = [-1, 1].map((s) => surfaceFrame(surface, s * shape.eyeSpread, shape.eyeElevation, 0));
  const z = Math.max(eye[0].pos.z, eye[1].pos.z) + 0.1;
  const ey = eye[0].pos.y;

  if (t.glasses === 'visor') {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 8;
    const c = cv.getContext('2d');
    const grd = c.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, G.frame); grd.addColorStop(1, G.lens);
    c.fillStyle = grd; c.fillRect(0, 0, 256, 8);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.CylinderGeometry(1.1, 1.1, 0.28, 40, 1, true, -1.15, 2.3);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: G.lensOpacity, side: THREE.DoubleSide }));
    m.position.y = ey;
    m.scale.z = 1.0;
    g.add(m);
    return g;
  }

  if (t.glasses === 'pixel') {
    const cell = 0.062;
    const box = new THREE.BoxGeometry(cell, cell, 0.03);
    const mats = [null, new THREE.MeshBasicMaterial({ color: G.frame }), new THREE.MeshBasicMaterial({ color: '#ffffff' })];
    PIXEL.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '0') return;
      const m = new THREE.Mesh(box, mats[+ch]);
      m.position.set((c - (row.length - 1) / 2) * cell, ey + 0.09 - r * cell, z);
      g.add(m);
    }));
    return g;
  }

  const lensFor = (side, color) => {
    const pts = OUTLINES[t.glasses]().map(([x, y]) => new THREE.Vector2(x * side * scale, y * scale));
    const lg = new THREE.Group();
    const shapeGeo = new THREE.ShapeGeometry(new THREE.Shape(pts));
    lg.add(new THREE.Mesh(shapeGeo, new THREE.MeshBasicMaterial({ color, transparent: G.lensOpacity < 1, opacity: G.lensOpacity })));
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0.005)), true);
    const fr = t.glasses === 'wayfarer' ? 0.035 : 0.022;
    lg.add(part(new THREE.TubeGeometry(curve, 64, fr, 6, true), frameMat, { outline: false }));
    return lg;
  };

  const sides = t.glasses === 'monocle' ? [1] : [-1, 1];
  for (const side of sides) {
    const i = side < 0 ? 0 : 1;
    const color = Array.isArray(G.lens) ? G.lens[i] : G.lens;
    const lens = lensFor(side, color);
    lens.position.set(eye[i].pos.x, ey, z);
    lens.rotation.y = side * shape.eyeSpread * 0.7 * DEG;
    g.add(lens);
    if (t.glasses !== 'monocle') {
      const outer = new THREE.Vector3(eye[i].pos.x + side * scale * 1.05, ey + 0.03, z - 0.05);
      const arm = new THREE.CatmullRomCurve3([outer, new THREE.Vector3(side * 0.98, ey + 0.02, 0.2), new THREE.Vector3(side * 1.0, ey - 0.02, -0.2)]);
      g.add(part(new THREE.TubeGeometry(arm, 12, 0.02, 5), frameMat, { outline: false }));
    }
  }
  if (t.glasses === 'monocle') {
    const start = new THREE.Vector3(eye[1].pos.x + scale * 0.8, ey - scale * 0.6, z);
    const chain = new THREE.CatmullRomCurve3([start, new THREE.Vector3(0.8, -0.8, 0.6), new THREE.Vector3(0.55, -1.7, 0.75)]);
    g.add(part(new THREE.TubeGeometry(chain, 24, 0.012, 5), frameMat, { outline: false }));
  } else {
    const inner = (i) => new THREE.Vector3(eye[i].pos.x - Math.sign(eye[i].pos.x) * scale * 0.95, ey + 0.04, z);
    const bridge = new THREE.CatmullRomCurve3([inner(0), new THREE.Vector3(0, ey + 0.08, z + 0.02), inner(1)]);
    g.add(part(new THREE.TubeGeometry(bridge, 10, 0.022, 5), frameMat, { outline: false }));
  }
  return g;
}
