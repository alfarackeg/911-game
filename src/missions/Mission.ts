import * as THREE from 'three';
import type { Character } from '../characters/Character';
import type { CharacterId } from '../characters/characterData';
import type { SoundId } from '../audio/Audio';
import type { Script } from '../dialogue/Dialogue';
import type { Interaction } from '../interaction/Interaction';
import { NPC, type NPCDef } from '../npc/NPC';
import { makeSign, type LocationId, type World } from '../world/World';

/** What a mission may ask of the game. Game implements this once and hands it to every mission. */
export interface MissionHost {
  scene: THREE.Scene;
  world: World;
  interaction: Interaction;
  current(): CharacterId;
  char(id: CharacterId): Character;
  nasr(): Character;
  converse(script: Script, partner: THREE.Vector3 | null): Promise<void>;
  toast(text: string, seconds?: number): void;
  play(id: SoundId): void;
  snapCamera(yaw: number): void;
  adjustStatus(id: CharacterId, delta: number): void;
  setStatus(id: CharacterId, value: number): void;
  status(id: CharacterId): number;
  save(): void;
  busy(): boolean;
  hasFlag(f: string): boolean;
  addFlag(f: string): void;
  /** The day's missions are open (prologue finished). */
  dayStarted(): boolean;
  /** The opening chat is over (the prologue gathering has begun). */
  introDone(): boolean;
}

export interface Objective { title: string; items: { label: string; done: boolean }[] }

/** The contract Game uses for every character's mission. */
export interface MissionLike {
  readonly id: string;
  readonly owner: CharacterId;
  /** Door in town that leads in (null for missions played out in the streets). */
  readonly locationId: LocationId | null;
  /** Short Arabic name for the overview list. */
  readonly title: string;
  state: { stage: string };
  readonly npcs: NPC[];
  enter(): void;
  update(dt: number): void;
  objective(): Objective | null;
  target(): THREE.Vector3 | null;
  restore(s: unknown): void;
  started(): boolean;
  done(): boolean;
  blocksJump?(): boolean;
  /** True while the mission uses the number keys (so they don't switch characters). */
  capturesDigits?(): boolean;
  /** Mission temporarily takes over a shared interaction (e.g. 'hamdy' at the kiosk). */
  claims?(what: string): boolean;
  /** Mission moves the current character itself (riding a vehicle); Game skips walking controls. */
  controlsPlayer?(): boolean;
}

export interface RoomTheme { floor: number; wall: number; height?: number; signAr?: string; signEn?: string; signBg?: string }

/**
 * Base for missions that take place in an interior. Interiors are built far
 * outside town (x = origin.x) and reached through the location's door.
 */
export abstract class InteriorMission<S extends { stage: string }> implements MissionLike {
  abstract readonly id: string;
  abstract readonly owner: CharacterId;
  abstract readonly locationId: LocationId;
  abstract readonly title: string;
  state!: S;
  readonly npcs: NPC[] = [];
  protected exitPos: THREE.Vector3;

  constructor(protected host: MissionHost, protected origin: THREE.Vector3, protected w: number, protected d: number) {
    this.exitPos = new THREE.Vector3(origin.x, 0, origin.z + d / 2 - 1.2);
  }

  abstract fresh(): S;
  abstract objective(): Objective | null;
  abstract target(): THREE.Vector3 | null;
  abstract update(dt: number): void;
  /** Called the first time the owner walks in. */
  protected abstract onFirstEnter(): void;
  /** Rebuild visuals from state after a load. */
  protected sync() {}

  started() { return this.state.stage !== 'locked'; }
  done() { return this.state.stage === 'done'; }

  protected get owner_() { return this.host.char(this.owner); }
  protected get isOwner() { return this.host.current() === this.owner; }
  inside(c: Character = this.owner_) {
    return Math.abs(c.position.x - this.origin.x) < this.w / 2 && Math.abs(c.position.z - this.origin.z) < this.d / 2 + 0.5;
  }
  protected door() { return this.host.world.locations.find(l => l.id === this.locationId)!.door; }
  protected at(dx: number, dz: number) { return new THREE.Vector3(this.origin.x + dx, 0, this.origin.z + dz); }

  /** Walls with an exit gap in the south wall, floor, exit sign and the "go outside" interaction. */
  protected buildRoom(t: RoomTheme) {
    const { x, z } = this.origin, w = this.w, d = this.d, h = t.height ?? 6, W = this.host.world, s = this.host.scene;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: t.floor }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(x, 0.01, z); floor.receiveShadow = true; s.add(floor);
    W.solid(x, z - d / 2, w, 0.4, h, t.wall);
    W.solid(x - w / 2, z, 0.4, d, h, t.wall);
    W.solid(x + w / 2, z, 0.4, d, h, t.wall);
    W.solid(x - (w / 4 + 0.75), z + d / 2, w / 2 - 1.5, 0.4, h, t.wall);
    W.solid(x + (w / 4 + 0.75), z + d / 2, w / 2 - 1.5, 0.4, h, t.wall);
    W.solid(x, z + d / 2, 3, 0.4, 3.2, 0x4e342e); // solid so the camera can't slip out through the doorway
    const exit = makeSign('خروج', 'EXIT', '#27ae60', '#fff', 1.6, 0.6);
    exit.rotation.y = Math.PI; exit.position.set(x, 3.8, z + d / 2 - 0.25); s.add(exit);
    if (t.signAr) {
      const sign = makeSign(t.signAr, t.signEn ?? '', t.signBg ?? '#c0392b', '#fff', 4.4, 1.2);
      sign.position.set(x, h - 1.2, z - d / 2 + 0.25); s.add(sign);
    }
    this.host.interaction.add({
      position: () => this.exitPos, radius: 2, enabled: () => this.isOwner && this.inside(),
      prompt: () => 'اطلع برّه', action: () => this.exit(),
    });
  }

  protected npc(def: NPCDef) {
    const n = new NPC(def, this.host.scene);
    this.npcs.push(n);
    return n;
  }

  enter() {
    this.owner_.setState({ x: this.exitPos.x, y: 0, z: this.exitPos.z - 1, heading: Math.PI });
    this.host.snapCamera(0);
    this.host.play('door');
    if (this.state.stage === 'locked') this.onFirstEnter();
  }

  exit() {
    const d = this.door();
    this.owner_.setState({ x: d.x, y: 0, z: d.z + Math.sign(-d.z || 1) * 1.2, heading: Math.atan2(-d.x, -d.z) });
    this.host.snapCamera(Math.atan2(-d.x, -d.z) + Math.PI);
    this.host.play('door');
    this.host.save();
  }

  restore(s: unknown) {
    this.state = { ...this.fresh(), ...(s as Partial<S> | undefined) };
    this.sync();
  }

  /** Guide marker: the door while outside, otherwise whatever the subclass says. */
  protected outsideTarget(): THREE.Vector3 | null {
    if (!this.isOwner || this.done()) return null;
    return this.inside() ? null : this.door();
  }
}
