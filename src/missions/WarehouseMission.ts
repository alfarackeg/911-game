import * as THREE from 'three';
import type { Character } from '../characters/Character';
import type { CharacterId } from '../characters/characterData';
import type { NasrModel } from '../characters/models/NasrModel';
import type { SoundId } from '../audio/Audio';
import type { Script } from '../dialogue/Dialogue';
import { NPC as NPC_NAMES } from '../dialogue/scripts';
import { WH_ARRIVE, WH_BEAM_LINES, WH_LATE_CALL, WH_MEASURED, WH_RAGAB_INTERRUPT, whInspection } from '../dialogue/warehouseScripts';
import type { Interaction } from '../interaction/Interaction';
import { NPC } from '../npc/NPC';
import { makeSign, type World } from '../world/World';

// Stage 3: Nasr's first job. A real warehouse interior (built far from town and
// reached through the warehouse door) with a playable rack install:
// measure the two floor marks -> carry 2 upright frames onto them -> install
// 3 pairs of beams -> the manager inspects ("move it one centimetre").

export type WhStage = 'locked' | 'arrive' | 'measure' | 'uprights' | 'beams' | 'inspect' | 'done';
type Part = 'upright' | 'beam';
export interface WhState {
  stage: WhStage;
  measured: [boolean, boolean];
  placed: [boolean, boolean];
  beams: number;
  time: number;          // seconds left before the afternoon prayer
  lateCalled: boolean;
  ragabDone: boolean;
}

export interface MissionHost {
  scene: THREE.Scene;
  world: World;
  interaction: Interaction;
  current(): CharacterId;
  nasr(): Character;
  converse(script: Script, partner: THREE.Vector3 | null): Promise<void>;
  toast(text: string, seconds?: number): void;
  play(id: SoundId): void;
  snapCamera(yaw: number): void;
  adjustStatus(id: CharacterId, delta: number): void;
  save(): void;
  busy(): boolean;
  hasFlag(f: string): boolean;
}

const X0 = 200, Z0 = 0;                 // interior origin, far outside town
const W = 28, D = 20;
const MARKS = [new THREE.Vector3(X0 - 1.4, 0, Z0 - 4), new THREE.Vector3(X0 + 1.4, 0, Z0 - 4)];
const PILE = new THREE.Vector3(X0 + 8, 0, Z0 + 4);
const FRAME = new THREE.Vector3(X0, 0, Z0 - 4);
const EXIT = new THREE.Vector3(X0, 0, Z0 + D / 2 - 1.2);
const BEAM_LEVELS = [0.7, 1.6, 2.5];
const TIME_LIMIT = 300;

const C = { upright: 0x2c62a8, beam: 0xe67e22, tape: 0xffd32a, floor: 0x9a9a95, wall: 0xb8bcc0, box: 0xb7893f };

function uprightFrame() {
  const g = new THREE.Group();
  const post = (z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 0.12), new THREE.MeshLambertMaterial({ color: C.upright })); m.position.set(0, 1.6, z); m.castShadow = true; return m; };
  g.add(post(-0.5), post(0.5));
  for (let i = 0; i < 4; i++) { // diagonal bracing
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), new THREE.MeshLambertMaterial({ color: 0x24508a }));
    br.position.set(0, 0.45 + i * 0.75, 0); br.rotation.x = i % 2 ? 0.75 : -0.75; g.add(br);
  }
  return g;
}
function beamPair() {
  const g = new THREE.Group();
  for (const z of [-0.5, 0.5]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.08), new THREE.MeshLambertMaterial({ color: C.beam }));
    b.position.z = z; b.castShadow = true; g.add(b);
  }
  return g;
}

export class WarehouseMission {
  state: WhState = WarehouseMission.fresh();
  readonly npcs: NPC[] = [];
  private carrying: Part | null = null;
  private carryMesh: THREE.Object3D | null = null;
  private built = new THREE.Group();     // parts placed so far (rebuilt from state)
  private tapeLine: THREE.Mesh;
  private ambience = 3;
  private lineIndex = 0;
  private manager: NPC;
  private ragab: NPC;
  private wasInside = false;

  static fresh(): WhState {
    return { stage: 'locked', measured: [false, false], placed: [false, false], beams: 0, time: TIME_LIMIT, lateCalled: false, ragabDone: false };
  }

