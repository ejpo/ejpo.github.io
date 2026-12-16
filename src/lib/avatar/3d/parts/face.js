import * as THREE from 'three';
import { toon, part } from '../materials.js';
import { placeOnSurface, shellGeometry, smoothstep, lerp } from '../head.js';
import { FACIAL, ME, mix, shade } from '../../traits.js';

const sphere = new THREE.SphereGeometry(1, 20, 14);

/** Mouth: a flat shape rebuilt when its expression changes, bent to follow the face. */
function createMouth(shape) {
  const group = new THREE.Group();
  const mats = {
    line: new THREE.MeshBasicMaterial({ color: ME.outline }),
    inner: new THREE.MeshBasicMaterial({ color: '#6b2424' }),
    teeth: new THREE.MeshBasicMaterial({ color: '#fbf7f0' }),
  };
  const meshes = Object.fromEntries(Object.entries(mats).map(([k, m], i) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
    mesh.position.z = i * 0.002;
    group.add(mesh);
    return [k, mesh];
  }));
  let key = '';

  function outline(W, upper, lower, steps = 24) {
    const s = new THREE.Shape();
    for (let i = 0; i <= steps; i++) {
      const x = -W + (2 * W * i) / steps;
      i ? s.lineTo(x, upper(x / W)) : s.moveTo(x, upper(x / W));
    }
    for (let i = steps; i >= 0; i--) {
      const x = -W + (2 * W * i) / steps;
      s.lineTo(x, lower(x / W));
    }
    return s;
  }
  function setGeo(mesh, shp) {
    mesh.geometry.dispose();
    const g = new THREE.ShapeGeometry(shp);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, -0.55 * p.getX(i) ** 2); // follow face curvature
    mesh.geometry = g;
  }

  function update({ smile, open, width, skew, teeth }) {
    const k = [smile, open, width, skew, teeth].map((v) => v.toFixed(2)).join();
    if (k === key) return;
    key = k;
    const W = shape.mouthWidth * width;
    const s = (u) => Math.max(0, 1 - u * u) ** 0.7;
    const mid = (u) => -smile * 0.09 * (1 - u * u) + skew * 0.05 * u;
    const top = (u) => mid(u) + open * 0.05 * s(u);
    const bot = (u) => mid(u) - (0.004 + open * 0.17) * s(u);
    setGeo(meshes.line, outline(W * 1.06, (u) => top(u) + 0.018 * s(u) + 0.006, (u) => bot(u) - 0.018 * s(u) - 0.006));
    meshes.inner.visible = open > 0.06;
    if (meshes.inner.visible) setGeo(meshes.inner, outline(W * 0.97, top, bot));
    meshes.teeth.visible = teeth > 0.05 && open > 0.1;
    if (meshes.teeth.visible) {
      const th = Math.min(0.045, open * 0.08) * teeth;
      setGeo(meshes.teeth, outline(W * 0.9, top, (u) => top(u) - th * s(u)));
    }
  }
  return { group, update };
}

