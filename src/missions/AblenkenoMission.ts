import * as THREE from 'three';
import { AB_ARRIVE, AB_IDLE, AB_SEATED, AB_SNACKS, AB_TICKETS, abKickedOut } from '../dialogue/ablenkenoScripts';
import { QuietMovie } from '../minigames/QuietMovie';
import type { NPC } from '../npc/NPC';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// Ablenkeno's cinema mission. Tickets -> snacks (Pepsi) -> seat with his date ->
// the "be quiet" minigame -> cut to black -> he's outside, kicked out.
// The reason is NEVER shown or explained (user's decision; see project memory).

type Stage = 'locked' | 'arrive' | 'tickets' | 'snacks' | 'seat' | 'done';
interface State { stage: Stage; quiet: boolean }

export class AblenkenoMission extends InteriorMission<State> {
  readonly id = 'cinema';
  readonly owner = 'Ablenkeno' as const;
  readonly locationId = 'cinema' as const;
  readonly title = 'فيلم في السينما';
  private cashier: NPC;
  private usher: NPC;
  private date: NPC;
  private counter: THREE.Vector3;
  private snackBar: THREE.Vector3;
  private seat: THREE.Vector3;
  private idle = 0;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(600, 0, 0), 26, 22);
    this.state = this.fresh();
    this.buildRoom({ floor: 0x4a2c5e, wall: 0x2d1b3d, signAr: 'قاعة ٣', signEn: 'SCREEN 3', signBg: '#6c3483' });
    const s = host.scene, W = host.world, o = this.origin;
    this.counter = this.at(-8, 7.2);
    this.snackBar = this.at(8, 7.2);
    this.seat = this.at(0.6, -2);

    // lobby: ticket counter + snack bar near the entrance
    W.solid(o.x - 8, o.z + 6, 4, 1, 1.1, 0xf1c40f);
    W.solid(o.x + 8, o.z + 6, 4, 1, 1.1, 0xe74c3c);
    const t1 = makeSign('تذاكر', 'TICKETS', '#f39c12', '#fff', 2.2, 0.7); t1.rotation.y = Math.PI; t1.position.set(o.x - 8, 2.6, o.z + 5.4); s.add(t1);
    const t2 = makeSign('فشار وبيبسي', 'SNACKS', '#c0392b', '#fff', 2.6, 0.7); t2.rotation.y = Math.PI; t2.position.set(o.x + 8, 2.6, o.z + 5.4); s.add(t2);
    for (let i = 0; i < 5; i++) { // stacked cola cans on the snack bar (Ablenkeno-proofing)
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), new THREE.MeshLambertMaterial({ color: 0x1f4fbf }));
      can.position.set(o.x + 6.6 + i * 0.25, 1.2, o.z + 6); s.add(can);
    }
    // a rope barrier between the lobby and the screening room
    for (const dx of [-9, -5, 5, 9]) W.decor(o.x + dx, o.z + 3.5, 0.12, 0.12, 0.9, 0xd4af37);
    W.decor(o.x - 7, o.z + 3.5, 4, 0.05, 0.05, 0xc0392b, 0.8);
    W.decor(o.x + 7, o.z + 3.5, 4, 0.05, 0.05, 0xc0392b, 0.8);

    // the screen, glowing
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ color: 0xe8eefc }));
    screen.position.set(o.x, 3.4, o.z - 10.7); s.add(screen);
    // rows of red seats (row G is the marked one)
    for (let r = 0; r < 3; r++) for (let c = -5; c <= 5; c++) {
      const x = o.x + c * 1.2, z = o.z - 4 + r * 2;
      const mine = r === 1 && (c === 0 || c === 1);
      W.solid(x, z, 1, 0.9, 0.55, mine ? 0xf1c40f : 0xa93226);
      W.decor(x, z + 0.42, 1, 0.12, 1.1, mine ? 0xd4ac0d : 0x922b21);
    }

    const npcLook = (shirt: number, seed: number, extra = {}) => ({ shirt, pants: 0x1c1c1f, skin: 0xc68a5e, hair: 0x1a120c, height: 1, width: 1, npc: { seed, hairStyle: 'short' as const }, ...extra });
    this.cashier = this.npc({ name: 'cashier', look: npcLook(0x8e44ad, 120), position: [o.x - 8, o.z + 5] });
    this.usher = this.npc({ name: 'usher', look: npcLook(0x111111, 121, { width: 1.3, height: 1.08, npc: { seed: 121, hairStyle: 'bald', beard: true } }), position: [o.x + 3, o.z + 2.5] });
    this.date = this.npc({ name: 'date', look: { shirt: 0xe84393, pants: 0x2d3436, skin: 0xd8a888, hair: 0x2a1810, height: 0.95, width: 0.95, npc: { seed: 122, hairStyle: 'long' } }, position: [o.x - 1.5, o.z + 8] });
    for (const [dx, dz, seed] of [[-3.6, -4, 123], [4.8, -2, 124], [-6, -2, 125]] as const) {
      const n = this.npc({ name: 'viewer', look: npcLook([0x27ae60, 0x2980b9, 0xd35400][seed % 3], seed), position: [o.x + dx, o.z + dz + 0.1] }); n.heading = Math.PI;
    }

    const add = host.interaction.add.bind(host.interaction);
    add({ position: () => this.counter, radius: 2.2, enabled: () => this.isOwner && this.state.stage === 'tickets', prompt: () => 'اقطع تذكرتين 🎟️', action: () => this.step(AB_TICKETS, 'snacks', this.cashier.position) });
    add({ position: () => this.snackBar, radius: 2.2, enabled: () => this.isOwner && this.state.stage === 'snacks', prompt: () => 'فشار و… بيبسي 🥤', action: () => this.step(AB_SNACKS, 'seat', this.snackBar, () => this.host.setStatus('Ablenkeno', 100)) });
    add({ position: () => this.seat, radius: 1.5, enabled: () => this.isOwner && this.state.stage === 'seat', prompt: () => 'اقعد في كرسيك (صف G)', action: () => this.watch() });
    add({ position: () => this.usher.position, radius: 2.4, enabled: () => this.isOwner && this.inside() && this.state.stage !== 'arrive', prompt: () => 'اتكلم مع الأمن',
      action: () => host.converse(AB_IDLE[this.idle++ % AB_IDLE.length], this.usher.position) });
  }

  fresh(): State { return { stage: 'locked', quiet: false }; }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse(AB_ARRIVE, this.date.position).then(() => { this.state.stage = 'tickets'; this.host.save(); });
  }

  private async step(script: typeof AB_TICKETS, next: Stage, at: THREE.Vector3, after?: () => void) {
    await this.host.converse(script, at);
    this.state.stage = next; after?.();
    this.host.save();
  }

  private async watch() {
    // seat him and his date, face the screen
    this.owner_.setState({ x: this.seat.x - 0.6, y: 0.55, z: this.seat.z - 0.1, heading: Math.PI });
    this.date.position.set(this.seat.x + 0.6, 0.55, this.seat.z - 0.1); this.date.heading = Math.PI;
    await this.host.converse(AB_SEATED, null);
    const r = await new QuietMovie(() => this.host.play('blip')).open();
    this.state.quiet = r.quiet;
    // cut away: straight outside the cinema door. What happened stays inside.
    const d = this.door();
    this.owner_.setState({ x: d.x - 0.8, y: 0, z: d.z - 1.6, heading: 0 });
    this.date.position.set(this.origin.x - 1.5, 0, this.origin.z + 8);
    this.host.snapCamera(Math.PI);
    await this.host.converse(abKickedOut(r.quiet), null);
    this.state.stage = 'done';
    this.host.addFlag(r.quiet ? 'ablenkeno_quiet_kicked' : 'ablenkeno_loud_kicked');
    this.host.play('success');
    this.host.toast('مهمة Ablenkeno خلصت! 🎬 (اتطرد… ماتسألش ليه)', 3.2);
    this.host.save();
  }

  update(_dt: number) {}

  target() {
    const out = this.outsideTarget();
    if (out || !this.isOwner || !this.inside()) return out;
    return ({ tickets: this.counter, snacks: this.snackBar, seat: this.seat } as Partial<Record<Stage, THREE.Vector3>>)[this.state.stage] ?? null;
  }

  objective(): Objective | null {
    const s = this.state.stage;
    if (s === 'locked' || s === 'done') return null;
    const order: Stage[] = ['tickets', 'snacks', 'seat'];
    const at = order.indexOf(s);
    return {
      title: 'فيلم في السينما (المرة دي غير… إن شاء الله)',
      items: [
        { label: 'اقطع التذاكر', done: at > 0 },
        { label: 'هات فشار وبيبسي', done: at > 1 },
        { label: 'اقعد واتفرج من غير ما تتطرد', done: false },
      ],
    };
  }
}

export const ablenkenoMission = (h: MissionHost) => new AblenkenoMission(h);
