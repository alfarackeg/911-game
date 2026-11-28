import * as THREE from 'three';
import { mergeModel } from '../core/merge';
import type { CharacterDef } from './characterData';

/** Anything with a look can use this model: the six friends and NPCs. */
export type Look = Pick<CharacterDef, 'shirt' | 'pants' | 'skin' | 'hair' | 'height' | 'width'> & {
  prop?: CharacterDef['prop'];
  /** Optional NPC face/hair details for the generic chibi model. */
  npc?: { hairStyle?: 'short' | 'curly' | 'bald' | 'long' | 'grey'; mustache?: boolean; beard?: boolean; glasses?: boolean; seed?: number };
};

export type Expression = 'neutral' | 'happy' | 'shocked' | 'annoyed';

export const mat = (color: number) => new THREE.MeshLambertMaterial({ color, flatShading: true });
export const box = (w: number, h: number, d: number, color: number) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.castShadow = true;
  return m;
};

/**
 * Shared rig + procedural animation for every character. Faces +Z.
 * The base class builds the generic PLACEHOLDER look; a friend's real model
 * (e.g. models/NasrModel) subclasses it and overrides buildBody/buildHead,
 * keeping the same skeleton so all animations keep working.
 * Subclasses must not declare their own fields: the base constructor calls
 * the build methods before subclass field initializers would run.
 */
export class CharacterModel {
  readonly group = new THREE.Group();
  protected body = new THREE.Group();
  protected legL = new THREE.Group();
  protected legR = new THREE.Group();
  protected armL = new THREE.Group();
  protected armR = new THREE.Group();
  protected head = new THREE.Group();
  protected mouth!: THREE.Object3D;
  protected browL!: THREE.Object3D;
  protected browR!: THREE.Object3D;
  /** Upper eyelids (rotate around X); lidRest is their neutral angle. */
  protected lids: THREE.Object3D[] = [];
  protected lidRest = 0;
  protected browY = 0.17;
  /** How far the mouth opens while talking. */
  protected talkAmp = 2.5;
  private phase = Math.random() * 10;
  protected t = Math.random() * 10;
  private interactT = 0;
  protected talkT = 0;
  private holdsPhone = false;
  /** Special full-body poses set by missions. */
  pose: 'none' | 'ride' | 'dance' | 'wave' = 'none';

  constructor(def: Look) {
    this.holdsPhone = def.prop === 'phone';
    this.group.add(this.body);
    this.body.scale.set(def.width, def.height, def.width);
    this.buildBody(def);
    this.buildHead(def);
    this.addProp(def);
    mergeModel(this.group); // fewer draw calls; animated limbs stay separate groups
  }

