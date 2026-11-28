import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { ABLENKENO_SKIN, paintAblenkenoDynamic, paintAblenkenoStatic } from '../face/ablenkenoFace';
import { tmesh } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';

// Ablenkeno, chibi style, from his photos: the TALLEST of the six, heavier-set,
// wavy textured top over a fade, stubbly beard, long nose, friendly smirk.
// Outfit: oversized black tee with a cream print, navy knee-length shorts with
// an orange tag, blue-grey sneakers, black backpack. Always holding a cola can
// (he drinks a LOT of Pepsi), with a spare in the backpack.

const C = {
  skin: new THREE.Color(ABLENKENO_SKIN).getHex(), skinShade: 0xb78769, ear: 0xcc9174,
  tee: 0x1c1b1d, shorts: 0x1e2a44, tag: 0xe67e22, sock: 0x9a9da3, shoe: 0x5d6b80, sole: 0xf0efea,
  bag: 0x151517, strap: 0x222226, buckle: 0x3a3a3e, can: 0x1f4fbf, canTop: 0xc9ccd2, white: 0xffffff, red: 0xd62f3a,
};
const HEAD_SCALE = new THREE.Vector3(0.95, 1.1, 0.96);

function printTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e8dcb5'; g.font = '900 64px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MONEY', 128, 50);
  // worn print: knock holes out of the letters
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) g.fillRect(Math.random() * 256, Math.random() * 96, 3, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Generic blue cola can (no real logo): white wave band + red stripe. */
function colaCan() {
  const can = new THREE.Group(); can.name = 'cola';
  can.add(tmesh(new THREE.CylinderGeometry(0.048, 0.048, 0.14, 16), C.can));
  can.scale.setScalar(1.3);
  const top = tmesh(new THREE.CylinderGeometry(0.042, 0.048, 0.015, 16), C.canTop); top.position.y = 0.077; can.add(top);
  const bottom = tmesh(new THREE.CylinderGeometry(0.048, 0.042, 0.012, 16), C.canTop); bottom.position.y = -0.076; can.add(bottom);
  const wave = tmesh(new THREE.TorusGeometry(0.049, 0.008, 4, 20), C.white); wave.rotation.set(Math.PI / 2 + 0.3, 0, 0); can.add(wave);
  const stripe = tmesh(new THREE.TorusGeometry(0.049, 0.006, 4, 20), C.red); stripe.rotation.set(Math.PI / 2 - 0.25, 0, 0); stripe.position.y = 0.02; can.add(stripe);
  return can;
}

export class AblenkenoModel extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paintAblenkenoStatic, paintDynamic: paintAblenkenoDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.98, headScale: HEAD_SCALE,
      jaw: { taper: 0.26, chin: 0.12, flat: 0.13 },
      nose: { r: 0.066, scale: [0.88, 1.35, 0.95], y: -0.075, z: 0.465 },
      ears: { r: 0.115, spread: 0.47, angle: 0.4, y: -0.02 },
    };
  }

  protected buildHair(h: THREE.Group) {
    // wavy, textured top pushed up at the front; short faded sides
    h.add(curls({
      seed: 515, count: 200, colors: [0x1f1712, 0x271d16, 0x30241b, 0x47362a, 0x5a4535],
      reachFront: 0.93, reachBack: 0.78, crown: 0.12, frontLift: 0.15, size: [0.085, 0.12], tips: 0.2,
    }, HEAD_SCALE));
  }

  protected override buildBody(_def: Look) {
    // Long legs (he's the tallest): navy knee-length shorts, bare calves, sneakers
    for (const [leg, x] of [[this.legL, 0.16], [this.legR, -0.16]] as const) {
      leg.position.set(x, 0.66, 0);
      const shorts = tmesh(new THREE.CylinderGeometry(0.15, 0.145, 0.38, 16), C.shorts); shorts.position.y = -0.19; leg.add(shorts);
      const calf = tmesh(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 12), C.skin); calf.position.y = -0.47; leg.add(calf);
      const sock = tmesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), C.sock); sock.position.y = -0.585; leg.add(sock);
      const shoe = tmesh(new THREE.CapsuleGeometry(0.095, 0.15, 6, 12), C.shoe); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.1, 1, 0.75); shoe.position.set(0, -0.615, 0.06); leg.add(shoe);
      const sole = tmesh(new THREE.BoxGeometry(0.21, 0.05, 0.36), C.sole); sole.position.set(0, -0.655, 0.06); leg.add(sole);
      const accent = tmesh(new THREE.SphereGeometry(0.018, 6, 4), C.tag); accent.position.set(Math.sign(x) * 0.1, -0.6, 0.02); leg.add(accent);
      if (x > 0) { const tag = tmesh(new THREE.BoxGeometry(0.035, 0.04, 0.01), C.tag); tag.rotation.z = Math.PI / 4; tag.position.set(0.1, -0.12, 0.12); tag.rotation.y = 0.6; leg.add(tag); }
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.34, 0.33, 0.16, 20), C.shorts); hips.scale.z = 0.8; hips.position.y = 0.68; this.body.add(hips);

    // Oversized black tee over a heavier frame (a bit of belly)
    const geo = new THREE.CapsuleGeometry(0.31, 0.3, 8, 20);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05 && p.getZ(i) > 0) p.setZ(i, p.getZ(i) * 1.14);
    geo.computeVertexNormals();
    const tee = tmesh(geo, C.tee); tee.scale.set(1.32, 1, 0.98); tee.position.y = 1.08; this.body.add(tee);
    const hem = tmesh(new THREE.CylinderGeometry(0.42, 0.43, 0.1, 22), C.tee); hem.scale.z = 0.8; hem.position.y = 0.76; this.body.add(hem);
    const collar = tmesh(new THREE.TorusGeometry(0.15, 0.028, 8, 20), 0x2a292c); collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.53, 0.02); this.body.add(collar);
    const neck = tmesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 14), C.skin); neck.position.y = 1.58; this.body.add(neck);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), new THREE.MeshBasicMaterial({ map: printTexture(), transparent: true }));
    logo.position.set(0, 1.27, 0.31); logo.rotation.x = -0.12; this.body.add(logo);

    // Arms: dropped shoulders, wide short sleeves
    for (const [arm, x] of [[this.armL, 0.44], [this.armR, -0.44]] as const) {
      arm.position.set(x, 1.4, 0);
      const sleeve = tmesh(new THREE.CylinderGeometry(0.13, 0.15, 0.28, 14), C.tee); sleeve.position.y = -0.12; arm.add(sleeve);
      const fore = tmesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 12), C.skin); fore.position.y = -0.34; arm.add(fore);
      const hand = tmesh(new THREE.SphereGeometry(0.1, 14, 10), C.skin); hand.position.y = -0.52; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(_def: Look) {
    // Black backpack with straps over both shoulders, spare can in the side pocket
    const bag = tmesh(new THREE.CapsuleGeometry(0.2, 0.2, 6, 14), C.bag); bag.scale.set(1.2, 1, 0.55); bag.position.set(0, 1.12, -0.38); this.body.add(bag);
    const pocket = tmesh(new THREE.BoxGeometry(0.06, 0.14, 0.12), C.strap); pocket.position.set(0.25, 0.98, -0.37); this.body.add(pocket);
    const spare = colaCan(); spare.position.set(0.26, 1.06, -0.37); this.body.add(spare);
    for (const s of [1, -1]) {
      const over = tmesh(new THREE.BoxGeometry(0.07, 0.03, 0.42), C.strap); over.position.set(s * 0.2, 1.47, -0.02); over.rotation.x = 0.1; this.body.add(over);
      const front = tmesh(new THREE.BoxGeometry(0.065, 0.42, 0.03), C.strap); front.position.set(s * 0.21, 1.27, 0.29); front.rotation.x = -0.18; this.body.add(front);
      const buckle = tmesh(new THREE.BoxGeometry(0.075, 0.04, 0.035), C.buckle); buckle.position.set(s * 0.21, 1.2, 0.31); this.body.add(buckle);
    }
    // The Pepsi. Always the Pepsi.
    const can = colaCan(); can.position.set(0, -0.55, 0.12); this.armR.add(can);
  }
}
