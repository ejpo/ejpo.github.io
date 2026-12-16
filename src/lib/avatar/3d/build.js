import * as THREE from 'three';
import { ME } from '../traits.js';
import { toon, part, disposeTree } from './materials.js';
import { makeHeadSurface, headGeometry } from './head.js';
import { buildFace } from './parts/face.js';
import { buildHair } from './parts/hair.js';
import { buildHat } from './parts/hats.js';
import { buildGlasses } from './parts/glasses.js';
import { buildTop } from './parts/tops.js';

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

  const rig = { root, torso, torsoY, headPivot, head, hairPivot, hatPivot, face };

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
  }

  return { root, rig, apply, dispose: () => disposeTree(root) };
}