  protected buildBody(def: Look) {
    const { shirt, pants, skin } = def;

    // Legs
    for (const [leg, x] of [[this.legL, 0.17], [this.legR, -0.17]] as const) {
      leg.position.set(x, 0.9, 0);
      const l = box(0.24, 0.8, 0.26, pants); l.position.y = -0.4; leg.add(l);
      const shoe = box(0.26, 0.14, 0.38, 0x222222); shoe.position.set(0, -0.83, 0.06); leg.add(shoe);
      this.body.add(leg);
    }
    // Torso
    const torso = box(0.72, 0.78, 0.42, shirt); torso.position.y = 1.3; this.body.add(torso);
    const belt = box(0.74, 0.08, 0.44, 0x1e1e1e); belt.position.y = 0.94; this.body.add(belt);
    // Arms
    for (const [arm, x] of [[this.armL, 0.46], [this.armR, -0.46]] as const) {
      arm.position.set(x, 1.62, 0);
      const sleeve = box(0.2, 0.36, 0.22, shirt); sleeve.position.y = -0.16; arm.add(sleeve);
      const fore = box(0.17, 0.36, 0.19, skin); fore.position.y = -0.5; arm.add(fore);
      const hand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), mat(skin)); hand.position.y = -0.72; arm.add(hand);
      this.body.add(arm);
    }
  }

  protected buildHead(def: Look) {
    const { skin, hair } = def;
    this.head.position.y = 2.02;
    this.body.add(this.head);
    const neck = box(0.18, 0.14, 0.18, skin); neck.position.y = -0.3; this.head.add(neck);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mat(skin));
    skull.scale.set(1, 1.08, 0.95); skull.castShadow = true; this.head.add(skull);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(hair));
    hairCap.position.set(0, 0.06, -0.03); hairCap.rotation.x = -0.25; this.head.add(hairCap);
    const nose = box(0.08, 0.12, 0.1, skin); nose.position.set(0, -0.02, 0.33); this.head.add(nose);
    for (const x of [0.12, -0.12]) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mat(0xffffff));
      white.position.set(x, 0.07, 0.29); this.head.add(white);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), mat(0x111111));
      pupil.position.set(x, 0.07, 0.355); this.head.add(pupil);
    }
    this.browL = box(0.14, 0.035, 0.03, hair); this.browL.position.set(0.12, 0.17, 0.32); this.head.add(this.browL);
    this.browR = box(0.14, 0.035, 0.03, hair); this.browR.position.set(-0.12, 0.17, 0.32); this.head.add(this.browR);
    this.mouth = box(0.16, 0.04, 0.03, 0x5a1f1f); this.mouth.position.set(0, -0.15, 0.31); this.head.add(this.mouth);
    for (const o of [this.mouth, this.browL, this.browR]) o.userData.dynamic = true; // animated by expressions
  }

  protected addProp(def: Look) {
    switch (def.prop) {
      case 'hardhat': {
        const hat = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffc312));
        hat.position.y = 0.12; this.head.add(hat);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 10), mat(0xffc312));
        brim.position.set(0, 0.12, 0.05); this.head.add(brim);
        break;
      }
      case 'cap': {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.2, 8), mat(0x4b5a2a));
        cap.position.y = 0.27; this.head.add(cap);
        const peak = box(0.4, 0.04, 0.22, 0x3a4520); peak.position.set(0, 0.2, 0.36); this.head.add(peak);
        break;
      }
      case 'backpack': {
        const bag = box(0.55, 0.6, 0.25, 0x2980b9); bag.position.set(0, 1.32, -0.33); this.body.add(bag);
        const book = box(0.4, 0.06, 0.3, 0xecf0f1); book.position.set(0, 1.66, -0.33); this.body.add(book);
        break;
      }
      case 'headphones': {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 4, 12, Math.PI), mat(0x111111));
        band.position.y = 0.04; this.head.add(band);
        for (const x of [0.36, -0.36]) { const cup = box(0.1, 0.2, 0.18, 0x111111); cup.position.set(x, 0, 0); this.head.add(cup); }
        break;
      }
      case 'popcorn': {
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 8), mat(0xe74c3c));
        bucket.position.set(0, -0.82, 0.1); this.armL.add(bucket);
        const corn = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), mat(0xfff3c4));
        corn.position.set(0, -0.64, 0.1); this.armL.add(corn);
        break;
      }
      case 'phone': {
        const phone = box(0.09, 0.2, 0.03, 0x111111); phone.position.set(-0.04, -0.72, 0.1); this.armR.add(phone);
        const screen = box(0.07, 0.16, 0.01, 0x74b9ff); screen.position.set(-0.04, -0.72, 0.12); this.armR.add(screen);
        break;
      }
    }
  }

  setExpression(e: Expression) {
    const m = this.mouth, bl = this.browL, br = this.browR, y = this.browY;
    m.scale.set(1, 1, 1); bl.rotation.z = 0; br.rotation.z = 0; bl.position.y = br.position.y = y;
    let lid = this.lidRest;
    if (e === 'happy') { m.scale.set(1.3, 2, 1); lid += 0.15; }
    if (e === 'shocked') { m.scale.set(0.7, 4, 1); bl.position.y = br.position.y = y + 0.05; lid = -0.9; }
    if (e === 'annoyed') { bl.rotation.z = -0.35; br.rotation.z = 0.35; m.scale.set(1, 0.6, 1); lid += 0.25; }
    for (const l of this.lids) l.rotation.x = lid;
  }

  /** Arm pose for holding a phone to the ear; chibi models override for their proportions. */
  protected phoneArmPose(arm: THREE.Group) { arm.rotation.set(-2.5, 0, 0.55); }

  playInteract() { this.interactT = 0.5; }
  talk(seconds: number) { this.talkT = seconds; }

  /** speed: horizontal speed (m/s); grounded / vy for jump pose. */
  update(dt: number, speed: number, grounded: boolean, vy: number) {
    this.t += dt;
    this.phase += dt * Math.min(speed, 9) * 1.6;
    const swing = Math.min(speed / 5, 1.2) * 0.8;
    const s = Math.sin(this.phase);

    let legL = s * swing, legR = -s * swing, armL = -s * swing * 0.9, armR = s * swing * 0.9;
    let bob = speed > 0.2 ? Math.abs(Math.cos(this.phase)) * 0.06 * swing : Math.sin(this.t * 2) * 0.015;

    if (!grounded) {
      legL = -0.5; legR = 0.3; armL = armR = vy > 0 ? -2.6 : -1.8; bob = 0;
    }
    if (this.interactT > 0) {
      this.interactT -= dt;
      armL = armR = -1.4 * Math.sin((this.interactT / 0.5) * Math.PI);
    }

    if (this.pose === 'ride') { legL = legR = -1.35; armL = armR = -1.1; bob = 0; }
    if (this.pose === 'dance') {
      const d = this.t * 9;
      legL = Math.sin(d) * 0.6; legR = -Math.sin(d) * 0.6; armL = -2.6 + Math.sin(d * 0.5) * 0.8; armR = -2.6 - Math.sin(d * 0.5) * 0.8;
      bob = Math.abs(Math.sin(d)) * 0.12;
      this.group.rotation.z = Math.sin(d * 0.5) * 0.12;
    } else this.group.rotation.z = 0;
    if (this.pose === 'wave') { armR = -2.9 + Math.sin(this.t * 14) * 0.35; }
    this.legL.rotation.x = legL; this.legR.rotation.x = legR;
    this.armL.rotation.x = armL; this.armL.rotation.z = 0.08;
    if (this.holdsPhone) this.phoneArmPose(this.armR); // phone glued to ear, always
    else { this.armR.rotation.x = armR; this.armR.rotation.z = -0.08; }
    this.body.position.y = bob;
    this.head.rotation.z = Math.sin(this.t * 1.3) * 0.03;

    if (this.talkT > 0) {
      this.talkT -= dt;
      this.mouth.scale.y = 1 + Math.abs(Math.sin(this.t * 18)) * this.talkAmp;
    }
  }
}
