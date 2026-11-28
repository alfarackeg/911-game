import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CharacterModel, type Expression, type Look } from '../CharacterModel';
import { FaceTexture, rng } from '../face/FaceCanvas';
import { NASR_SKIN, paintNasrDynamic, paintNasrStatic } from '../face/nasrFace';
import { tmesh, toonMap } from '../toon';

// Nasr, chibi style: big head with a sharp jaw and a hand-painted face (from his photo),
// tall pile of tight 3D curls, small rounded body in a white tee + work gear.

const C = {
  skin: new THREE.Color(NASR_SKIN).getHex(), skinShade: 0xb07a5c, ear: 0xc4866a,
  curl: [0x221811, 0x2b1e15, 0x3a291d, 0x6e5039, 0x8c6a4e],
  tee: 0xf6f3ec, teeShade: 0xd9d3c7, print: 0xa3302b,
  pants: 0x3a3f46, boot: 0x7a4e28, sole: 0x2a1d14, belt: 0x5b3a1e, tape: 0xffc312, hat: 0xffc312,
};

const HEAD_R = 0.5;
const HEAD_SCALE = new THREE.Vector3(0.97, 1.07, 0.95);
/** Narrow the lower half of the head into a defined jaw and a slightly longer chin. */
function sharpJaw(g: THREE.SphereGeometry) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = Math.max(0, -y / HEAD_R);
    if (!t) continue;
    p.setX(i, p.getX(i) * (1 - 0.34 * Math.pow(t, 1.5)));
    p.setZ(i, p.getZ(i) * (1 - 0.14 * t * t));
    p.setY(i, y * (1 + 0.12 * t));
  }
  g.computeVertexNormals();
  return g;
}

const capsule = (r: number, len: number, color: number) => tmesh(new THREE.CapsuleGeometry(r, len, 6, 14), color);

