import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { SKIN_7at7ot, paint7at7otDynamic, paint7at7otStatic } from '../face/7at7otFace';
import { rng } from '../face/FaceCanvas';
import { tmesh, toonMap } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';
import { buildGlasses } from './glasses';

// 7at7ot, chibi style, from his photo: round soft face, big gold hexagonal
// glasses, short dark textured hair with a low taper, full pouty lips.
// Outfit: dark overshirt with a grey splotch pattern over a black knit tee.
// And, of course, the phone glued to his ear (he's always talking to her).

const C = {
  skin: new THREE.Color(SKIN_7at7ot).getHex(), skinShade: 0xcc9a80, ear: 0xe0a68c,
  knit: 0x141416, jeans: 0x23262d, shoe: 0x1c1c1f, sole: 0xe9e7e1, button: 0x8a8a8a, gold: 0xc9a96a,
  phone: 0x1a1a1d, screen: 0x6fb3ff,
};
const HEAD_SCALE = new THREE.Vector3(1.02, 1.0, 0.98);

let shirtMat: THREE.Material | null = null;
function overshirt() {
  if (shirtMat) return shirtMat;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!, r = rng(2077);
  g.fillStyle = '#1d1f24'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { // grey bleach splotches
    const x = r() * 512, y = r() * 512, rad = 18 + r() * 40;
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, `rgba(120,126,138,${0.35 + r() * 0.3})`); b.addColorStop(1, 'rgba(120,126,138,0)');
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(150,155,165,0.35)'; g.fillRect(r() * 512, r() * 512, 3, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5);
  return (shirtMat = toonMap(t));
}
const shirtMesh = (geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, overshirt()); m.castShadow = true; return m; };

export class Model7at7ot extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paint7at7otStatic, paintDynamic: paint7at7otDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.58, headScale: HEAD_SCALE,
      jaw: { taper: 0.12, chin: 0.03, flat: 0.1 },
      nose: { r: 0.068, scale: [1.05, 1.05, 0.8], y: -0.09, z: 0.47 },
      ears: { r: 0.115, spread: 0.5, angle: 0.4, y: -0.02 },
    };
  }

  protected buildHair(h: THREE.Group) {
    // short, dark, slightly messy textured top
    h.add(curls({
      seed: 3737, count: 1100, colors: [0x141110, 0x1a1512, 0x211a16, 0x2f2622, 0x3d322c],
      reachFront: 1.0, reachBack: 0.92, crown: 0.09, frontLift: 0.07, size: [0.032, 0.048], tips: 0.12,
    }, HEAD_SCALE));
  }

  protected override buildBody(_def: Look) {
    for (const [leg, x] of [[this.legL, 0.14], [this.legR, -0.14]] as const) {
      leg.position.set(x, 0.46, 0);
      const jeans = tmesh(new THREE.CylinderGeometry(0.125, 0.12, 0.36, 14), C.jeans); jeans.position.y = -0.18; leg.add(jeans);
      const shoe = tmesh(new THREE.CapsuleGeometry(0.095, 0.14, 6, 12), C.shoe); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.1, 1, 0.75); shoe.position.set(0, -0.41, 0.06); leg.add(shoe);
      const sole = tmesh(new THREE.BoxGeometry(0.21, 0.05, 0.35), C.sole); sole.position.set(0, -0.455, 0.06); leg.add(sole);
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 20), C.jeans); hips.scale.z = 0.8; hips.position.y = 0.5; this.body.add(hips);

    // soft, slightly round build: black knit tee under the patterned overshirt
    const knit = tmesh(new THREE.CapsuleGeometry(0.27, 0.2, 6, 14), C.knit); knit.scale.set(1.28, 1, 0.95); knit.position.y = 0.82; this.body.add(knit);
    const shirtGeo = new THREE.CapsuleGeometry(0.285, 0.2, 6, 16);
    const p = shirtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0 && p.getZ(i) > 0) p.setZ(i, p.getZ(i) * 1.08);
    shirtGeo.computeVertexNormals();
    const shirt = shirtMesh(shirtGeo); shirt.scale.set(1.32, 1, 0.98); shirt.position.y = 0.83; this.body.add(shirt);
    const open = tmesh(new THREE.CylinderGeometry(0.08, 0.05, 0.42, 14), C.knit); open.scale.z = 0.3; open.position.set(0, 0.86, 0.272); this.body.add(open);
    for (let i = 0; i < 4; i++) { const b = tmesh(new THREE.SphereGeometry(0.014, 6, 4), C.button); b.position.set(-0.075, 1.0 - i * 0.11, 0.285); this.body.add(b); }
    for (const s of [1, -1]) {
      const collar = shirtMesh(new THREE.BoxGeometry(0.15, 0.1, 0.025)); collar.position.set(s * 0.11, 1.09, 0.17); collar.rotation.set(-0.5, s * 0.35, s * -0.5); this.body.add(collar);
      const pocket = shirtMesh(new THREE.BoxGeometry(0.12, 0.12, 0.03)); pocket.position.set(s * 0.19, 0.9, 0.25); pocket.rotation.y = s * 0.4; this.body.add(pocket);
      const flap = shirtMesh(new THREE.BoxGeometry(0.13, 0.04, 0.035)); flap.position.set(s * 0.19, 0.97, 0.255); flap.rotation.y = s * 0.4; this.body.add(flap);
      const btn = tmesh(new THREE.SphereGeometry(0.012, 6, 4), C.button); btn.position.set(s * 0.19, 0.96, 0.275); this.body.add(btn);
    }
    const hem = shirtMesh(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 22)); hem.scale.z = 0.78; hem.position.y = 0.58; this.body.add(hem);

    for (const [arm, x] of [[this.armL, 0.38], [this.armR, -0.38]] as const) {
      arm.position.set(x, 1.02, 0);
      const sleeve = shirtMesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 12)); sleeve.position.y = -0.17; arm.add(sleeve);
      const cuff = shirtMesh(new THREE.CylinderGeometry(0.082, 0.086, 0.05, 12)); cuff.position.y = -0.33; arm.add(cuff);
      const hand = tmesh(new THREE.SphereGeometry(0.092, 14, 10), C.skin); hand.position.y = -0.41; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(_def: Look) {
    // big gold hexagonal metal glasses
    this.head.add(buildGlasses({
      shape: 'hex', w: 0.23, h: 0.17, frame: C.gold, tint: 0xf2c9d0, opacity: 0.28,
      spread: 0.17, y: -0.02, z: 0.54, wrap: 0.22, templeTo: new THREE.Vector3(0.5, 0.03, 0.02),
    }));
    // the phone, glued to his ear: a cartoonishly long call needs a cartoonishly big phone
    const phone = new THREE.Group(); phone.name = 'phone';
    phone.add(tmesh(new THREE.BoxGeometry(0.1, 0.2, 0.025), C.phone));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.18), new THREE.MeshBasicMaterial({ color: C.screen }));
    screen.position.z = -0.014; screen.rotation.y = Math.PI; phone.add(screen);
    phone.position.set(-0.03, -0.5, 0.02); phone.rotation.set(0, Math.PI / 2, 0);
    this.armR.add(phone);
  }

  /** Chibi arms are short: raise the hand up beside the big head so the phone meets his ear. */
  protected override phoneArmPose(arm: THREE.Group) { arm.rotation.set(-0.12, 0, -2.86); }
}