  constructor(private host: MissionHost) {
    this.buildInterior();
    host.scene.add(this.built);
    this.tapeLine = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.02, 0.06), new THREE.MeshBasicMaterial({ color: C.tape }));
    this.tapeLine.position.set(FRAME.x, 0.05, FRAME.z + 0.9); host.scene.add(this.tapeLine);
    const look = (shirt: number, extra = {}) => ({ shirt, pants: 0x2d3436, skin: 0xc68a5e, hair: 0x1b130e, height: 1, width: 1.15, ...extra });
    this.manager = new NPC({ name: 'manager', look: look(0x2c3e50, { width: 1.3 }), position: [X0 - 5, Z0 + 2] }, host.scene);
    this.ragab = new NPC({ name: 'ragab', look: look(0x7f8c8d, { hair: 0x9e9e9e }), position: [X0 + 9, Z0 - 6] }, host.scene);
    this.npcs.push(this.manager, this.ragab);
    this.registerInteractions();
    this.sync();
  }

  // ------------------------------------------------------------ building
  private buildInterior() {
    const w = this.host.world, s = this.host.scene;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: C.floor }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(X0, 0.01, Z0); floor.receiveShadow = true; s.add(floor);
    // painted aisle lines
    for (const x of [-5, 5]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, D - 2), new THREE.MeshBasicMaterial({ color: 0xf1c40f })); l.rotation.x = -Math.PI / 2; l.position.set(X0 + x, 0.02, Z0); s.add(l); }
    // walls (with a gap in the south wall for the exit door)
    w.solid(X0, Z0 - D / 2, W, 0.4, 7, C.wall);
    w.solid(X0 - W / 2, Z0, 0.4, D, 7, C.wall);
    w.solid(X0 + W / 2, Z0, 0.4, D, 7, C.wall);
    w.solid(X0 - 7.75, Z0 + D / 2, W / 2 - 1.5, 0.4, 7, C.wall);
    w.solid(X0 + 7.75, Z0 + D / 2, W / 2 - 1.5, 0.4, 7, C.wall);
    w.decor(X0, Z0 + D / 2, 3, 0.4, 3.4, 0x4e342e);
    const exitSign = makeSign('خروج', 'EXIT', '#27ae60', '#fff', 1.6, 0.6);
    exitSign.rotation.y = Math.PI; exitSign.position.set(X0, 4.2, Z0 + D / 2 - 0.25); s.add(exitSign);
    const boss = makeSign('ممنوع الشاي في المخزن', 'NO TEA IN THE WAREHOUSE', '#c0392b', '#fff', 4, 1.2);
    boss.position.set(X0, 4.6, Z0 - D / 2 + 0.25); s.add(boss);

    // existing racks along the walls (finished work, full of boxes)
    for (const zr of [-8.2, 8.2 - 0.001]) for (let i = 0; i < 4; i++) {
      if (zr > 0 && i > 1) continue; // leave the door area clear
      const x = X0 - 11 + i * 3;
      for (const dz of [-0.5, 0.5]) for (const dx of [-1.4, 1.4]) w.decor(x + dx, zr + dz, 0.12, 0.12, 3.2, C.upright);
      for (const y of BEAM_LEVELS) for (const dz of [-0.5, 0.5]) w.decor(x, zr + dz, 2.8, 0.08, 0.14, C.beam, y);
      for (const y of BEAM_LEVELS) for (const dx of [-0.7, 0.7]) w.decor(x + dx, zr, 0.9, 0.8, 0.6, C.box, y + 0.07);
      this.host.world.colliders.push({ minX: x - 1.5, maxX: x + 1.5, minZ: zr - 0.6, maxZ: zr + 0.6, top: 3.2 });
    }
    // a forklift that nobody knows how to drive
    w.solid(X0 + 10, Z0 + 7, 1.6, 2.6, 1.4, 0xf39c12);
    w.decor(X0 + 10, Z0 + 5.6, 1.2, 0.2, 2.8, 0x333333);
    // the parts pile
    for (let i = 0; i < 4; i++) w.decor(PILE.x - 0.4 + i * 0.25, PILE.z, 0.14, 3.2, 0.14, C.upright, 0.07 + (i % 2) * 0.14);
    for (let i = 0; i < 6; i++) w.decor(PILE.x + 1.6, PILE.z - 1 + i * 0.12, 2.8, 0.08, 0.14, C.beam, 0.07 + (i % 3) * 0.15);
    // floor marks (yellow X) for the new rack
    for (const m of MARKS) for (const r of [0.7, -0.7]) {
      const x = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: C.tape }));
      x.rotation.set(-Math.PI / 2, 0, r); x.position.set(m.x, 0.03, m.z); s.add(x);
    }
    // Ragab's tea glass (on the floor, of course)
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 8), new THREE.MeshLambertMaterial({ color: 0xc0392b }));
    tea.position.set(X0 + 8.4, 0.07, Z0 - 5.4); s.add(tea);
  }

  /** Rebuild placed parts from state (also used after loading a save). */
  private sync() {
    this.built.clear();
    this.state.placed.forEach((p, i) => { if (p) { const f = uprightFrame(); f.position.copy(MARKS[i]); this.built.add(f); } });
    for (let i = 0; i < this.state.beams; i++) { const b = beamPair(); b.position.set(FRAME.x, BEAM_LEVELS[i], FRAME.z); this.built.add(b); }
    if (this.state.stage === 'done') { // the payoff: it's actually holding boxes now
      for (const y of BEAM_LEVELS) for (const dx of [-0.7, 0.7]) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.8), new THREE.MeshLambertMaterial({ color: C.box }));
        box.position.set(FRAME.x + dx, y + 0.37, FRAME.z); box.castShadow = true; this.built.add(box);
      }
    }
    this.tapeLine.visible = this.state.measured[0] && this.state.measured[1];
  }

  // ------------------------------------------------------------ helpers
  private get isNasr() { return this.host.current() === 'Nasr'; }
  inside(c: Character) { return Math.abs(c.position.x - X0) < W / 2 && Math.abs(c.position.z - Z0) < D / 2 + 0.5; }
  isCarrying() { return !!this.carrying; }
  get active() { return this.state.stage !== 'locked' && this.state.stage !== 'done'; }

  private hat(on: boolean) { (this.host.nasr().model as NasrModel).wearHardHat?.(on); }

  private pick(part: Part) {
    this.carrying = part;
    const mesh = part === 'upright' ? uprightFrame() : beamPair();
    if (part === 'upright') { mesh.rotation.set(0, 0, Math.PI / 2); mesh.scale.setScalar(0.7); mesh.position.set(0.8, 1.15, 0); }
    else { mesh.scale.set(0.7, 1, 0.5); mesh.position.set(0, 0.9, 0.45); }
    this.carryMesh = mesh;
    this.host.nasr().model.group.add(mesh);
    this.host.nasr().speedMul = 0.55;
    this.host.play('clank');
    this.host.toast(part === 'upright' ? 'شايل عمود… تقيل يا جدعان' : 'شايل عارضتين', 1.6);
  }

  private drop() {
    if (this.carryMesh) this.carryMesh.parent?.remove(this.carryMesh);
    this.carryMesh = null; this.carrying = null;
    this.host.nasr().speedMul = 1;
  }

  // ------------------------------------------------------------ flow
  enter() {
    const n = this.host.nasr();
    n.setState({ x: EXIT.x, y: 0, z: EXIT.z - 1, heading: Math.PI });
    this.host.snapCamera(0);
    this.host.play('door');
    this.hat(true);
    if (this.state.stage === 'locked') {
      this.state.stage = 'arrive';
      this.host.converse(WH_ARRIVE, this.manager.position).then(() => { this.state.stage = 'measure'; this.host.save(); });
    }
  }

  exit() {
    if (this.carrying) { this.host.toast('سيب اللي في إيدك الأول', 1.6); return; }
    const door = this.host.world.locations.find(l => l.id === 'warehouse')!.door;
    this.host.nasr().setState({ x: door.x, y: 0, z: door.z + 1.2, heading: 0 });
    this.host.snapCamera(Math.PI);
    this.host.play('door');
    this.hat(false);
    this.host.save();
  }

  private registerInteractions() {
    const add = this.host.interaction.add.bind(this.host.interaction);
    const n = () => this.host.nasr();
    add({ position: () => EXIT, radius: 2, enabled: () => this.isNasr && this.inside(n()), prompt: () => 'اطلع برّه', action: () => this.exit() });

    MARKS.forEach((m, i) => add({
      position: () => m, radius: 1.3,
      enabled: () => this.isNasr && ((this.state.stage === 'measure' && !this.state.measured[i]) || (this.state.stage === 'uprights' && this.carrying === 'upright' && !this.state.placed[i])),
      prompt: () => this.state.stage === 'measure' ? 'قيس هنا 📏' : 'حط العمود هنا',
      action: () => this.state.stage === 'measure' ? this.measure(i) : this.placeUpright(i),
    }));
    add({
      position: () => PILE, radius: 2.2,
      enabled: () => this.isNasr && !this.carrying && ((this.state.stage === 'uprights' && this.state.placed.includes(false)) || (this.state.stage === 'beams' && this.state.beams < 3)),
      prompt: () => this.state.stage === 'uprights' ? 'شيل عمود' : 'شيل عارضتين',
      action: () => this.pick(this.state.stage === 'uprights' ? 'upright' : 'beam'),
    });
    add({
      position: () => FRAME, radius: 1.8,
      enabled: () => this.isNasr && this.state.stage === 'beams' && this.carrying === 'beam',
      prompt: () => `ركّب العوارض (${this.state.beams + 1}/3)`,
      action: () => this.installBeam(),
    });
    add({
      position: () => this.manager.position, radius: 2.4, enabled: () => this.inside(n()),
      prompt: () => this.state.stage === 'inspect' ? 'نادي المدير يشوف الرف' : 'اتكلم مع المدير',
      action: () => this.talkManager(),
    });
    add({
      position: () => this.ragab.position, radius: 2.4, enabled: () => this.inside(n()),
      prompt: () => 'اتكلم مع عم رجب',
      action: () => this.host.converse(RAGAB_IDLE[Math.floor(Math.random() * RAGAB_IDLE.length)], this.ragab.position),
    });
  }

  private measure(i: number) {
    this.state.measured[i] = true;
    this.host.nasr().model.playInteract();
    this.host.play('tape');
    this.host.toast(i === 0 ? '📏 ٢٤٠ سم' : '📏 ٢٤١ سم؟!', 1.8);
    if (this.state.measured.every(Boolean)) {
      this.sync();
      this.host.converse(WH_MEASURED, null).then(() => { this.state.stage = 'uprights'; this.host.adjustStatus('Nasr', -5); this.host.save(); });
    }
  }

  private placeUpright(i: number) {
    this.drop();
    this.state.placed[i] = true;
    this.host.play('clank');
    this.sync();
    if (this.state.placed.every(Boolean)) {
      this.state.stage = 'beams';
      if (!this.state.ragabDone) {
        this.state.ragabDone = true;
        this.host.converse(WH_RAGAB_INTERRUPT, this.ragab.position).then(() => { this.host.adjustStatus('Nasr', -8); this.host.save(); });
      }
    }
  }

  private installBeam() {
    this.drop();
    this.state.beams++;
    this.host.play('clank');
    this.sync();
    this.host.toast(WH_BEAM_LINES[this.lineIndex++ % WH_BEAM_LINES.length], 2.2);
    if (this.state.beams >= 3) { this.state.stage = 'inspect'; this.host.toast('الرف واقف! نادي المدير يشوفه', 2.4); }
    this.host.save();
  }

  private async talkManager() {
    if (!this.isNasr) return this.host.converse([{ speaker: NPC_NAMES.manager, text: 'إنت مين؟ أنا عايز Nasr.' }], this.manager.position);
    if (this.state.stage !== 'inspect') {
      const hint: Record<string, string> = {
        measure: 'قيس العلامتين اللي على الأرض الأول. بالمتر، مش بعينك.',
        uprights: 'العواميد عند الكومة اللي هناك. شيلهم وحطهم على العلامات.',
        beams: 'العوارض. تلاتة أدوار. يلا، العصر قرب.',
        done: 'شغل حلو يا Nasr. روّح ارتاح… لحد بكرة الصبح.',
      };
      return this.host.converse([{ speaker: NPC_NAMES.manager, text: hint[this.state.stage] ?? 'يلا يا Nasr.' }], this.manager.position);
    }
    const onTime = this.state.time > 0;
    await this.host.converse(whInspection(onTime), this.manager.position);
    const h = this.host;
    this.host.adjustStatus('Nasr', h.hasFlag('wh_faked') ? +10 : h.hasFlag('wh_argued') ? -10 : -20);
    this.state.stage = 'done';
    this.sync();
    this.host.play('success');
    this.host.toast(onTime ? 'مهمة المخزن خلصت! 🏗️' : 'خلصت… بس متأخر 😅', 3);
    this.host.save();
  }

  // ------------------------------------------------------------ per frame
  update(dt: number) {
    const n = this.host.nasr();
    const inside = this.inside(n);
    if (inside !== this.wasInside) { this.hat(inside); this.wasInside = inside; }

    const counting = inside && this.isNasr && ['measure', 'uprights', 'beams'].includes(this.state.stage) && !this.host.busy();
    if (counting) {
      this.state.time = Math.max(0, this.state.time - dt);
      if (this.state.time === 0 && !this.state.lateCalled) {
        this.state.lateCalled = true;
        this.host.converse(WH_LATE_CALL, null).then(() => this.host.adjustStatus('Nasr', -10));
      }
    }
    if (inside && this.isNasr && (this.ambience -= dt) <= 0) { this.ambience = 4 + Math.random() * 6; this.host.play('clank'); }
  }

  /** Where the yellow guide marker should float. */
  target(): THREE.Vector3 | null {
    if (!this.isNasr) return null;
    const s = this.state;
    if (s.stage === 'locked') return this.host.world.locations.find(l => l.id === 'warehouse')!.door;
    if (!this.inside(this.host.nasr())) return s.stage === 'done' ? null : this.host.world.locations.find(l => l.id === 'warehouse')!.door;
    if (s.stage === 'measure') return MARKS[s.measured[0] ? 1 : 0];
    if (s.stage === 'uprights') return this.carrying ? MARKS[s.placed[0] ? 1 : 0] : PILE;
    if (s.stage === 'beams') return this.carrying ? FRAME : PILE;
    if (s.stage === 'inspect') return this.manager.position;
    return null;
  }

  objective(): { title: string; items: { label: string; done: boolean }[] } | null {
    const s = this.state;
    if (s.stage === 'done') return { title: 'مهمة المخزن خلصت ✔', items: [{ label: 'الجاية: باقي الشلة (قريبًا)', done: false }] };
    if (s.stage === 'locked') return { title: 'المهمة الجاية: مخزن Nasr', items: [{ label: 'روح المخزن بـ Nasr (F للتبديل)', done: false }] };
    const t = Math.ceil(s.time), clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    return {
      title: `ركّب الرف قبل العصر ⏱ ${clock}`,
      items: [
        { label: `قيس العلامتين (${s.measured.filter(Boolean).length}/2)`, done: s.measured.every(Boolean) },
        { label: `العواميد (${s.placed.filter(Boolean).length}/2)`, done: s.placed.every(Boolean) },
        { label: `العوارض (${s.beams}/3)`, done: s.beams >= 3 },
        { label: 'المدير يشوف الرف', done: false },
      ],
    };
  }

  restore(s: WhState | undefined) {
    this.drop();
    this.state = s ? { ...WarehouseMission.fresh(), ...s } : WarehouseMission.fresh();
    if (this.state.stage === 'arrive') this.state.stage = 'measure';
    this.sync();
    this.wasInside = !this.inside(this.host.nasr()); // force the hard hat to update
  }
}

const RAGAB_IDLE: Script[] = [
  [{ speaker: NPC_NAMES.ragab, text: 'أنا هنا من ٢٥ سنة. ولا مرة ركّبت رف صح. بس محدش اشتكى.' }],
  [{ speaker: NPC_NAMES.ragab, text: 'متقلقش من المدير. هو بيقول سنتي لكل حاجة. حتى الشاي.' }],
  [{ speaker: NPC_NAMES.ragab, text: 'عايز مساعدة؟ … طب خلاص، أنا هتفرج وأشجعك.', expression: 'happy' }],
];
