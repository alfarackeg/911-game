import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Look } from '../CharacterModel';
import { DIABLO_SKIN, paintDiabloDynamic, paintDiabloStatic } from '../face/diabloFace';
import { rng } from '../face/FaceCanvas';
import { tmesh } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';

// Diablo, chibi style, from his photos: big loose black curls falling on his
// forehead, thin metal aviator glasses with tinted lenses, thick full black beard,
// a resting smirk. Outfit: shiny black leather jacket with a black fur collar,
// white tee, wide black trousers, chunky black boots, and lecture notes he
// clearly hasn't read.

const C = {
  skin: new THREE.Color(DIABLO_SKIN).getHex(), skinShade: 0xc4927a, ear: 0xd79e84,
  leather: 0x17171a, shine: 0x3d3d46, fur: [0x0b0b0c, 0x151517, 0x202024], zip: 0xb89a5a,
  tee: 0xf4f3ef, pants: 0x141417, boot: 0x1b1b1d, sole: 0x2c2c2e, frame: 0xbdb6a6, paper: 0xf2efe6,
};
const HEAD_SCALE = new THREE.Vector3(0.98, 1.05, 0.96);

/** A thin bar between two points (glasses temples, bridge). */
function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, color: number) {
  const len = a.distanceTo(b);
  const m = tmesh(new THREE.CylinderGeometry(r, r, len, 6), color);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** Aviator-ish lens outline: flat-ish top, rounder bottom. */
function lensShape(w: number, h: number, inset = 0) {
  const s = new THREE.Shape(), x = w / 2 - inset, y = h / 2 - inset, rt = 0.025, rb = 0.05;
  s.moveTo(-x + rt, y);
  s.lineTo(x - rt, y); s.quadraticCurveTo(x, y, x, y - rt);
  s.lineTo(x, -y + rb); s.quadraticCurveTo(x, -y, x - rb, -y);
  s.lineTo(-x + rb, -y); s.quadraticCurveTo(-x, -y, -x, -y + rb);
  s.lineTo(-x, y - rt); s.quadraticCurveTo(-x, y, -x + rt, y);
  return s;
}

export class DiabloModel extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paintDiabloStatic, paintDynamic: paintDiabloDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.68, headScale: HEAD_SCALE,
      jaw: { taper: 0.2, chin: 0.07, flat: 0.12 },
      nose: { r: 0.064, scale: [0.95, 1.25, 0.9], y: -0.08, z: 0.46 },
      ears: { r: 0.11, spread: 0.48, angle: 0.3, y: -0.03 },
    };
  }

  protected buildHair(h: THREE.Group) {
    // big, loose, messy curls with volume on top and the sides, spilling onto the forehead
    h.add(curls({
      seed: 4242, count: 430, colors: [0x0f0d0c, 0x161210, 0x1d1815, 0x2e2420, 0x3b2f29],
      reachFront: 1.13, reachBack: 1.5, crown: 0.2, frontLift: 0.09, size: [0.066, 0.108], tips: 0.3,
    }, HEAD_SCALE));
  }

  protected override buildBody(_def: Look) {
    // Legs: wide black trousers over chunky black boots
    for (const [leg, x] of [[this.legL, 0.17], [this.legR, -0.17]] as const) {
      leg.position.set(x, 0.48, 0);
      const pant = tmesh(new THREE.CylinderGeometry(0.155, 0.17, 0.38, 16), C.pants); pant.position.y = -0.19; leg.add(pant);
      const boot = tmesh(new THREE.CapsuleGeometry(0.105, 0.15, 6, 12), C.boot); boot.rotation.x = Math.PI / 2; boot.scale.set(1.1, 1, 0.85); boot.position.set(0, -0.41, 0.06); leg.add(boot);
      const sole = tmesh(new THREE.BoxGeometry(0.24, 0.07, 0.38), C.sole); sole.position.set(0, -0.48, 0.06); leg.add(sole);
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.35, 0.34, 0.16, 20), C.pants); hips.scale.z = 0.78; hips.position.y = 0.52; this.body.add(hips);

    // Torso: white tee under a shiny black leather jacket, zipped open
    // Buff V-taper: big chest and shoulders narrowing to the waist
    const torsoGeo = new THREE.CapsuleGeometry(0.32, 0.28, 8, 20);
    const tp = torsoGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const k = THREE.MathUtils.clamp((tp.getY(i) + 0.3) / 0.6, 0, 1); // 0 waist .. 1 chest
      tp.setX(i, tp.getX(i) * (0.82 + 0.38 * k)); tp.setZ(i, tp.getZ(i) * (0.9 + 0.18 * k));
    }
    torsoGeo.computeVertexNormals();
    const tee = tmesh(torsoGeo.clone().scale(0.96, 0.98, 0.96), C.tee); tee.scale.set(1.3, 1, 0.92); tee.position.y = 0.9; this.body.add(tee);
    const jacket = tmesh(torsoGeo, C.leather); jacket.scale.set(1.32, 1, 0.95); jacket.position.y = 0.9; this.body.add(jacket);
    const open = tmesh(new THREE.CylinderGeometry(0.085, 0.05, 0.44, 14), C.tee); open.scale.z = 0.3; open.position.set(0, 0.93, 0.322); this.body.add(open);
    // traps + shoulder caps
    for (const s of [1, -1]) {
      const shoulder = tmesh(new THREE.SphereGeometry(0.17, 16, 12), C.leather); shoulder.scale.set(1.1, 0.85, 1); shoulder.position.set(s * 0.43, 1.1, 0); this.body.add(shoulder);
      const trap = tmesh(new THREE.SphereGeometry(0.15, 14, 10), C.leather); trap.scale.set(1.3, 0.6, 0.9); trap.position.set(s * 0.2, 1.2, -0.04); this.body.add(trap);
    }
    const neck = tmesh(new THREE.CylinderGeometry(0.16, 0.19, 0.2, 14), C.skin); neck.position.y = 1.24; this.body.add(neck);
    for (const s of [1, -1]) {
      const zip = tmesh(new THREE.BoxGeometry(0.012, 0.44, 0.02), C.zip); zip.position.set(s * 0.075, 0.94, 0.34); this.body.add(zip);
      // leather shine streaks
      const shine = tmesh(new THREE.CapsuleGeometry(0.025, 0.2, 4, 8), C.shine); shine.position.set(s * 0.3, 0.98, 0.25); shine.rotation.set(0, s * 0.8, s * 0.25); shine.scale.z = 0.3; this.body.add(shine);
      const pocket = tmesh(new THREE.BoxGeometry(0.17, 0.05, 0.035), 0x222226); pocket.position.set(s * 0.24, 0.74, 0.27); pocket.rotation.y = s * 0.55; this.body.add(pocket);
    }
    const hem = tmesh(new THREE.CylinderGeometry(0.37, 0.365, 0.08, 22), 0x101012); hem.scale.z = 0.78; hem.position.y = 0.6; this.body.add(hem);

    // Fuzzy black fur collar
    const rand = rng(77);
    const furBuckets: THREE.BufferGeometry[][] = C.fur.map(() => []);
    const blob = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + rand() * 0.1;
      if (Math.sin(a) > 0.86) continue; // leave the front open
      const g = blob.clone(); const sz = 0.06 + rand() * 0.03;
      g.scale(sz, sz, sz);
      g.translate(Math.cos(a) * 0.36, 1.2 + rand() * 0.05 + (Math.sin(a) < 0 ? 0.04 : 0), Math.sin(a) * 0.27);
      furBuckets[Math.floor(rand() * 3)].push(g);
    }
    furBuckets.forEach((list, i) => this.body.add(tmesh(mergeGeometries(list), C.fur[i])));

    // Arms: long leather sleeves with ribbed cuffs
    for (const [arm, x] of [[this.armL, 0.52], [this.armR, -0.52]] as const) {
      arm.position.set(x, 1.06, 0);
      const bicep = tmesh(new THREE.CapsuleGeometry(0.155, 0.1, 6, 14), C.leather); bicep.position.y = -0.12; arm.add(bicep);
      const fore = tmesh(new THREE.CapsuleGeometry(0.13, 0.1, 6, 14), C.leather); fore.position.y = -0.3; arm.add(fore);
      const shine = tmesh(new THREE.CapsuleGeometry(0.02, 0.14, 4, 6), C.shine); shine.position.set(0, -0.15, 0.145); arm.add(shine);
      const cuff = tmesh(new THREE.CylinderGeometry(0.1, 0.105, 0.07, 12), 0x101012); cuff.position.y = -0.42; arm.add(cuff);
      const hand = tmesh(new THREE.SphereGeometry(0.118, 14, 10), C.skin); hand.position.y = -0.51; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(_def: Look) {
    // Thin metal aviator glasses with tinted lenses
    const glasses = new THREE.Group(); glasses.name = 'glasses';
    const frameGeo = new THREE.ExtrudeGeometry((() => { const s = lensShape(0.2, 0.13); s.holes.push(lensShape(0.2, 0.13, 0.012)); return s; })(), { depth: 0.008, bevelEnabled: false });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xcfc4cc, transparent: true, opacity: 0.32, depthWrite: false });
    for (const s of [1, -1]) {
      const side = new THREE.Group();
      side.position.set(s * 0.165, -0.02, 0.528); side.rotation.y = s * 0.2;
      side.add(tmesh(frameGeo, C.frame));
      const lens = new THREE.Mesh(new THREE.ShapeGeometry(lensShape(0.2, 0.13, 0.006)), lensMat); lens.position.z = 0.004; side.add(lens);
      const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
      glint.position.set(s * 0.04, 0.01, 0.006); glint.rotation.z = 0.5; side.add(glint);
      glasses.add(side);
      glasses.add(bar(new THREE.Vector3(s * 0.26, 0.03, 0.5), new THREE.Vector3(s * 0.49, 0.03, 0.02), 0.007, C.frame));
    }
    // double bridge
    glasses.add(bar(new THREE.Vector3(-0.07, 0.04, 0.545), new THREE.Vector3(0.07, 0.04, 0.545), 0.006, C.frame));
    glasses.add(bar(new THREE.Vector3(-0.065, 0.0, 0.54), new THREE.Vector3(0, 0.012, 0.548), 0.006, C.frame));
    glasses.add(bar(new THREE.Vector3(0, 0.012, 0.548), new THREE.Vector3(0.065, 0.0, 0.54), 0.006, C.frame));
    this.head.add(glasses);

    // Lecture notes in hand (unread, obviously)
    const notes = new THREE.Group();
    const stack = tmesh(new THREE.BoxGeometry(0.2, 0.26, 0.03), C.paper); notes.add(stack);
    for (let i = 0; i < 6; i++) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.006), new THREE.MeshBasicMaterial({ color: 0x7a8aa0 }));
      line.position.set(0, 0.09 - i * 0.035, 0.016); notes.add(line);
    }
    notes.position.set(0.03, -0.54, 0.12); notes.rotation.set(-0.2, 0, 0.15);
    this.armL.add(notes);
  }
}
