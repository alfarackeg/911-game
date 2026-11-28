import * as THREE from 'three';
import type { Look } from '../CharacterModel';
import { genericFacePainters } from '../face/genericFace';
import { tmesh } from '../toon';
import { ChibiModel, curls, type ChibiSpec } from './ChibiModel';
import { buildGlasses } from './glasses';

// Chibi model for NPCs (shop owners, managers, officers, students, ushers...).
// Same style as the six friends, built from a Look + a few optional details.

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const HEAD_SCALE = new THREE.Vector3(0.97, 1.04, 0.96);

export class GenericChibi extends ChibiModel {
  protected spec(def: Look): ChibiSpec {
    const n = def.npc ?? {};
    const { paintStatic, paintDynamic } = genericFacePainters({
      skin: hex(def.skin), hair: hex(n.hairStyle === 'grey' ? 0x8e8a85 : def.hair), seed: n.seed ?? 7,
      hairStyle: n.hairStyle ?? 'short', mustache: !!n.mustache, beard: !!n.beard,
    });
    return {
      paintStatic, paintDynamic, skin: def.skin, skinShade: new THREE.Color(def.skin).multiplyScalar(0.88).getHex(), ear: def.skin,
      headY: 1.56, headScale: HEAD_SCALE, jaw: { taper: 0.2, chin: 0.06, flat: 0.12 },
      nose: { r: 0.062, scale: [1, 1.1, 0.85], y: -0.09, z: 0.46 },
      ears: { r: 0.11, spread: 0.48, angle: 0.35, y: -0.02 },
      lift: (def.height - 1) * 1.2, faceScale: 0.5,
    };
  }

  protected buildHair(h: THREE.Group, _sp: ChibiSpec) {
    // style lives on the def, which the base passes to spec() but not here: read it back from userData
    const n = h.userData.npc as Look['npc'] | undefined;
    const style = n?.hairStyle ?? 'short';
    const color = style === 'grey' ? 0x8e8a85 : (h.userData.hairColor as number);
    const dark = new THREE.Color(color).multiplyScalar(0.8).getHex(), light = new THREE.Color(color).multiplyScalar(1.6).getHex();
    if (style === 'bald') return;
    const opts = {
      short: { count: 500, crown: 0.05, frontLift: 0.03, size: [0.035, 0.05], reachBack: 0.9 },
      grey: { count: 400, crown: 0.04, frontLift: 0.02, size: [0.035, 0.05], reachBack: 0.95 },
      curly: { count: 260, crown: 0.16, frontLift: 0.06, size: [0.06, 0.09], reachBack: 1.1 },
      long: { count: 420, crown: 0.1, frontLift: 0.05, size: [0.06, 0.08], reachBack: 1.5 },
    }[style];
    h.add(curls({ seed: n?.seed ?? 3, colors: [dark, color, color, light, light], reachFront: 0.97, tips: 0.15, ...opts, size: opts.size as [number, number] }, HEAD_SCALE));
    if (style === 'long') { // hair falling down the back
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i - 4) * 0.22;
        const lock = tmesh(new THREE.CapsuleGeometry(0.07, 0.42, 4, 8), color);
        lock.position.set(Math.sin(a) * 0.44, -0.28, Math.cos(a) * 0.42); lock.rotation.x = -0.1; h.add(lock);
      }
    }
  }

  protected override buildBody(def: Look) {
    // stash hair info for buildHair (no subclass fields allowed, see CharacterModel)
    this.head.userData.npc = def.npc; this.head.userData.hairColor = def.hair;
    for (const [leg, x] of [[this.legL, 0.14], [this.legR, -0.14]] as const) {
      leg.position.set(x, 0.46, 0);
      const pant = tmesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 12), def.pants); pant.position.y = -0.18; leg.add(pant);
      const shoe = tmesh(new THREE.CapsuleGeometry(0.09, 0.13, 6, 10), 0x2a2a2d); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.1, 1, 0.75); shoe.position.set(0, -0.41, 0.05); leg.add(shoe);
      this.body.add(leg);
    }
    const hips = tmesh(new THREE.CylinderGeometry(0.29 * def.width, 0.29 * def.width, 0.14, 18), def.pants); hips.scale.z = 0.8; hips.position.y = 0.5; this.body.add(hips);
    const torso = tmesh(new THREE.CapsuleGeometry(0.27, 0.2, 6, 14), def.shirt); torso.scale.set(1.25 * def.width, 1, 0.9 * def.width); torso.position.y = 0.82; this.body.add(torso);
    const collar = tmesh(new THREE.TorusGeometry(0.14, 0.025, 8, 18), new THREE.Color(def.shirt).multiplyScalar(0.8).getHex()); collar.rotation.x = Math.PI / 2; collar.position.set(0, 1.11, 0.02); this.body.add(collar);
    for (const [arm, x] of [[this.armL, 0.36 * def.width + 0.02], [this.armR, -0.36 * def.width - 0.02]] as const) {
      arm.position.set(x, 1.02, 0);
      const sleeve = tmesh(new THREE.CapsuleGeometry(0.095, 0.08, 6, 10), def.shirt); sleeve.position.y = -0.07; arm.add(sleeve);
      const fore = tmesh(new THREE.CapsuleGeometry(0.072, 0.14, 6, 10), def.skin); fore.position.y = -0.23; arm.add(fore);
      const hand = tmesh(new THREE.SphereGeometry(0.088, 12, 8), def.skin); hand.position.y = -0.38; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected override addProp(def: Look) {
    if (def.npc?.glasses) this.head.add(buildGlasses({
      shape: 'aviator', w: 0.18, h: 0.11, frame: 0x222222, tint: 0xffffff, opacity: 0.15,
      spread: 0.16, y: -0.02, z: 0.52, wrap: 0.2, templeTo: new THREE.Vector3(0.48, 0.02, 0.02),
    }));
  }
}
