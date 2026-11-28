import * as THREE from 'three';
import { CHARACTERS, type CharacterId } from './characterData';
import type { CharacterModel } from './CharacterModel';
import { createModel } from './models';
import type { World } from '../world/World';

const WALK = 4.2, RUN = 8, JUMP = 7.5, GRAVITY = 22, RADIUS = 0.45;

export interface CharacterState {
  x: number; y: number; z: number; heading: number;
}

export class Character {
  readonly model: CharacterModel;
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  heading = 0;
  grounded = true;
  /** Simple AI target for when this character is not player-controlled. */
  wanderTarget: THREE.Vector3 | null = null;
  /** Where an uncontrolled character hangs around (set when the player switches away). */
  readonly anchor = new THREE.Vector3();
  private idleTimer = 2 + Math.random() * 4;
  private stepTimer = 0;
  onFootstep?: () => void;
  /** Movement multiplier, e.g. slowed down while carrying something heavy. */
  speedMul = 1;

  constructor(readonly id: CharacterId, scene: THREE.Scene) {
    const def = CHARACTERS[id];
    this.model = createModel(id);
    this.position.set(def.spawn[0], 0, def.spawn[1]);
    this.anchor.copy(this.position);
    scene.add(this.model.group);
  }

  /** move: desired world-space direction (length 0..1). */
  control(dt: number, move: THREE.Vector3, run: boolean, jump: boolean, world: World) {
    const speed = (run ? RUN : WALK) * this.speedMul * Math.min(1, move.length());
    const target = move.lengthSq() > 0 ? move.clone().normalize().multiplyScalar(speed) : new THREE.Vector3();
    const accel = this.grounded ? 14 : 4;
    this.velocity.x += (target.x - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (target.z - this.velocity.z) * Math.min(1, accel * dt);
    if (move.lengthSq() > 0.01) {
      const want = Math.atan2(move.x, move.z);
      let diff = want - this.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.heading += diff * Math.min(1, 12 * dt);
    }
    if (jump && this.grounded) { this.velocity.y = JUMP; this.grounded = false; }
    this.integrate(dt, world);
  }

  /** Lightweight simulation for characters the player isn't controlling. */
  simulate(dt: number, world: World, wander: boolean) {
    const move = new THREE.Vector3();
    if (wander) {
      if (this.wanderTarget) {
        move.subVectors(this.wanderTarget, this.position).setY(0);
        if (move.length() < 0.6) { this.wanderTarget = null; move.set(0, 0, 0); this.idleTimer = 2 + Math.random() * 5; }
        else move.normalize().multiplyScalar(0.45);
      } else if ((this.idleTimer -= dt) <= 0) {
        this.wanderTarget = new THREE.Vector3(this.anchor.x + (Math.random() - 0.5) * 5, 0, this.anchor.z + (Math.random() - 0.5) * 5);
      }
    }
    this.control(dt, move, false, false, world);
  }

  faceTowards(p: THREE.Vector3) {
    this.heading = Math.atan2(p.x - this.position.x, p.z - this.position.z);
  }

  private integrate(dt: number, world: World) {
    this.velocity.y -= GRAVITY * dt;
    this.position.addScaledVector(this.velocity, dt);
    const ground = world.resolve(this.position, RADIUS);
    if (this.position.y <= ground) {
      this.position.y = ground;
      if (this.velocity.y < 0) this.velocity.y = 0;
      this.grounded = true;
    } else this.grounded = this.position.y - ground < 0.05;

    const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && hSpeed > 1) {
      this.stepTimer -= dt * hSpeed;
      if (this.stepTimer <= 0) { this.stepTimer = 2.2; this.onFootstep?.(); }
    }
    this.model.group.position.copy(this.position);
    this.model.group.rotation.y = this.heading;
    this.model.update(dt, hSpeed, this.grounded, this.velocity.y);
  }

  getState(): CharacterState {
    return { x: this.position.x, y: this.position.y, z: this.position.z, heading: this.heading };
  }
  setState(s: CharacterState) {
    this.position.set(s.x, s.y, s.z); this.anchor.copy(this.position); this.heading = s.heading; this.velocity.set(0, 0, 0); this.wanderTarget = null;
    this.model.group.position.copy(this.position);
  }
}