export class NasrModel extends CharacterModel {
  protected override buildBody(_def: Look) {
    // Legs: short, rounded, work pants + chunky boots
    for (const [leg, x] of [[this.legL, 0.14], [this.legR, -0.14]] as const) {
      leg.position.set(x, 0.46, 0);
      const pant = capsule(0.115, 0.16, C.pants); pant.position.y = -0.14; leg.add(pant);
      const boot = capsule(0.105, 0.14, C.boot); boot.rotation.x = Math.PI / 2; boot.scale.set(1.1, 1, 0.85); boot.position.set(0, -0.36, 0.05); leg.add(boot);
      const sole = tmesh(new THREE.BoxGeometry(0.22, 0.05, 0.36), C.sole); sole.position.set(0, -0.43, 0.05); leg.add(sole);
      this.body.add(leg);
    }
    // Torso: soft rounded tee
    const torso = capsule(0.27, 0.2, C.tee); torso.scale.set(1.28, 1, 0.86); torso.position.y = 0.8; this.body.add(torso);
    const hem = tmesh(new THREE.CylinderGeometry(0.335, 0.35, 0.1, 20), C.tee); hem.scale.z = 0.86 * 0.82; hem.position.y = 0.57; this.body.add(hem);
    const collar = tmesh(new THREE.TorusGeometry(0.15, 0.028, 8, 20), C.teeShade); collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.12, 0.02); this.body.add(collar);
    const print = tmesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), C.print); print.rotation.z = 1.2; print.position.set(-0.1, 0.66, 0.24); print.scale.z = 0.3; this.body.add(print);

    // Tool belt with a tape measure
    const belt = tmesh(new THREE.CylinderGeometry(0.352, 0.352, 0.07, 22), C.belt); belt.scale.z = 0.72; belt.position.y = 0.5; this.body.add(belt);
    const buckle = tmesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), 0xc9c9c9); buckle.position.set(0, 0.5, 0.26); this.body.add(buckle);
    const tape = tmesh(new THREE.BoxGeometry(0.13, 0.13, 0.07), C.tape); tape.position.set(-0.3, 0.42, 0.16); tape.rotation.y = -0.5; this.body.add(tape);
    const tapeHub = tmesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), 0x222222); tapeHub.rotation.z = Math.PI / 2; tapeHub.position.set(-0.37, 0.42, 0.2); this.body.add(tapeHub);
    const pouch = tmesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), C.belt); pouch.position.set(0.29, 0.41, 0.15); pouch.rotation.y = 0.5; this.body.add(pouch);

    // Arms: tee sleeve, sturdy forearm, round mitten hand
    for (const [arm, x] of [[this.armL, 0.38], [this.armR, -0.38]] as const) {
      arm.position.set(x, 1.02, 0);
      const sleeve = capsule(0.105, 0.06, C.tee); sleeve.position.y = -0.06; arm.add(sleeve);
      const fore = capsule(0.078, 0.16, C.skin); fore.position.y = -0.23; arm.add(fore);
      const hand = tmesh(new THREE.SphereGeometry(0.095, 14, 10), C.skin); hand.position.y = -0.38; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override buildHead(_def: Look) {
    const h = this.head;
    h.position.y = 1.56;
    this.body.add(h);

    // Painted face on a smooth sphere
    const face = new FaceTexture(paintNasrStatic, paintNasrDynamic);
    h.userData.face = face;
    const skull = new THREE.Mesh(sharpJaw(new THREE.SphereGeometry(HEAD_R, 48, 32)), toonMap(face.texture));
    skull.scale.copy(HEAD_SCALE); skull.castShadow = true; h.add(skull);

    // Nose: small rounded bump
    const nose = tmesh(new THREE.SphereGeometry(0.06, 14, 10), C.skin);
    nose.scale.set(0.9, 1.05, 0.8); nose.position.set(0, -0.1, 0.455); h.add(nose);
    // Ears
    for (const s of [1, -1]) {
      const ear = tmesh(new THREE.SphereGeometry(0.11, 14, 10), C.ear);
      ear.scale.set(0.42, 1, 0.72); ear.position.set(s * 0.48, -0.03, -0.02); ear.rotation.y = s * 0.35; h.add(ear);
      const inner = tmesh(new THREE.SphereGeometry(0.06, 10, 8), C.skinShade);
      inner.scale.set(0.3, 1, 0.6); inner.position.set(s * 0.505, -0.03, 0.005); inner.rotation.y = s * 0.35; h.add(inner);
    }

    // Curls: hundreds of small smooth blobs piled on top, merged per colour for speed
    const rand = rng(1997);
    const buckets: THREE.BufferGeometry[][] = C.curl.map(() => []);
    const base = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 340; i++) {
      const az = rand() * Math.PI * 2;
      const front = Math.max(0, Math.sin(az));        // 1 at the forehead (+Z)
      const limit = 0.98 + (1 - front) * 0.14;         // how far down the curls reach (radians from the top)
      const polar = Math.acos(1 - rand() * (1 - Math.cos(limit)));
      const t = polar / limit;                          // 0 at crown, 1 at hairline
      const lift = 1.02 + (1 - t) * 0.22 + front * (1 - t) * 0.08 + rand() * 0.05;
      const dir = new THREE.Vector3(Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az));
      const p = dir.multiply(HEAD_SCALE).multiplyScalar(HEAD_R * lift);
      const size = (0.062 + rand() * 0.04) * (1.05 - t * 0.35);
      const g = base.clone();
      g.scale(size, size * (0.75 + rand() * 0.5), size);
      g.rotateX(rand() * 3); g.rotateY(rand() * 3);
      g.translate(p.x, p.y, p.z);
      // lighter tips sit on the outside of the pile, like the photo
      const outer = lift > 1.17 || t > 0.8;
      const ci = outer && rand() < 0.45 ? 3 + Math.floor(rand() * 2) : Math.floor(rand() * 3);
      buckets[ci].push(g);
    }
    const curls = new THREE.Group(); curls.name = 'curls';
    buckets.forEach((list, i) => { if (list.length) curls.add(tmesh(mergeGeometries(list), C.curl[i])); });
    h.add(curls);

    // Face state lives in the texture; these stand-ins satisfy the shared rig.
    this.mouth = new THREE.Object3D(); this.browL = new THREE.Object3D(); this.browR = new THREE.Object3D();
    h.userData.expr = 'neutral';
    h.userData.blinkIn = 2 + rand() * 3;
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
    const curls = this.head.getObjectByName('curls');
    if (!hat || !curls) return;
    if (on) { this.head.add(hat); hat.position.set(0, 0.32, 0); hat.rotation.set(-0.08, 0, 0); hat.scale.setScalar(1); curls.scale.set(1, 0.72, 1); }
    else { this.body.add(hat); hat.position.set(0.4, 0.4, -0.05); hat.rotation.set(0, 0, -Math.PI / 2 + 0.3); hat.scale.setScalar(0.38); curls.scale.set(1, 1, 1); }
  }

  override setExpression(e: Expression) { this.head.userData.expr = e; }

  override update(dt: number, speed: number, grounded: boolean, vy: number) {
    super.update(dt, speed, grounded, vy);
    const u = this.head.userData;
    u.blinkIn -= dt;
    const blink = u.blinkIn < 0;
    if (u.blinkIn < -0.12) u.blinkIn = 2.5 + Math.random() * 3.5;
    const mouthOpen = this.talkT > 0 && Math.sin(this.t * 15) > 0;
    (u.face as FaceTexture).set({ expr: u.expr, mouthOpen, blink });
  }
}
