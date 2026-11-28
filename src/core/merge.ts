import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Draw-call reduction: meshes that never move relative to each other and share
// a plain colour material are baked into a single mesh. Textured, transparent,
// named or flagged (`userData.dynamic`) objects are left alone.

type Mat = THREE.MeshLambertMaterial | THREE.MeshToonMaterial;

function plain(m: THREE.Mesh): boolean {
  const mat = m.material as Mat;
  return !Array.isArray(m.material) && !!mat && !mat.map && !mat.transparent
    && (mat.type === 'MeshLambertMaterial' || mat.type === 'MeshToonMaterial');
}
const keyOf = (m: THREE.Mesh) => {
  const mat = m.material as THREE.MeshLambertMaterial;
  return `${mat.type}|${mat.color.getHexString()}|${mat.flatShading}|${m.castShadow}|${m.receiveShadow}`;
};

function bake(m: THREE.Mesh, matrix: THREE.Matrix4) {
  let g = m.geometry.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  if (g.index) g = g.toNonIndexed();
  g.applyMatrix4(matrix);
  return g;
}

function build(groups: Map<string, { meshes: THREE.Mesh[]; geos: THREE.BufferGeometry[] }>) {
  const out: THREE.Mesh[] = [];
  for (const { meshes, geos } of groups.values()) {
    const merged = new THREE.Mesh(mergeGeometries(geos), meshes[0].material);
    merged.castShadow = meshes[0].castShadow; merged.receiveShadow = meshes[0].receiveShadow;
    out.push(merged);
  }
  return out;
}

/** Merge a character model: inside every node, direct plain mesh children with the same colour. */
export function mergeModel(root: THREE.Object3D) {
  const visit = (node: THREE.Object3D) => {
    const groups = new Map<string, { meshes: THREE.Mesh[]; geos: THREE.BufferGeometry[] }>();
    for (const c of [...node.children]) {
      const m = c as THREE.Mesh;
      if (m.isMesh && !m.name && m.children.length === 0 && !m.userData.dynamic && plain(m)) {
        m.updateMatrix();
        const k = keyOf(m);
        if (!groups.has(k)) groups.set(k, { meshes: [], geos: [] });
        const gr = groups.get(k)!; gr.meshes.push(m); gr.geos.push(bake(m, m.matrix));
      } else if (!c.name && !c.userData.dynamic) visit(c);
    }
    for (const [k, gr] of groups) if (gr.meshes.length < 2) groups.delete(k);
    for (const gr of groups.values()) for (const m of gr.meshes) node.remove(m);
    for (const m of build(groups)) node.add(m);
  };
  visit(root);
}

/** Merge static world objects (already placed in the scene) into a few meshes per colour. */
export function mergeWorld(objs: THREE.Object3D[], scene: THREE.Scene): THREE.Mesh[] {
  const groups = new Map<string, { meshes: THREE.Mesh[]; geos: THREE.BufferGeometry[] }>();
  const dynamicUnder = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.dynamic) return true; return false; };
  for (const root of objs) {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !plain(m) || dynamicUnder(m)) return;
      const k = keyOf(m);
      if (!groups.has(k)) groups.set(k, { meshes: [], geos: [] });
      const gr = groups.get(k)!; gr.meshes.push(m); gr.geos.push(bake(m, m.matrixWorld));
    });
  }
  for (const gr of groups.values()) for (const m of gr.meshes) m.parent?.remove(m);
  const out = build(groups);
  for (const m of out) scene.add(m);
  return out;
}
