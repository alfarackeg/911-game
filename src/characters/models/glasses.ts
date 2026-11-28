import * as THREE from 'three';
import { tmesh } from '../toon';

// Shared 3D glasses for the chibi heads. Each wearer picks a lens shape,
// so Diablo's aviators and 7at7ot's hexagons never look alike.

export interface GlassesOpts {
  shape: 'aviator' | 'hex';
  w: number; h: number;      // lens size
  frame: number;             // frame colour
  tint: number; opacity: number;
  spread: number;            // lens centre distance from the middle
  y: number; z: number;      // lens centre height / depth in head space
  wrap: number;              // how much each lens turns to follow the face
  templeTo: THREE.Vector3;   // where the arms meet the ear (right side; mirrored)
  doubleBridge?: boolean;
}

/** A thin bar between two points. */
export function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, color: number) {
  const m = tmesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), color);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

function outline(o: GlassesOpts, inset: number) {
  const s = new THREE.Shape(), x = o.w / 2 - inset, y = o.h / 2 - inset;
  if (o.shape === 'hex') {
    // soft geometric hexagon, wider than tall, like modern metal frames
    const pts: [number, number][] = [[-x * 0.55, y], [x * 0.55, y], [x, y * 0.25], [x * 0.8, -y], [-x * 0.8, -y], [-x, y * 0.25]];
    s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
    return s;
  }
  // aviator-ish: flat top, rounder bottom
  const rt = 0.025, rb = 0.05;
  s.moveTo(-x + rt, y);
  s.lineTo(x - rt, y); s.quadraticCurveTo(x, y, x, y - rt);
  s.lineTo(x, -y + rb); s.quadraticCurveTo(x, -y, x - rb, -y);
  s.lineTo(-x + rb, -y); s.quadraticCurveTo(-x, -y, -x, -y + rb);
  s.lineTo(-x, y - rt); s.quadraticCurveTo(-x, y, -x + rt, y);
  return s;
}

export function buildGlasses(o: GlassesOpts) {
  const g = new THREE.Group(); g.name = 'glasses';
  const ring = outline(o, 0); ring.holes.push(outline(o, 0.012));
  const frameGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.008, bevelEnabled: false });
  const lensMat = new THREE.MeshBasicMaterial({ color: o.tint, transparent: true, opacity: o.opacity, depthWrite: false });
  for (const s of [1, -1]) {
    const side = new THREE.Group();
    side.position.set(s * o.spread, o.y, o.z); side.rotation.y = s * o.wrap;
    side.add(tmesh(frameGeo, o.frame));
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(outline(o, 0.006)), lensMat); lens.position.z = 0.004; side.add(lens);
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.012, o.h * 0.75), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    glint.position.set(s * o.w * 0.2, 0.01, 0.006); glint.rotation.z = 0.5; side.add(glint);
    g.add(side);
    const edge = new THREE.Vector3(s * (o.spread + o.w / 2 * Math.cos(o.wrap)), o.y + o.h * 0.3, o.z - o.w / 2 * Math.sin(o.wrap));
    g.add(bar(edge, new THREE.Vector3(s * o.templeTo.x, o.templeTo.y, o.templeTo.z), 0.007, o.frame));
  }
  const inner = o.spread - o.w / 2;
  g.add(bar(new THREE.Vector3(-inner, o.y + o.h * 0.35, o.z + 0.012), new THREE.Vector3(inner, o.y + o.h * 0.35, o.z + 0.012), 0.006, o.frame));
  if (o.doubleBridge) {
    g.add(bar(new THREE.Vector3(-inner, o.y + 0.02, o.z + 0.01), new THREE.Vector3(0, o.y + 0.032, o.z + 0.018), 0.006, o.frame));
    g.add(bar(new THREE.Vector3(0, o.y + 0.032, o.z + 0.018), new THREE.Vector3(inner, o.y + 0.02, o.z + 0.01), 0.006, o.frame));
  }
  return g;
}
