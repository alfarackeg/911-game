import * as THREE from 'three';
import { CharacterModel, box, mat, type Look } from '../CharacterModel';

// Nasr, from his reference photo, as an exaggerated low-poly cartoon:
// tight dark curls piled on top with faded sides, thick straight brows,
// heavy-lidded "not impressed" eyes, short full beard joined to the
// mustache, broad face, strong jaw, full lips, noticeable ears.
// Outfit: white crew-neck tee (as in the photo) + his work gear.

const C = {
  skin: 0xc79170, skinShade: 0xb47d5e, ear: 0xc9846a,
  hair: 0x241912, curlHi: 0x4a3526, fade: 0x5a4334,
  beard: 0x1c140f, stubble: 0x7d5a45, brow: 0x1a120d,
  lip: 0x9c5a52, lipDark: 0x4a201c, iris: 0x3a2214,
  tee: 0xf4f1ea, teeShade: 0xdcd7cc, print: 0xa3302b,
  pants: 0x3b3f45, boot: 0x6b4423, sole: 0x2a1d14, belt: 0x5b3a1e,
  tape: 0xffc312, hat: 0xffc312,
};

/** Deterministic random so his curls look the same every time. */
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function shell(r: number, color: number, theta: [number, number], phi: [number, number] = [0, Math.PI * 2], seg = 14) {
  const g = new THREE.SphereGeometry(r, seg, 10, phi[0], phi[1], theta[0], theta[1] - theta[0]);
  const m = new THREE.Mesh(g, mat(color));
  m.castShadow = true;
  return m;
}

