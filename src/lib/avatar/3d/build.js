import * as THREE from 'three';
import { ME } from '../traits.js';
import { toon, part, disposeTree } from './materials.js';
import { makeHeadSurface, headGeometry } from './head.js';
import { buildFace } from './parts/face.js';
import { buildHair } from './parts/hair.js';
import { buildHat } from './parts/hats.js';
import { buildGlasses } from './parts/glasses.js';
import { buildTop } from './parts/tops.js';
import { buildArms } from './parts/arms.js';

/**
 * Build the avatar for a set of traits.
 * Rig: root → torso → headPivot (rotates at the neck) → head → { face, hairPivot, hatPivot, glasses }
 */
export function buildAvatar(t, shape = ME.shape) {
  const surface = makeHeadSurface(shape);
  const root = new THREE.Group();

  const torsoY = -(shape.headHeight + shape.neckLength * 0.5);
  const torso = new THREE.Group();
  torso.position.y = torsoY;
  root.add(torso);
  torso.add(buildTop(t, shape));
  const arms = buildArms(t, shape);
  torso.add(arms.group);

  const neckLen = -torsoY - 0.45;
  const neck = part(new THREE.CylinderGeometry(shape.neckRadius, shape.neckRadius * 1.08, neckLen, 20, 1, true), toon(ME.skin));
  neck.position.y = neckLen / 2;
  torso.add(neck);

  const pivotY = -0.75; // world height of the neck joint
  const headPivot = new THREE.Group();
  headPivot.position.y = pivotY - torsoY;
  torso.add(headPivot);
  const head = new THREE.Group();
  head.position.y = -pivotY;
  headPivot.add(head);

  head.add(part(headGeometry(surface), toon(ME.skin)));
  const face = buildFace(t, surface, shape);
  head.add(face.group);

  const hat = buildHat(t, surface);
  const hairPivot = new THREE.Group();
  hairPivot.add(buildHair(t, surface, hat.line));
  head.add(hairPivot);
  const hatPivot = new THREE.Group();
  hatPivot.add(hat.group);
  head.add(hatPivot);
  head.add(buildGlasses(t, surface, shape));

  const rig = { root, torso, torsoY, headPivot, head, hairPivot, hatPivot, face, arms };

  // Hand anchors in torso space. Head-relative ones are recomputed each frame.
  const headY = -torsoY;
  const v = new THREE.Vector3();
  const fromHead = (x, y, z) => torso.worldToLocal(head.localToWorld(v.set(x, y, z))).clone();
  const targets = [new THREE.Vector3(), new THREE.Vector3()];
  function armTargets(arms_, now) {
    root.updateMatrixWorld(true);
    arms_.forEach((w, i) => {
      const s = i ? 1 : -1;
      const rest = arms.rest[i];
      const A = {
        ears: fromHead(s * 1.16, -0.05, 0.08),
        scratch: fromHead(s * 0.45, 1.3, 0.1),
        cheer: new THREE.Vector3(s * 0.95, headY + 1.55 + w.bounce * 0.25, 0.3),
        flinch: new THREE.Vector3(s * 0.42, -0.1, 1.2),
        groove: new THREE.Vector3(s * 1.05 + w.gx, -1.0 + w.gy, 0.9),
        hug: new THREE.Vector3(-s * 0.55, -0.95, 0.9),
        wave: new THREE.Vector3(s * (1.45 + w.wx * 0.3), headY + 0.25, 0.5),
      };
      let total = 0;
      for (const k in A) total += w[k];
      const norm = total > 1 ? 1 / total : 1;
      const out = targets[i].copy(rest);
      for (const k in A) out.addScaledVector(A[k].sub(rest), w[k] * norm);
    });
    return targets;
  }

  function apply(p) {
    root.scale.setScalar(p.pop);
    torso.position.y = torsoY + p.torsoY;
    torso.rotation.set(0, p.torsoYaw, p.torsoRoll);
    torso.scale.y = p.breath;
    headPivot.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'YXZ');
    head.position.y = -pivotY + p.headY;
    face.setEyes(p.eyeX, p.eyeY, p.eyeOpen);
    face.setBrows(p.browRaise, p.browTilt);
    face.setMouth(p.mouth);
    hairPivot.rotation.set(p.hairX, 0, p.hairZ);
    hatPivot.rotation.set(p.hairX * 0.7, 0, p.hairZ * 0.7);
    arms.pose(armTargets(p.arms));
  }

  return { root, rig, apply, dispose: () => disposeTree(root) };
}
