import * as THREE from 'three';

// Soft cel shading for the "chibi" character style. One shared 4-step ramp.
let ramp: THREE.DataTexture | null = null;
function gradient() {
  if (ramp) return ramp;
  const steps = new Uint8Array([110, 110, 110, 255, 175, 175, 175, 255, 225, 225, 225, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(steps, 4, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}

const cache = new Map<number, THREE.MeshToonMaterial>();
export function toon(color: number) {
  let m = cache.get(color);
  if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: gradient() }); cache.set(color, m); }
  return m;
}
export function toonMap(map: THREE.Texture) {
  return new THREE.MeshToonMaterial({ map, gradientMap: gradient() });
}

/** Smooth toon mesh helper. */
export function tmesh(geo: THREE.BufferGeometry, color: number) {
  const m = new THREE.Mesh(geo, toon(color));
  m.castShadow = true;
  return m;
}