export class NasrModel extends CharacterModel {
  protected override buildBody(_def: Look) {
    // Legs: work pants + boots
    for (const [leg, x] of [[this.legL, 0.18], [this.legR, -0.18]] as const) {
      leg.position.set(x, 0.9, 0);
      const thigh = box(0.27, 0.46, 0.29, C.pants); thigh.position.y = -0.22; leg.add(thigh);
      const shin = box(0.25, 0.4, 0.27, C.pants); shin.position.y = -0.58; leg.add(shin);
      const pocket = box(0.06, 0.2, 0.18, 0x33373c); pocket.position.set(Math.sign(x) * 0.15, -0.3, 0); leg.add(pocket);
      const boot = box(0.29, 0.2, 0.42, C.boot); boot.position.set(0, -0.8, 0.06); leg.add(boot);
      const sole = box(0.3, 0.06, 0.44, C.sole); sole.position.set(0, -0.91, 0.06); leg.add(sole);
      this.body.add(leg);
    }
    // Torso: broad white tee, slightly tapered
    const torsoG = new THREE.CylinderGeometry(0.43, 0.38, 0.82, 8, 1);
    torsoG.scale(1, 1, 0.62);
    const torso = new THREE.Mesh(torsoG, mat(C.tee)); torso.position.y = 1.32; torso.castShadow = true;
    torso.rotation.y = Math.PI / 8;
    this.body.add(torso);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 4, 10), mat(C.teeShade));
    collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.73, 0.02); collar.scale.set(1, 0.8, 1); this.body.add(collar);
    // the red print near the hem, like the tee in the photo
    const print = box(0.22, 0.12, 0.02, C.print); print.position.set(-0.08, 1.06, 0.26); print.rotation.z = 0.35; this.body.add(print);

    // Tool belt: tape measure + hard hat hooked on the side
    const belt = box(0.8, 0.09, 0.5, C.belt); belt.position.y = 0.93; this.body.add(belt);
    const buckle = box(0.1, 0.08, 0.02, 0xb8b8b8); buckle.position.set(0, 0.93, 0.26); this.body.add(buckle);
    const pouch = box(0.16, 0.2, 0.12, C.belt); pouch.position.set(0.33, 0.82, 0.18); this.body.add(pouch);
    const tape = box(0.14, 0.14, 0.08, C.tape); tape.position.set(-0.36, 0.83, 0.14); this.body.add(tape);
    const tapeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 8), mat(0x222222));
    tapeFace.rotation.z = Math.PI / 2; tapeFace.position.set(-0.44, 0.83, 0.14); this.body.add(tapeFace);

    // Arms: short tee sleeves, solid forearms (he carries metal all day)
    for (const [arm, x] of [[this.armL, 0.5], [this.armR, -0.5]] as const) {
      arm.position.set(x, 1.62, 0);
      const sleeve = box(0.25, 0.3, 0.26, C.tee); sleeve.position.y = -0.12; arm.add(sleeve);
      const upper = box(0.19, 0.16, 0.2, C.skin); upper.position.y = -0.34; arm.add(upper);
      const fore = box(0.2, 0.32, 0.21, C.skin); fore.position.y = -0.55; arm.add(fore);
      const hand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.125, 0), mat(C.skin)); hand.position.y = -0.78; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override buildHead(_def: Look) {
    const h = this.head;
    h.position.y = 2.06;
    h.scale.setScalar(1.12); // cartoon: slightly big head
    this.body.add(h);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 7), mat(C.skin)); neck.position.y = -0.3; h.add(neck);

    // Skull + broad jaw
    const skull = shell(0.34, C.skin, [0, Math.PI]); skull.scale.set(1, 1.05, 0.95); h.add(skull);
    const jaw = shell(0.335, C.skin, [Math.PI * 0.5, Math.PI]); jaw.scale.set(1.08, 0.95, 1); jaw.position.y = -0.03; h.add(jaw);

    // Beard: stubble on cheeks, full and dark on the jaw/chin (front half only)
    const front: [number, number] = [-0.15, Math.PI + 0.3];
    const stubble = shell(0.343, C.stubble, [Math.PI * 0.56, Math.PI * 0.8], front); stubble.scale.set(1.08, 0.95, 1); stubble.position.y = -0.03; h.add(stubble);
    const beard = shell(0.348, C.beard, [Math.PI * 0.66, Math.PI * 0.96], front); beard.scale.set(1.08, 0.95, 1.0); beard.position.y = -0.035; h.add(beard);
    const chin = shell(0.09, C.beard, [0, Math.PI]); chin.scale.set(1.3, 0.7, 0.8); chin.position.set(0, -0.26, 0.23); h.add(chin);
    // Mustache, joined to the beard at the corners
    for (const s of [1, -1]) {
      const m = box(0.13, 0.045, 0.05, C.beard); m.position.set(s * 0.06, -0.09, 0.335); m.rotation.z = s * -0.18; h.add(m);
      const corner = box(0.04, 0.12, 0.05, C.beard); corner.position.set(s * 0.125, -0.15, 0.315); h.add(corner);
    }

    // Mouth: full lips; the group is what talking/expressions scale
    const mouth = new THREE.Group(); mouth.position.set(0, -0.165, 0.335); h.add(mouth);
    const upperLip = box(0.13, 0.03, 0.04, C.lip); upperLip.position.y = 0.018; mouth.add(upperLip);
    const gap = box(0.13, 0.012, 0.035, C.lipDark); mouth.add(gap);
    const lowerLip = box(0.11, 0.04, 0.045, C.lip); lowerLip.position.y = -0.026; mouth.add(lowerLip);
    this.mouth = mouth;
    this.talkAmp = 1.1;

    // Nose: medium, rounded tip
    const bridge = box(0.07, 0.15, 0.08, C.skinShade); bridge.position.set(0, 0.03, 0.325); h.add(bridge);
    const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.047, 1), mat(C.skin)); tip.position.set(0, -0.04, 0.36); h.add(tip);
    for (const s of [1, -1]) {
      const wing = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), mat(C.skinShade)); wing.position.set(s * 0.045, -0.05, 0.335); h.add(wing);
    }

    // Eyes with heavy upper lids (his relaxed, unimpressed look)
    for (const s of [1, -1]) {
      const eye = new THREE.Group(); eye.position.set(s * 0.125, 0.06, 0.29); h.add(eye);
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mat(0xfaf6ef)); white.scale.set(1.25, 0.85, 0.6); eye.add(white);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mat(C.iris)); iris.position.set(-s * 0.008, -0.006, 0.03); eye.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 4), mat(0x0a0605)); pupil.position.set(-s * 0.008, -0.006, 0.052); eye.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(-s * 0.002, 0.008, 0.06); eye.add(glint);
      // lid: top half-shell that rotates down over the eye
      const lid = new THREE.Group(); eye.add(lid);
      const lidMesh = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.skinShade));
      lidMesh.scale.set(1.28, 0.95, 0.68); lid.add(lidMesh);
      const lash = box(0.16, 0.012, 0.02, C.brow); lash.position.set(0, 0.0, 0.04); lid.add(lash);
      this.lids.push(lid);
    }
    this.lidRest = 0.55; // heavy-lidded by default
    for (const l of this.lids) l.rotation.x = this.lidRest;

    // Thick dark brows, straight with a slight lift at the outer end
    this.browY = 0.165;
    for (const s of [1, -1]) {
      const brow = new THREE.Group(); brow.position.set(s * 0.13, this.browY, 0.315); h.add(brow);
      const inner = box(0.1, 0.05, 0.04, C.brow); inner.position.x = -s * 0.03; brow.add(inner);
      const outer = box(0.09, 0.042, 0.04, C.brow); outer.position.set(s * 0.05, 0.008, -0.01); outer.rotation.z = s * 0.12; brow.add(outer);
      if (s === 1) this.browL = brow; else this.browR = brow;
    }

    // Ears: noticeable, a little warm
    for (const s of [1, -1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), mat(C.ear));
      ear.scale.set(0.38, 1, 0.68); ear.position.set(s * 0.34, 0.0, -0.01); ear.rotation.y = s * 0.3; h.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), mat(C.skinShade));
      inner.scale.set(0.3, 1, 0.6); inner.position.set(s * 0.36, 0, 0.005); h.add(inner);
    }

    // Hair: faded short sides/back, then a tall pile of tight curls on top
    const sides = shell(0.352, C.fade, [Math.PI * 0.2, Math.PI * 0.46], [Math.PI / 2 + 1.4, Math.PI * 2 - 2.8]);
    sides.scale.set(1, 1.05, 0.95); h.add(sides);
    const cap = shell(0.36, C.hair, [0, Math.PI * 0.32]); cap.scale.set(1, 1.05, 0.97); h.add(cap);
    // sideburns run down in front of the ears and join the beard
    for (const s of [1, -1]) {
      const sb = box(0.03, 0.24, 0.07, C.fade); sb.position.set(s * 0.33, -0.02, 0.06); sb.rotation.y = s * 0.35; h.add(sb);
    }

    const rand = rng(1997);
    const curlGeo = new THREE.IcosahedronGeometry(1, 0);
    const curlMats = [mat(C.hair), mat(C.hair), mat(C.curlHi)];
    for (let i = 0; i < 80; i++) {
      // points on the upper cap; denser + taller toward the top/front
      const theta = Math.acos(1 - rand() * 0.5);
      const phi = rand() * Math.PI * 2;
      const lift = 1 + (1 - theta / 1.05) * 0.3;
      const r = 0.345 * lift;
      const x = r * Math.sin(theta) * Math.cos(phi);
      const z = r * Math.sin(theta) * Math.sin(phi) * 0.95;
      const y = r * Math.cos(theta) * 1.05;
      if (y < 0.13) continue;
      const curl = new THREE.Mesh(curlGeo, curlMats[Math.floor(rand() * 3)]);
      const size = (0.055 + rand() * 0.03) * (1.1 - theta * 0.3);
      curl.scale.set(size, size * (0.8 + rand() * 0.4), size);
      curl.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      curl.position.set(x, y + 0.02, z + 0.02);
      curl.castShadow = true;
      h.add(curl);
    }
    // fringe curls that tumble toward the forehead
    for (const [x, y, z] of [[-0.14, 0.27, 0.27], [0.0, 0.3, 0.29], [0.13, 0.28, 0.26], [-0.06, 0.25, 0.31], [0.07, 0.26, 0.3]]) {
      const curl = new THREE.Mesh(curlGeo, curlMats[Math.floor(rand() * 3)]);
      curl.scale.setScalar(0.065); curl.rotation.set(rand() * 3, rand() * 3, 0); curl.position.set(x, y, z); h.add(curl);
    }
  }

  protected override addProp(def: Look) {
    if (def.prop !== 'hardhat') return;
    // Hard hat clipped to the belt by default, so the curls stay visible.
    // Missions call wearHardHat(true) on site.
    const hat = new THREE.Group(); hat.name = 'hardhat';
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.hat));
    const ridge = box(0.08, 0.06, 0.7, 0xf0b400); ridge.position.y = 0.38;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 12), mat(C.hat)); brim.position.z = 0.06;
    hat.add(dome, ridge, brim);
    hat.traverse(o => (o.castShadow = true));
    this.body.add(hat);
    this.wearHardHat(false);
  }

  /** Nasr's own, smaller mouth shapes (the generic ones are too big for his beard). */
  override setExpression(e: Parameters<CharacterModel['setExpression']>[0]) {
    super.setExpression(e);
    const m = this.mouth;
    m.position.y = -0.165; m.rotation.z = 0;
    if (e === 'happy') { m.scale.set(1.25, 1.2, 1); m.position.y = -0.158; }      // wide grin
    if (e === 'shocked') { m.scale.set(0.75, 2.1, 1); m.position.y = -0.18; }    // open "O"
    if (e === 'annoyed') { m.scale.set(0.9, 0.7, 1); m.rotation.z = 0.12; }      // tight, crooked
  }

  wearHardHat(on: boolean) {
    const hat = this.body.getObjectByName('hardhat') ?? this.head.getObjectByName('hardhat');
    if (!hat) return;
    if (on) { this.head.add(hat); hat.position.set(0, 0.2, 0); hat.rotation.set(0, 0, 0); hat.scale.setScalar(1); }
    else { this.body.add(hat); hat.position.set(-0.47, 0.78, -0.05); hat.rotation.set(0, 0, Math.PI / 2 - 0.25); hat.scale.setScalar(0.5); }
  }
}
