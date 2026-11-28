import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CharacterModel, type Expression, type Look } from '../CharacterModel';
import { FACE_SEGMENT, FaceTexture, rng, type Ctx, type FaceState } from '../face/FaceCanvas';
import { tmesh, toonMap } from '../toon';

// Shared base for the six friends' chibi models: big head with a hand-painted
// face texture (expressions, blinking and talking swap the texture), 3D nose and
// ears, and a per-character body + hair. Subclasses provide spec(), buildBody()
// and buildHair(). Like CharacterModel, subclasses must not declare fields.

export const HEAD_R = 0.5;

export interface ChibiSpec {
  paintStatic: (g: Ctx) => void;
  paintDynamic: (g: Ctx, s: FaceState) => void;
  skin: number; skinShade: number; ear: number;
  headY: number;
  headScale: THREE.Vector3;
  /** Lower-face shaping: how much the jaw narrows, chin lengthens, chin flattens. */
  jaw: { taper: number; chin: number; flat: number };
  nose: { r: number; scale: [number, number, number]; y: number; z: number };
  ears: { r: number; spread: number; angle: number; y: number };
  /** Make the character taller (+) or shorter (-) by this much, via longer/shorter legs. */
  lift?: number;
  /** Face texture resolution multiplier (NPCs use 0.5 to save memory). */
  faceScale?: number;
}

export interface CurlOptions {
  seed: number; count: number;
  colors: number[];
  /** How far down from the crown the hair reaches, front vs back (radians). */
  reachFront: number; reachBack: number;
  /** Extra height at the crown and toward the front, as a fraction of the head radius. */
  crown: number; frontLift: number;
  size: [number, number];
  /** Fraction of outer curls that use the lighter colours (last two entries). */
  tips: number;
}

/** A pile of small smooth blobs over the scalp, merged per colour for speed. */
export function curls(o: CurlOptions, headScale: THREE.Vector3) {
  const rand = rng(o.seed);
  const buckets: THREE.BufferGeometry[][] = o.colors.map(() => []);
  const base = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < o.count; i++) {
    const az = rand() * Math.PI * 2;
    const front = Math.max(0, Math.sin(az));
    const limit = o.reachFront + (1 - front) * (o.reachBack - o.reachFront);
    const polar = Math.acos(1 - rand() * (1 - Math.cos(limit)));
    const t = polar / limit;
    const lift = 1.02 + (1 - t) * o.crown + front * (1 - t) * o.frontLift + rand() * 0.04;
    const dir = new THREE.Vector3(Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az));
    const p = dir.multiply(headScale).multiplyScalar(HEAD_R * lift);
    const size = (o.size[0] + rand() * (o.size[1] - o.size[0])) * (1.05 - t * 0.35);
    const g = base.clone();
    g.scale(size, size * (0.75 + rand() * 0.5), size);
    g.rotateX(rand() * 3); g.rotateY(rand() * 3);
    g.translate(p.x, p.y, p.z);
    const outer = lift > 1.02 + o.crown * 0.75 || t > 0.8;
    const n = o.colors.length;
    const ci = outer && rand() < o.tips ? n - 2 + Math.floor(rand() * 2) : Math.floor(rand() * (n - 2));
    buckets[ci].push(g);
  }
  const group = new THREE.Group(); group.name = 'hair';
  buckets.forEach((list, i) => { if (list.length) group.add(tmesh(mergeGeometries(list), o.colors[i])); });
  return group;
}

export abstract class ChibiModel extends CharacterModel {
  protected abstract spec(def: Look): ChibiSpec;
  protected abstract buildHair(head: THREE.Group, spec: ChibiSpec): void;

  protected override buildHead(def: Look) {
    const sp = this.spec(def);
    if (sp.lift) this.applyLift(sp.lift);
    const h = this.head;
    h.position.y = sp.headY + (sp.lift ?? 0);
    this.body.add(h);

    const face = new FaceTexture(sp.paintStatic, sp.paintDynamic, sp.faceScale ?? 1);
    h.userData.face = face;
    const shape = (geo: THREE.SphereGeometry) => {
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), t = Math.max(0, -y / HEAD_R);
        if (!t) continue;
        p.setX(i, p.getX(i) * (1 - sp.jaw.taper * Math.pow(t, 1.5)));
        p.setZ(i, p.getZ(i) * (1 - sp.jaw.flat * t * t));
        p.setY(i, y * (1 + sp.jaw.chin * t));
      }
      geo.computeVertexNormals();
      return geo;
    };
    const skull = new THREE.Mesh(shape(new THREE.SphereGeometry(HEAD_R, 48, 32)), toonMap(face.texture));
    skull.scale.copy(sp.headScale); skull.castShadow = true; h.add(skull);
    // eyes/brows/mouth live on a thin overlay patch over the face (cheap to update)
    const f = FACE_SEGMENT;
    const overlayMat = toonMap(face.overlay);
    overlayMat.transparent = true; overlayMat.depthWrite = false;
    overlayMat.polygonOffset = true; overlayMat.polygonOffsetFactor = -2; overlayMat.polygonOffsetUnits = -2;
    const overlay = new THREE.Mesh(shape(new THREE.SphereGeometry(HEAD_R * 1.003, 24, 16, f.phiStart, f.phiLength, f.thetaStart, f.thetaLength)), overlayMat);
    overlay.scale.copy(sp.headScale); overlay.renderOrder = 1; h.add(overlay);

    const nose = tmesh(new THREE.SphereGeometry(sp.nose.r, 14, 10), sp.skin);
    nose.scale.set(...sp.nose.scale); nose.position.set(0, sp.nose.y, sp.nose.z); h.add(nose);

    const e = sp.ears;
    for (const s of [1, -1]) {
      const ear = tmesh(new THREE.SphereGeometry(e.r, 14, 10), sp.ear);
      ear.scale.set(0.42, 1, 0.72); ear.position.set(s * e.spread, e.y, -0.02); ear.rotation.y = s * e.angle; h.add(ear);
      const inner = tmesh(new THREE.SphereGeometry(e.r * 0.55, 10, 8), sp.skinShade);
      inner.scale.set(0.3, 1, 0.6); inner.position.set(s * (e.spread + 0.025), e.y, 0.005 + Math.sin(e.angle) * 0.02); inner.rotation.y = s * e.angle; h.add(inner);
    }

    this.buildHair(h, sp);

    // Face state lives in the texture; these stand-ins satisfy the shared rig.
    this.mouth = new THREE.Object3D(); this.browL = new THREE.Object3D(); this.browR = new THREE.Object3D();
    h.userData.expr = 'neutral';
    h.userData.blinkIn = 2 + Math.random() * 3;
  }

  /**
   * Change height by `lift` metres: everything above the legs moves up/down, the
   * upper-leg garment stretches, and the feet stay on the ground. Runs after
   * buildBody and before the head/props are attached.
   */
  private applyLift(lift: number) {
    for (const c of this.body.children) {
      if (c === this.legL || c === this.legR) continue;
      c.position.y += lift;
    }
    for (const leg of [this.legL, this.legR]) {
      leg.position.y += lift;
      for (const c of leg.children) {
        if (c.position.y < -0.3) { c.position.y -= lift; continue; } // shoes, soles, socks
        const m = c as THREE.Mesh;
        if (!m.geometry) continue;
        m.geometry.computeBoundingBox();
        const hgt = m.geometry.boundingBox!.max.y - m.geometry.boundingBox!.min.y;
        if (hgt < 0.2) continue;                                       // small details: just keep
        const k = (hgt + lift) / hgt;
        m.scale.y *= k; m.position.y *= k;
      }
    }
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
