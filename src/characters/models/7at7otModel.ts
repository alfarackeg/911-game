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
// And, of course, the phone: always mid-call with his girlfriend.

const C = {
  skin: new THREE.Color(SKIN_7at7ot).getHex(), skinShade: 0xcc9a80, ear: 0xe0a68c,
  knit: 0x141416, jeans: 0x23262d, shoe: 0x1c1c1f, sole: 0xe9e7e1, button: 0x8a8a8a, gold: 0xc9a96a,
  phone: 0x1a1a1d, case: 0xb9a6ff,
};
const HEAD_SCALE = new THREE.Vector3(1.02, 1.0, 0.98);
const PHONE_POSE = new THREE.Euler(-0.3, 0, -2.45);

/** Call screen: her contact, a heart, and a call timer that never stops. */
interface CallScreen { canvas: HTMLCanvasElement; tex: THREE.Texture; seconds: number; shown: number }
function drawCallScreen(u: CallScreen) {
  const g = u.canvas.getContext('2d')!, s = Math.floor(u.seconds);
  u.shown = s;
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#3a1f5c'); bg.addColorStop(1, '#14233f');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#ff5c8a'; g.beginPath(); g.arc(128, 150, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = '700 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('❤', 128, 154);
  g.direction = 'rtl'; g.font = '800 40px Cairo, sans-serif'; g.fillText('حبيبتي', 128, 252);
  g.direction = 'ltr';
  const hh = String(Math.floor(s / 3600)).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  g.font = '700 38px sans-serif'; g.fillStyle = '#9ff0c0'; g.fillText(`${hh}:${mm}:${ss}`, 128, 310);
  g.fillStyle = '#e74c3c'; g.beginPath(); g.arc(128, 430, 36, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = '700 30px sans-serif'; g.fillText('✕', 128, 432);
  u.tex.needsUpdate = true;
}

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
      lift: 0.12, // a little taller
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
    // The phone: big, held up beside his head (not hidden against the ear), screen
    // angled toward the camera showing the never-ending call with her.
    const phone = new THREE.Group(); phone.name = 'phone';
    phone.add(tmesh(new THREE.BoxGeometry(0.14, 0.27, 0.028), C.phone));
    const caseBack = tmesh(new THREE.BoxGeometry(0.135, 0.265, 0.01), C.case); caseBack.position.z = -0.016; phone.add(caseBack);
    const bump = tmesh(new THREE.BoxGeometry(0.045, 0.06, 0.012), C.phone); bump.position.set(-0.035, 0.09, -0.024); phone.add(bump);
    const screenCanvas = document.createElement('canvas'); screenCanvas.width = 256; screenCanvas.height = 512;
    const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.25), new THREE.MeshBasicMaterial({ map: screenTex }));
    screen.position.z = 0.0145; phone.add(screen);
    phone.userData = { canvas: screenCanvas, tex: screenTex, seconds: 3 * 3600 + 47 * 60 + 12, shown: -1 };
    drawCallScreen(phone.userData as CallScreen);

    // place it in the raised hand, but orient it in body space: screen faces forward and out
    const armQ = new THREE.Quaternion().setFromEuler(PHONE_POSE);
    const pivot = this.armR.position.clone();
    const hand = new THREE.Vector3(0, -0.41, 0).applyQuaternion(armQ).add(pivot);
    const centre = hand.add(new THREE.Vector3(-0.02, 0.15, 0.05));
    phone.position.copy(centre.sub(pivot).applyQuaternion(armQ.clone().invert()));
    const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, -0.6, 0.12));
    phone.quaternion.copy(armQ.clone().invert().multiply(want));
    phone.scale.setScalar(1.4); // cartoonishly big: you can't miss it
    this.armR.add(phone);
  }

  /** The call timer keeps counting while you play. */
  override update(dt: number, speed: number, grounded: boolean, vy: number) {
    super.update(dt, speed, grounded, vy);
    const u = this.armR.getObjectByName('phone')?.userData as CallScreen | undefined;
    if (u) { u.seconds += dt; if (Math.floor(u.seconds) !== u.shown) drawCallScreen(u); }
  }

  /** Hand raised beside his head, phone held out where everyone can see it. */
  protected override phoneArmPose(arm: THREE.Group) { arm.rotation.copy(PHONE_POSE); }
}
