import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { NASR_SKIN, paintNasrDynamic, paintNasrStatic } from '../face/nasrFace';
import { tmesh } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';

// Nasr, chibi style: big head with a sharp jaw and a hand-painted face (from his photo),
// tall pile of tight 3D curls, small rounded body in a white tee + work gear.

const C = {
  skin: new THREE.Color(NASR_SKIN).getHex(), skinShade: 0xb07a5c, ear: 0xc4866a,
  // outfit from his outfit photo: worn leather bomber, black tee, cream wide-leg sweats, white sneakers
  leather: 0x32261f, leatherHi: 0x4a382c, leatherDark: 0x221a15, stitch: 0x7a6650, metal: 0xb9b9b9,
  tee: 0x1c1c20, pants: 0xeee8dc, pantsShade: 0xd6cfc0, shoe: 0xf7f7f5, shoeShade: 0xe2e2df, sole: 0xe9e6de,
  belt: 0x5b3a1e, tape: 0xffc312, hat: 0xffc312,
};

const HEAD_SCALE = new THREE.Vector3(0.97, 1.07, 0.95);
const capsule = (r: number, len: number, color: number) => tmesh(new THREE.CapsuleGeometry(r, len, 6, 14), color);

export class NasrModel extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paintNasrStatic, paintDynamic: paintNasrDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.56, headScale: HEAD_SCALE,
      jaw: { taper: 0.34, chin: 0.12, flat: 0.14 },
      nose: { r: 0.06, scale: [0.9, 1.05, 0.8], y: -0.1, z: 0.455 },
      ears: { r: 0.11, spread: 0.48, angle: 0.35, y: -0.03 },
    };
  }

  protected buildHair(h: THREE.Group) {
    // tall pile of tight curls, lighter tips on the outside like the photo
    h.add(curls({
      seed: 1997, count: 340, colors: [0x221811, 0x2b1e15, 0x3a291d, 0x6e5039, 0x8c6a4e],
      reachFront: 0.98, reachBack: 1.12, crown: 0.22, frontLift: 0.08, size: [0.062, 0.102], tips: 0.45,
    }, HEAD_SCALE));
  }

  protected override buildBody(_def: Look) {
    // Legs: wide-leg cream sweatpants falling over white sneakers
    for (const [leg, x] of [[this.legL, 0.14], [this.legR, -0.14]] as const) {
      leg.position.set(x, 0.46, 0);
      const pant = tmesh(new THREE.CylinderGeometry(0.13, 0.158, 0.4, 16), C.pants); pant.position.y = -0.2; leg.add(pant);
      const crease = tmesh(new THREE.BoxGeometry(0.012, 0.36, 0.01), C.pantsShade); crease.position.set(0, -0.2, 0.145); crease.rotation.x = -0.06; leg.add(crease);
      const shoe = capsule(0.1, 0.15, C.shoe); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.12, 1, 0.78); shoe.position.set(0, -0.41, 0.07); leg.add(shoe);
      const sole = tmesh(new THREE.BoxGeometry(0.23, 0.045, 0.37), C.sole); sole.position.set(0, -0.455, 0.07); leg.add(sole);
      const lace = tmesh(new THREE.BoxGeometry(0.1, 0.02, 0.1), C.shoeShade); lace.position.set(0, -0.35, 0.15); lace.rotation.x = 0.5; leg.add(lace);
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.31, 0.3, 0.16, 20), C.pants); hips.scale.z = 0.75; hips.position.y = 0.5; this.body.add(hips);

    // Black tee underneath (shows through the open jacket)
    const tee = capsule(0.25, 0.2, C.tee); tee.scale.set(1.25, 1, 0.84); tee.position.y = 0.82; this.body.add(tee);

    // Oversized, slightly worn leather bomber, worn open
    const jacket = capsule(0.285, 0.2, C.leather); jacket.scale.set(1.38, 1, 0.94); jacket.position.y = 0.83;
    // open it: a slot down the front where the tee shows
    this.body.add(jacket);
    const gap = tmesh(new THREE.BoxGeometry(0.11, 0.5, 0.06), C.tee); gap.position.set(0, 0.85, 0.255); this.body.add(gap);
    for (const s of [1, -1]) {
      const zip = tmesh(new THREE.BoxGeometry(0.014, 0.48, 0.02), C.metal); zip.position.set(s * 0.06, 0.85, 0.275); this.body.add(zip);
      // big pointed collar
      const lapel = tmesh(new THREE.BoxGeometry(0.16, 0.2, 0.035), C.leather); lapel.position.set(s * 0.11, 1.1, 0.19); lapel.rotation.set(-0.5, s * 0.35, s * -0.5); this.body.add(lapel);
      // snap-flap pockets low on the front
      const pocket = tmesh(new THREE.BoxGeometry(0.17, 0.13, 0.03), C.leatherHi); pocket.position.set(s * 0.21, 0.67, 0.238); pocket.rotation.y = s * 0.55; this.body.add(pocket);
      const flap = tmesh(new THREE.BoxGeometry(0.18, 0.05, 0.035), C.leather); flap.position.set(s * 0.21, 0.73, 0.248); flap.rotation.y = s * 0.55; this.body.add(flap);
      const snap = tmesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 8), C.metal); snap.rotation.x = Math.PI / 2; snap.position.set(s * 0.215, 0.725, 0.27); snap.rotation.z = s * 0.55; this.body.add(snap);
      // shoulder yoke seam (stitching)
      const seam = tmesh(new THREE.BoxGeometry(0.22, 0.012, 0.012), C.stitch); seam.position.set(s * 0.2, 1.0, 0.235); seam.rotation.set(0, s * 0.5, s * -0.1); this.body.add(seam);
      // worn, lighter patches on the leather
      const wear = tmesh(new THREE.SphereGeometry(0.06, 8, 6), C.leatherHi); wear.scale.set(1.2, 0.8, 0.25); wear.position.set(s * 0.25, 0.92, 0.215); wear.rotation.y = s * 0.7; this.body.add(wear);
    }
    const collarBack = tmesh(new THREE.TorusGeometry(0.16, 0.04, 6, 16, Math.PI), C.leather); collarBack.rotation.set(Math.PI / 2 + 0.3, 0, Math.PI); collarBack.position.set(0, 1.12, -0.02); this.body.add(collarBack);
    // elastic hem band
    const hem = tmesh(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 22, 1, true), C.leatherDark); hem.scale.z = 0.74; hem.position.y = 0.6;
    (hem.material as THREE.Material).side = THREE.DoubleSide; this.body.add(hem);

    // Work gear stays: tool belt + tape measure + pouch over the sweatpants
    const belt = tmesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 22), C.belt); belt.scale.z = 0.77; belt.position.y = 0.5; this.body.add(belt);
    const buckle = tmesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), C.metal); buckle.position.set(0, 0.5, 0.25); this.body.add(buckle);
    const tape = tmesh(new THREE.BoxGeometry(0.13, 0.13, 0.07), C.tape); tape.position.set(-0.29, 0.43, 0.15); tape.rotation.y = -0.5; this.body.add(tape);
    const tapeHub = tmesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), 0x222222); tapeHub.rotation.z = Math.PI / 2; tapeHub.position.set(-0.36, 0.43, 0.19); this.body.add(tapeHub);
    const pouch = tmesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), C.belt); pouch.position.set(0.28, 0.42, 0.15); pouch.rotation.y = 0.5; this.body.add(pouch);
    const wrench = tmesh(new THREE.BoxGeometry(0.025, 0.16, 0.012), C.metal); wrench.position.set(0.3, 0.5, 0.2); wrench.rotation.set(0, 0.5, 0.12); this.body.add(wrench);

    // Arms: long puffy leather sleeves, gathered elastic cuffs, round mitten hands
    for (const [arm, x] of [[this.armL, 0.4], [this.armR, -0.4]] as const) {
      arm.position.set(x, 1.0, 0);
      const sleeve = capsule(0.115, 0.22, C.leather); sleeve.position.y = -0.17; sleeve.scale.set(1, 1, 1.05); arm.add(sleeve);
      const crinkle = tmesh(new THREE.TorusGeometry(0.105, 0.018, 5, 12), C.leatherHi); crinkle.rotation.x = Math.PI / 2; crinkle.position.y = -0.2; arm.add(crinkle);
      const cuff = tmesh(new THREE.CylinderGeometry(0.085, 0.09, 0.06, 12), C.leatherDark); cuff.position.y = -0.33; arm.add(cuff);
      const hand = tmesh(new THREE.SphereGeometry(0.095, 14, 10), C.skin); hand.position.y = -0.41; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(def: Look) {
    if (def.prop !== 'hardhat') return;
    const hat = new THREE.Group(); hat.name = 'hardhat';
    const dome = tmesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C.hat);
    dome.scale.y = 0.85;
    const ridge = tmesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), 0xf0b400); ridge.rotation.x = Math.PI / 2; ridge.position.y = 0.5;
    const brim = tmesh(new THREE.CylinderGeometry(0.68, 0.68, 0.04, 28), C.hat); brim.position.z = 0.08;
    hat.add(dome, ridge, brim);
    this.body.add(hat);
    this.wearHardHat(false);
  }

  /** On site he wears it (curls squash under it); otherwise it hangs from his belt. */
  wearHardHat(on: boolean) {
    const hat = this.body.getObjectByName('hardhat') ?? this.head.getObjectByName('hardhat');
    const curls = this.head.getObjectByName('hair');
    if (!hat || !curls) return;
    if (on) { this.head.add(hat); hat.position.set(0, 0.32, 0); hat.rotation.set(-0.08, 0, 0); hat.scale.setScalar(1); curls.scale.set(1, 0.72, 1); }
    else { this.body.add(hat); hat.position.set(0.4, 0.4, -0.05); hat.rotation.set(0, 0, -Math.PI / 2 + 0.3); hat.scale.setScalar(0.38); curls.scale.set(1, 1, 1); }
  }
}
