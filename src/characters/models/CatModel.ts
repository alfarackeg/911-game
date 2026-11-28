import * as THREE from 'three';
import { tmesh } from '../toon';

// Zaatar, Moamen's very naughty cat. TEMPORARY look until the user's cat photo
// arrives: a chibi tabby. Colours are in one place so the photo is easy to match.
export const ZAATAR = { fur: 0xc8873e, stripe: 0x8a5524, belly: 0xf3e2c7, eye: 0x9acd32, nose: 0xe17055 };

export class CatModel {
  readonly group = new THREE.Group();
  private legs: THREE.Object3D[] = [];
  private tail = new THREE.Group();
  private head = new THREE.Group();
  private t = Math.random() * 10;

  constructor() {
    const c = ZAATAR, g = this.group;
    const body = tmesh(new THREE.CapsuleGeometry(0.17, 0.32, 6, 12), c.fur); body.rotation.x = Math.PI / 2; body.position.y = 0.3; g.add(body);
    for (let i = 0; i < 3; i++) { const s = tmesh(new THREE.TorusGeometry(0.17, 0.025, 4, 12, Math.PI), c.stripe); s.position.set(0, 0.3, -0.12 + i * 0.12); s.rotation.y = Math.PI / 2; g.add(s); }
    const belly = tmesh(new THREE.SphereGeometry(0.14, 10, 8), c.belly); belly.scale.set(1, 0.6, 1.6); belly.position.set(0, 0.2, 0); g.add(belly);
    this.head.position.set(0, 0.48, 0.3); g.add(this.head);
    this.head.add(tmesh(new THREE.SphereGeometry(0.19, 14, 10), c.fur));
    for (const s of [1, -1]) {
      const ear = tmesh(new THREE.ConeGeometry(0.07, 0.14, 4), c.fur); ear.position.set(s * 0.11, 0.17, 0); ear.rotation.z = -s * 0.25; this.head.add(ear);
      const eye = tmesh(new THREE.SphereGeometry(0.035, 8, 6), c.eye); eye.position.set(s * 0.075, 0.03, 0.16); this.head.add(eye);
      const pupil = tmesh(new THREE.SphereGeometry(0.018, 6, 4), 0x111111); pupil.scale.set(0.5, 1, 1); pupil.position.set(s * 0.075, 0.03, 0.19); this.head.add(pupil);
    }
    const nose = tmesh(new THREE.SphereGeometry(0.02, 6, 4), c.nose); nose.position.set(0, -0.02, 0.19); this.head.add(nose);
    for (const [x, z] of [[0.09, 0.2], [-0.09, 0.2], [0.09, -0.2], [-0.09, -0.2]]) {
      const leg = new THREE.Group(); leg.position.set(x, 0.2, z); g.add(leg);
      const l = tmesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 6), c.fur); l.position.y = -0.1; leg.add(l);
      this.legs.push(leg);
    }
    this.tail.position.set(0, 0.36, -0.32); g.add(this.tail);
    const tail = tmesh(new THREE.CapsuleGeometry(0.035, 0.36, 4, 6), c.stripe); tail.position.y = 0.18; tail.rotation.x = 0.4; this.tail.add(tail);
    g.traverse(o => (o.castShadow = true));
  }

  update(dt: number, speed: number) {
    this.t += dt;
    const s = Math.sin(this.t * (6 + speed * 3)) * Math.min(1, speed / 2) * 0.6;
    this.legs.forEach((l, i) => (l.rotation.x = i % 3 === 0 ? s : -s));
    this.tail.rotation.z = Math.sin(this.t * 3) * 0.4;
    this.head.rotation.z = speed < 0.2 ? Math.sin(this.t * 1.3) * 0.15 : 0;
  }
}
