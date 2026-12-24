import * as THREE from 'three';

let gradient = null;
function gradientMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 170, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

/** Cel-shaded material. */
export function toon(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...opts });
}

/** Outline via the "inverted hull" trick: back faces pushed out along their normals. */
export function outlineMaterial(color, thickness) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.outlineWidth = { value: thickness };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float outlineWidth;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * outlineWidth;');
  };
  m.customProgramCacheKey = () => `outline${thickness}`;
  return m;
}

export const OUTLINE = { color: '#1a1410', width: 0.022 };

/**
 * A mesh with an optional outline twin. Returns a Group so both move together.
 * opts.outline: false | width
 */
export function part(geometry, material, opts = {}) {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, material);
  g.add(mesh);
  const w = opts.outline === undefined ? OUTLINE.width : opts.outline;
  if (w) g.add(new THREE.Mesh(geometry, outlineMaterial(OUTLINE.color, w)));
  g.userData.mesh = mesh;
  return g;
}

/** Dispose every geometry, material and texture under an object. */
export function disposeTree(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture && v !== gradient) v.dispose();
      m.dispose();
    }
  });
}
