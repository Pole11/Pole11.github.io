import * as THREE from '../vendor/three.module.js';

// Performance helpers: bake many small meshes into a few big ones (fewer draw calls).

// One shared material for every plain-coloured Lambert mesh: colours go into vertex colours.
export const vcMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

// A plain Lambert material (no texture, not transparent, not flat-shaded) can become vertex colours
export function isPlain(m) {
  return m && m.isMeshLambertMaterial && !m.map && !m.transparent && !m.flatShading && !m.vertexColors && m.side === THREE.FrontSide && m.visible;
}

// geometry (any) + matrix -> non-indexed geometry with position/normal (+uv or +color)
export function bake(geometry, matrix, { color = null, uv = true } = {}) {
  const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone());
  g.applyMatrix4(matrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.attributes.position);
  out.setAttribute('normal', g.attributes.normal);
  if (color) {
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
    out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  } else if (uv) {
    out.setAttribute('uv', g.attributes.uv || new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  g.dispose();
  return out;
}

// Concatenate geometries that share the same attribute names
export function concat(list) {
  const out = new THREE.BufferGeometry();
  if (!list.length) return out;
  for (const name of Object.keys(list[0].attributes)) {
    const size = list[0].attributes[name].itemSize;
    const total = list.reduce((s, g) => s + g.attributes[name].array.length, 0);
    const arr = new Float32Array(total);
    let off = 0;
    for (const g of list) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}
