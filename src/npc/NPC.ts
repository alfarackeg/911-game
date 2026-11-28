import * as THREE from 'three';
import type { CharacterModel, Look } from '../characters/CharacterModel';
import { GenericChibi } from '../characters/models/GenericChibi';
import type { World } from '../world/World';

export interface NPCDef {
  name: string;
  look: Look;
  position: [number, number];
  /** Optional patrol route; NPC walks between these points. */
  route?: [number, number][];
  /** Bark lines shown above/in subtitles when the player walks past. */
  barks?: string[];
  /** Has a proper conversation (E to talk). */
  talkable?: boolean;
}

/** Simple NPC: stands or patrols a route, turns to face the player when close. */
export class NPC {
  readonly model: CharacterModel;
  readonly position = new THREE.Vector3();
  heading = 0;
  private routeIndex = 0;
  private pause = 0;
  barkCooldown = 0;
  /** When set, the mission is moving this NPC itself (walk animation speed). */
  manualSpeed: number | null = null;

  constructor(readonly def: NPCDef, scene: THREE.Scene) {
    this.model = new GenericChibi(def.look);
    this.position.set(def.position[0], 0, def.position[1]);
    scene.add(this.model.group);
  }

  update(dt: number, world: World, player: THREE.Vector3, frozen: boolean) {
    this.barkCooldown -= dt;
    let speed = 0;
    if (this.manualSpeed !== null) {
      world.resolve(this.position, 0.4);
      this.model.group.position.copy(this.position); this.model.group.rotation.y = this.heading;
      this.model.update(dt, this.manualSpeed, true, 0);
      return;
    }
    const near = this.position.distanceTo(player) < 3.5;
    if (near) this.turnTo(player, dt);
    else if (this.def.route && !frozen) {
      if (this.pause > 0) this.pause -= dt;
      else {
        const [tx, tz] = this.def.route[this.routeIndex];
        const to = new THREE.Vector3(tx - this.position.x, 0, tz - this.position.z);
        if (to.length() < 0.4) { this.routeIndex = (this.routeIndex + 1) % this.def.route.length; this.pause = 1 + Math.random() * 3; }
        else {
          speed = 2.2;
          to.normalize();
          this.position.addScaledVector(to, speed * dt);
          this.turnTo(this.position.clone().add(to), dt);
        }
      }
    }
    world.resolve(this.position, 0.4);
    this.model.group.position.copy(this.position);
    this.model.group.rotation.y = this.heading;
    this.model.update(dt, speed, true, 0);
  }

  private turnTo(p: THREE.Vector3, dt: number) {
    const want = Math.atan2(p.x - this.position.x, p.z - this.position.z);
    const diff = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    this.heading += diff * Math.min(1, 8 * dt);
  }
}

const skin = [0xc68a5e, 0xb9805a, 0xd1a07a, 0x9c6b48];
const shirts = [0x1abc9c, 0x3498db, 0xe67e22, 0x95a5a6, 0xf1c40f, 0x7f8c8d];
const look = (i: number, extra: Partial<Look> = {}): Look => ({
  shirt: shirts[i % shirts.length], pants: 0x3d3d3d, skin: skin[i % skin.length], hair: 0x1c1410, height: 0.95 + (i % 3) * 0.05, width: 1,
  npc: { seed: 11 + i, hairStyle: (['short', 'curly', 'short', 'bald', 'short', 'curly'] as const)[i % 6], mustache: i % 2 === 1 }, ...extra,
});

export const NPC_DEFS: NPCDef[] = [
  { name: 'sayed', look: look(0, { shirt: 0xffffff, pants: 0x2c3e50, width: 1.25, npc: { seed: 21, hairStyle: 'grey', mustache: true } }), position: [0, -4.6], talkable: true },
  { name: 'hamdy', look: look(1, { shirt: 0x7f8c8d, npc: { seed: 22, hairStyle: 'bald', beard: true, glasses: true } }), position: [-14, 15.8], talkable: true },
  { name: 'aleppo', look: look(6, { shirt: 0xffffff, pants: 0x2d3436, width: 1.2, npc: { seed: 41, hairStyle: 'short', mustache: true } }), position: [52.6, 5.4], talkable: true },
  { name: 'tata', look: look(7, { shirt: 0xe17055, npc: { seed: 42, hairStyle: 'curly' } }), position: [-47.4, 5.4], talkable: true },
  { name: 'dukhan', look: look(8, { shirt: 0x6c5ce7, npc: { seed: 43, hairStyle: 'short', beard: true } }), position: [16.6, 14.2], talkable: true },
  { name: 'passerby', look: look(2), position: [-16, -16], route: [[-16, -16], [16, -16], [16, 16], [-16, 16]], barks: [] },
  { name: 'passerby', look: look(3), position: [10, -24], route: [[10, -24], [-40, -24], [-40, -18]], barks: [] },
  { name: 'passerby', look: look(4), position: [24, 30], route: [[24, 30], [24, -10], [29, -10]], barks: [] },
  { name: 'passerby', look: look(5, { prop: 'phone' }), position: [-24, 20], route: [[-24, 20], [-24, -10]], barks: [] },
];
