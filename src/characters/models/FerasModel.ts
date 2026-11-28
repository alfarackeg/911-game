import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { FERAS_SKIN, paintFerasDynamic, paintFerasStatic } from '../face/ferasFace';
import { rng } from '../face/FaceCanvas';
import { tmesh, toonMap } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';

// Feras, chibi style, from his photo + video: slim build, long face, long nose,
// ears that stick out, mustache + chin patch, short textured hair with a high fade.
// Outfit: his army uniform (fictional desert camo, no real insignia) and his
// trusty keypad phone.

const C = {
  skin: new THREE.Color(FERAS_SKIN).getHex(), skinShade: 0xb8866a, ear: 0xcf9478,
  under: 0xb9a57d, belt: 0xa08c62, metal: 0xb7b2a4, boot: 0xb0905f, bootDark: 0x8f7247, sole: 0x3a2c1e,
  tape: 0xd9cba6, button: 0x6e5a3c, phone: 0x2b2d31, screen: 0x9fc29b,
};
const HEAD_SCALE = new THREE.Vector3(0.94, 1.05, 0.95);

let camoMat: THREE.Material | null = null;
function camo() {
  if (camoMat) return camoMat;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!, r = rng(1973);
  g.fillStyle = '#c4ab7e'; g.fillRect(0, 0, 512, 512);
  const blob = (color: string, n: number, size: number) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const x = r() * 512, y = r() * 512, w = size * (0.6 + r()), h = size * (0.3 + r() * 0.5);
      g.beginPath();
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2, rr = 0.7 + r() * 0.5;
        const px = x + Math.cos(a) * w * rr, py = y + Math.sin(a) * h * rr;
        if (k) g.lineTo(px, py); else g.moveTo(px, py);
      }
      g.closePath(); g.fill();
    }
  };
  blob('#dccba0', 26, 34); blob('#987650', 32, 30); blob('#6f5236', 16, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return (camoMat = toonMap(tex));
}
const camoMesh = (geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, camo()); m.castShadow = true; return m; };
const capsuleGeo = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 14);

function nameTape(text: string) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9cba6'; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#5a4a30'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 58);
  g.fillStyle = '#2a2116'; g.font = '800 40px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.045), new THREE.MeshBasicMaterial({ map: t }));
}

export class FerasModel extends ChibiModel {
  protected spec(): ChibiSpec {
    return {
      paintStatic: paintFerasStatic, paintDynamic: paintFerasDynamic,
      skin: C.skin, skinShade: C.skinShade, ear: C.ear,
      headY: 1.6, headScale: HEAD_SCALE,
      jaw: { taper: 0.25, chin: 0.1, flat: 0.12 },
      nose: { r: 0.058, scale: [0.82, 1.55, 0.95], y: -0.07, z: 0.46 },
      ears: { r: 0.125, spread: 0.46, angle: 0.62, y: -0.02 },
    };
  }

  protected buildHair(h: THREE.Group) {
    // short, tight textured crop sitting close to the scalp
    h.add(curls({
      seed: 808, count: 520, colors: [0x261b14, 0x2e2118, 0x35271c, 0x4a372a, 0x5c4636],
      reachFront: 0.97, reachBack: 0.86, crown: 0.07, frontLift: 0.04, size: [0.034, 0.054], tips: 0.25,
    }, HEAD_SCALE));
  }

