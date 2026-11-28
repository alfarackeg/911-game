import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { BAD_SKIN, paintBadDynamic, paintBadStatic } from '../face/badFace';
import { tmesh } from '../toon';
import { ChibiModel, type ChibiSpec } from './ChibiModel';

// bad, chibi style, face from his video frames, outfit from his gym photo:
// buzz cut with a high fade, worried brows, lean athletic build, and the
// shortest of the six.
// Fitted charcoal tee tight on the biceps, very wide-leg black trousers,
// white sneakers, a black earbud, and his iPhone in a pale-pink case
// (he's the Mac + iPhone video editor).

const C = {
  skin: new THREE.Color(BAD_SKIN).getHex(), skinShade: 0xb08066, ear: 0xc78a6c,
  tee: 0x3a3c41, teeSeam: 0x2c2e32, pants: 0x151518, shoe: 0xf2f1ec, sole: 0xdedbd2,
  bud: 0x111113, case: 0xf0cfc4, camera: 0x2b2b2e,
};
const HEAD_SCALE = new THREE.Vector3(0.97, 1.05, 0.96);

export class BadModel extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paintBadStatic, paintDynamic: paintBadDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.48, headScale: HEAD_SCALE,
      jaw: { taper: 0.22, chin: 0.08, flat: 0.12 },
      nose: { r: 0.07, scale: [1.12, 1.0, 0.82], y: -0.09, z: 0.465 },
      ears: { r: 0.115, spread: 0.48, angle: 0.42, y: -0.02 },
      lift: -0.08, // the shortest of the six
    };
  }

  protected buildHair(_h: THREE.Group) {
    // Buzz cut: no 3D hair at all. The stubble is painted on the scalp (see badFace).
  }

  protected override buildBody(_def: Look) {
    // very wide-leg black trousers falling over white sneakers
    for (const [leg, x] of [[this.legL, 0.15], [this.legR, -0.15]] as const) {
      leg.position.set(x, 0.4, 0);
      const pant = tmesh(new THREE.CylinderGeometry(0.15, 0.2, 0.36, 16), C.pants); pant.position.y = -0.18; leg.add(pant);
      const shoe = tmesh(new THREE.CapsuleGeometry(0.095, 0.15, 6, 12), C.shoe); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.1, 1, 0.72); shoe.position.set(0, -0.35, 0.1); leg.add(shoe);
      const sole = tmesh(new THREE.BoxGeometry(0.2, 0.04, 0.34), C.sole); sole.position.set(0, -0.38, 0.1); leg.add(sole);
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.31, 0.3, 0.16, 20), C.pants); hips.scale.z = 0.78; hips.position.y = 0.46; this.body.add(hips);

    // fitted tee over a lean athletic V: broad chest, narrow waist
    const geo = new THREE.CapsuleGeometry(0.29, 0.26, 8, 20);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const k = THREE.MathUtils.clamp((p.getY(i) + 0.28) / 0.56, 0, 1);
      p.setX(i, p.getX(i) * (0.84 + 0.3 * k));
      if (p.getZ(i) > 0 && k > 0.55) p.setZ(i, p.getZ(i) * 1.08); // chest
    }
    geo.computeVertexNormals();
    const tee = tmesh(geo, C.tee); tee.scale.set(1.28, 1, 0.9); tee.position.y = 0.8; this.body.add(tee);
    const collar = tmesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20), C.teeSeam); collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.17, 0.02); this.body.add(collar);
    const neck = tmesh(new THREE.CylinderGeometry(0.13, 0.15, 0.16, 14), C.skin); neck.position.y = 1.2; this.body.add(neck);
    for (const s of [1, -1]) {
      const sh = tmesh(new THREE.SphereGeometry(0.13, 14, 10), C.tee); sh.scale.set(1.1, 0.8, 1); sh.position.set(s * 0.37, 1.04, 0); this.body.add(sh);
    }

    // arms: tight short sleeves, visible biceps and forearms
    for (const [arm, x] of [[this.armL, 0.45], [this.armR, -0.45]] as const) {
      arm.position.set(x, 1.02, 0);
      const sleeve = tmesh(new THREE.CylinderGeometry(0.125, 0.12, 0.14, 14), C.tee); sleeve.position.y = -0.06; arm.add(sleeve);
      const bicep = tmesh(new THREE.CapsuleGeometry(0.105, 0.06, 6, 12), C.skin); bicep.position.y = -0.17; arm.add(bicep);
      const fore = tmesh(new THREE.CapsuleGeometry(0.09, 0.12, 6, 12), C.skin); fore.position.y = -0.31; arm.add(fore);
      const hand = tmesh(new THREE.SphereGeometry(0.098, 14, 10), C.skin); hand.position.y = -0.46; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(_def: Look) {
    // black wireless earbud in his left ear
    const bud = tmesh(new THREE.SphereGeometry(0.035, 10, 8), C.bud); bud.position.set(0.5, -0.04, 0.05); this.head.add(bud);
    const stem = tmesh(new THREE.CapsuleGeometry(0.012, 0.04, 4, 6), C.bud); stem.position.set(0.5, -0.09, 0.06); this.head.add(stem);
    // iPhone in a pale-pink case, in his right hand
    const phone = new THREE.Group(); phone.name = 'phone';
    phone.add(tmesh(new THREE.BoxGeometry(0.1, 0.2, 0.022), C.case));
    const cam = tmesh(new THREE.BoxGeometry(0.04, 0.04, 0.01), C.camera); cam.position.set(-0.022, 0.065, -0.014); phone.add(cam);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.185), new THREE.MeshBasicMaterial({ color: 0x223044 }));
    screen.position.z = 0.0115; phone.add(screen);
    phone.position.set(0.02, -0.5, 0.09); phone.rotation.set(-0.4, 0, 0);
    this.armR.add(phone);
  }
}