export function buildFace(t, surface, shape) {
  const g = new THREE.Group();
  const skin = toon(ME.skin);
  const skinDark = toon(shade(ME.skin, -0.12));
  const hairCol = t.hair === 'bald' && !t.facial ? ME.hair[1] : t.hairColor;

  // ears
  for (const side of [-1, 1]) {
    const ear = part(sphere, skin, { outline: 0.03 });
    ear.scale.set(0.09, 0.2, 0.13).multiplyScalar(shape.earSize);
    placeOnSurface(ear, surface, side * 86, -4, -0.03);
    g.add(ear);
    if (t.earring && side < 0) {
      const ring = part(new THREE.TorusGeometry(0.05, 0.014, 8, 16), toon('#ffd36b'), { outline: false });
      placeOnSurface(ring, surface, side * 88, -20, 0.06);
      g.add(ring);
    }
  }

  // nose
  const nose = part(sphere, skinDark, { outline: false });
  nose.scale.set(0.075, 0.07, 0.07).multiplyScalar(shape.noseSize);
  placeOnSurface(nose, surface, 0, shape.noseElevation, -0.02);
  g.add(nose);

  // freckles
  if (t.freckles) {
    const fm = new THREE.MeshBasicMaterial({ color: shade(ME.skin, -0.3) });
    for (const [az, el] of [[12, -14], [16, -11], [20, -16], [24, -12]]) {
      for (const side of [-1, 1]) {
        const f = new THREE.Mesh(sphere, fm);
        f.scale.setScalar(0.014);
        placeOnSurface(f, surface, side * (az + shape.eyeSpread - 18), el, 0);
        g.add(f);
      }
    }
  }

  // eyes (positioned every frame by setEyes)
  const eyeMat = new THREE.MeshBasicMaterial({ color: ME.eyes });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [-1, 1].map((side) => {
    const e = new THREE.Group();
    const ball = new THREE.Mesh(sphere, eyeMat);
    ball.scale.set(0.072, 0.098, 0.03).multiplyScalar(shape.eyeSize);
    const glint = new THREE.Mesh(sphere, glintMat);
    glint.scale.setScalar(0.024 * shape.eyeSize);
    glint.position.set(0.024, 0.036, 0.025).multiplyScalar(shape.eyeSize);
    e.add(ball, glint);
    e.userData.side = side;
    g.add(e);
    return e;
  });

  // brows
  const browGeo = new THREE.CapsuleGeometry(0.026, 0.15, 4, 8).rotateZ(Math.PI / 2);
  const browMat = toon(shade(hairCol, -0.3));
  const brows = [-1, 1].map((side) => {
    const b = new THREE.Mesh(browGeo, browMat);
    b.userData.side = side;
    g.add(b);
    return b;
  });

  // mouth
  const mouth = createMouth(shape);
  placeOnSurface(mouth.group, surface, 0, shape.mouthElevation, 0.004);
  g.add(mouth.group);

  // facial hair
  const fh = t.facial ? FACIAL[t.facial] : null;
  if (fh?.shell) {
    const { top, sides, thickness } = fh.shell;
    const mEl = shape.mouthElevation;
    const geo = shellGeometry(surface, (az, el) => {
      const hole = smoothstep(1.2, 0.8, Math.hypot(az / 17, (el - mEl + 1) / 8));
      const cover = smoothstep(top + 3, top - 3, el) * smoothstep(sides + 4, sides - 4, Math.abs(az)) * (1 - hole);
      const th = thickness * (1 + 0.6 * smoothstep(-35, -65, el));
      return cover > 0.02 ? lerp(-0.04, th, cover) : -1;
    }, [64, 48]);
    g.add(part(geo, toon(mix(ME.skin, t.hairColor, fh.mix ?? 1)), { outline: fh.shell.thickness > 0.05 ? 0.02 : false }));
  }
  if (fh?.mustache) {
    const mGeo = new THREE.CapsuleGeometry(0.04 * fh.mustache, 0.11 * fh.mustache, 4, 8).rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      const m = part(mGeo, toon(t.hairColor), { outline: 0.015 });
      placeOnSurface(m, surface, side * 6, shape.mouthElevation + 6, 0.02);
      m.rotateZ(side * 0.3);
      g.add(m);
    }
  }
  if (fh?.goatee) {
    const gt = part(sphere, toon(t.hairColor), { outline: 0.02 });
    gt.scale.set(0.07, 0.1, 0.06);
    placeOnSurface(gt, surface, 0, shape.mouthElevation - 15, 0.0);
    g.add(gt);
  }

  /** Per-frame face controls. */
  function setEyes(lookX, lookY, open) {
    for (const e of eyes) {
      placeOnSurface(e, surface, e.userData.side * shape.eyeSpread + lookX * 5, shape.eyeElevation - lookY * 4, 0.004);
      e.scale.set(1, Math.max(0.08, open), 1);
    }
  }
  function setBrows(raise, tilt) {
    for (const b of brows) {
      const side = b.userData.side;
      placeOnSurface(b, surface, side * (shape.eyeSpread + 1), shape.browElevation + raise * 6, 0.012);
      b.rotateZ(-side * tilt * 0.5);
    }
  }

  return { group: g, setEyes, setBrows, setMouth: mouth.update };
}