  protected override buildBody(_def: Look) {
    // Legs: camo trousers bloused over tan desert boots
    for (const [leg, x] of [[this.legL, 0.13], [this.legR, -0.13]] as const) {
      leg.position.set(x, 0.48, 0);
      const pant = camoMesh(new THREE.CylinderGeometry(0.115, 0.12, 0.3, 14)); pant.position.y = -0.15; leg.add(pant);
      const blouse = camoMesh(new THREE.TorusGeometry(0.1, 0.04, 8, 14)); blouse.rotation.x = Math.PI / 2; blouse.position.y = -0.3; leg.add(blouse);
      const shaft = tmesh(new THREE.CylinderGeometry(0.1, 0.105, 0.12, 14), C.boot); shaft.position.y = -0.36; leg.add(shaft);
      const foot = tmesh(new THREE.CapsuleGeometry(0.095, 0.13, 6, 12), C.boot); foot.rotation.x = Math.PI / 2; foot.scale.set(1.08, 1, 0.75); foot.position.set(0, -0.42, 0.06); leg.add(foot);
      const sole = tmesh(new THREE.BoxGeometry(0.21, 0.05, 0.34), C.sole); sole.position.set(0, -0.475, 0.06); leg.add(sole);
      const laces = tmesh(new THREE.BoxGeometry(0.06, 0.1, 0.02), C.bootDark); laces.position.set(0, -0.37, 0.1); leg.add(laces);
      this.body.add(leg);
    }
    const hips = camoMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 18)); hips.scale.z = 0.78; hips.position.y = 0.52; this.body.add(hips);

    // Shirt: slim, tucked in, camo
    const shirt = camoMesh(capsuleGeo(0.25, 0.22)); shirt.scale.set(1.18, 1, 0.86); shirt.position.y = 0.84; this.body.add(shirt);
    const belt = tmesh(new THREE.CylinderGeometry(0.29, 0.29, 0.055, 20), C.belt); belt.scale.z = 0.78; belt.position.y = 0.58; this.body.add(belt);
    const buckle = tmesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), C.metal); buckle.position.set(0, 0.58, 0.23); this.body.add(buckle);
    // undershirt at the open collar + collar points
    const under = tmesh(new THREE.CylinderGeometry(0.07, 0.1, 0.1, 3), C.under); under.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI); under.position.set(0, 1.07, 0.18); under.scale.set(1, 1, 0.3); this.body.add(under);
    for (const s of [1, -1]) {
      const point = camoMesh(new THREE.BoxGeometry(0.13, 0.1, 0.025)); point.position.set(s * 0.09, 1.08, 0.19); point.rotation.set(-0.45, s * 0.3, s * -0.6); this.body.add(point);
      // epaulettes
      const ep = camoMesh(new THREE.BoxGeometry(0.06, 0.02, 0.18)); ep.position.set(s * 0.22, 1.09, 0); ep.rotation.z = s * -0.35; this.body.add(ep);
      const epB = tmesh(new THREE.SphereGeometry(0.014, 6, 4), C.button); epB.position.set(s * 0.17, 1.11, 0.07); this.body.add(epB);
      // chest pockets with flaps + buttons
      const pocket = camoMesh(new THREE.BoxGeometry(0.13, 0.13, 0.03)); pocket.position.set(s * 0.13, 0.86, 0.225); pocket.rotation.y = s * 0.28; this.body.add(pocket);
      const flap = camoMesh(new THREE.BoxGeometry(0.14, 0.045, 0.035)); flap.position.set(s * 0.13, 0.94, 0.232); flap.rotation.y = s * 0.28; this.body.add(flap);
      const btn = tmesh(new THREE.SphereGeometry(0.012, 6, 4), C.button); btn.position.set(s * 0.13, 0.93, 0.252); this.body.add(btn);
    }
    const tape = nameTape('Feras'); tape.position.set(-0.13, 0.985, 0.232); tape.rotation.y = -0.28; this.body.add(tape);
    const placket = tmesh(new THREE.BoxGeometry(0.02, 0.4, 0.02), 0x8f7451); placket.position.set(0, 0.84, 0.215); this.body.add(placket);

    // Arms: long camo sleeves with buttoned cuffs
    for (const [arm, x] of [[this.armL, 0.33], [this.armR, -0.33]] as const) {
      arm.position.set(x, 1.0, 0);
      const sleeve = camoMesh(capsuleGeo(0.09, 0.24)); sleeve.position.y = -0.17; arm.add(sleeve);
      const cuff = camoMesh(new THREE.CylinderGeometry(0.078, 0.082, 0.05, 12)); cuff.position.y = -0.33; arm.add(cuff);
      const hand = tmesh(new THREE.SphereGeometry(0.088, 14, 10), C.skin); hand.position.y = -0.4; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(_def: Look) {
    // His keypad phone, always in hand. Not a smartphone. Never a smartphone.
    const phone = new THREE.Group(); phone.name = 'keypadPhone';
    phone.add(tmesh(new THREE.BoxGeometry(0.075, 0.14, 0.03), C.phone));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.035), new THREE.MeshBasicMaterial({ color: C.screen }));
    screen.position.set(0, 0.035, 0.016); phone.add(screen);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.01, 0.006), new THREE.MeshBasicMaterial({ color: 0xd7d7d7 }));
      key.position.set((col - 1) * 0.019, -0.008 - row * 0.016, 0.017); phone.add(key);
    }
    const antenna = tmesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), C.phone); antenna.position.set(0.026, 0.085, 0); phone.add(antenna);
    phone.position.set(-0.02, -0.43, 0.08); phone.rotation.set(-0.5, 0, 0);
    this.armR.add(phone);
  }
}
