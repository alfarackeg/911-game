import * as THREE from 'three';
import type { Script } from '../dialogue/Dialogue';
import { NPC } from '../npc/NPC';
import type { MissionHost, MissionLike, Objective } from './Mission';

// Abdo ("عابادو"): pharmacy deliveries in التجمع on his electric motorbike.
// The battery drains as you ride; swap it at the swap stations. When it dies he
// has to push the bike (slow). And he never stops saying it's about to die.

type Stage = 'locked' | 'deliver' | 'return' | 'done';
interface State { stage: Stage; delivered: boolean[]; deaths: number; swaps: number }

const PHARMACIST = 'الدكتور الصيدلي';
const DROPS = [
  { at: new THREE.Vector3(12, 0, -29.4), who: 'زبونة (طلب ١)', line: 'أخيرًا! ده طلب امبارح على فكرة.', reply: 'البطارية كانت هتفصل يا حاجة.' },
  { at: new THREE.Vector3(-34, 0, 14.6), who: 'زبون (طلب ٢)', line: 'إنت جاي بالموتوسيكل ده؟ ده صوته واطي أوي.', reply: 'كهربا يا باشا. صديق للبيئة… وعدو ليا.' },
  { at: new THREE.Vector3(64, 0, -35.2), who: 'زبون (طلب ٣)', line: 'معاك فكة ٢٠٠؟', reply: 'معايا ١٢٪ بطارية بس.' },
];
const BARKS = ['البطارية هتفصل…', 'حاسس إنها هتفصل دلوقتي.', 'لو فصلت هنا هزقّه لحد التجمع.', 'يا رب ما تفصل… يا رب.'];
const DRAIN = 0.55; // battery % per metre

export class AbdoMission implements MissionLike {
  readonly id = 'delivery';
  readonly owner = 'Abdo' as const;
  readonly locationId = 'pharmacy' as const;
  readonly title = 'ديليفري الأجزخانة';
  readonly npcs: NPC[] = [];
  state: State = this.fresh();
  private last = new THREE.Vector3();
  private bark = 8;
  private pharmacist: NPC;
  private scooter: THREE.Group;

  constructor(private host: MissionHost) {
    const door = host.world.locations.find(l => l.id === 'pharmacy')!.door;
    this.pharmacist = new NPC({ name: 'pharmacist', look: { shirt: 0xffffff, pants: 0x2d3436, skin: 0xd1a07a, hair: 0x2a1d14, height: 1, width: 1.05, npc: { seed: 90, hairStyle: 'short', glasses: true } }, position: [door.x + 2.4, door.z] }, host.scene);
    this.npcs.push(this.pharmacist);
    DROPS.forEach((d, i) => {
      const n = new NPC({ name: 'customer', look: { shirt: [0xe84393, 0x0984e3, 0x6ab04c][i], pants: 0x3d3d3d, skin: 0xc68a5e, hair: 0x1c1410, height: 1, width: 1, npc: { seed: 91 + i, hairStyle: (['long', 'grey', 'short'] as const)[i] } }, position: [d.at.x + 1.2, d.at.z] }, host.scene);
      this.npcs.push(n);
      host.interaction.add({
        position: () => d.at, radius: 2.4, enabled: () => this.mine && this.state.stage === 'deliver' && !this.state.delivered[i],
        prompt: () => 'سلّم الطلب 💊', action: () => this.drop(i),
      });
    });
    for (const st of host.world.swapStations) host.interaction.add({
      position: () => st, radius: 2.2, enabled: () => this.mine && (this.state.stage === 'deliver' || this.state.stage === 'return'),
      prompt: () => 'بدّل البطارية ⚡', action: () => this.swap(),
    });
    this.scooter = this.buildScooter();
  }

  fresh(): State { return { stage: 'locked', delivered: [false, false, false], deaths: 0, swaps: 0 }; }
  private get mine() { return this.host.current() === this.owner; }
  started() { return this.state.stage !== 'locked'; }
  done() { return this.state.stage === 'done'; }
  blocksJump() { return this.riding; }
  private get riding() { return this.state.stage === 'deliver' || this.state.stage === 'return'; }

  private buildScooter() {
    const g = new THREE.Group(); g.name = 'scooter';
    const m = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); mesh.position.set(x, y, z); mesh.castShadow = true; g.add(mesh); return mesh; };
    m(new THREE.BoxGeometry(0.45, 0.12, 1.3), 0x2f3640, 0, 0.32, 0);
    m(new THREE.BoxGeometry(0.4, 0.3, 0.5), 0x44bd32, 0, 0.5, -0.35);          // the famous battery
    m(new THREE.BoxGeometry(0.42, 0.12, 0.6), 0x111111, 0, 0.68, -0.3);         // seat
    m(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), 0x7f8fa6, 0, 0.75, 0.62).rotation.x = -0.25;
    m(new THREE.BoxGeometry(0.7, 0.05, 0.05), 0x2f3640, 0, 1.18, 0.72);
    const box = m(new THREE.BoxGeometry(0.55, 0.5, 0.5), 0xe84118, 0, 1.05, -0.85); // delivery box
    box.name = 'box';
    for (const z of [-0.55, 0.6]) { const w = m(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), 0x111111, 0, 0.24, z); w.rotation.z = Math.PI / 2; }
    return g;
  }

  private mount(on: boolean) {
    const c = this.host.char(this.owner);
    if (on && !this.scooter.parent) c.model.group.add(this.scooter);
    if (!on) this.scooter.parent?.remove(this.scooter);
    const alive = this.host.status(this.owner) > 0;
    c.model.pose = on && alive ? 'ride' : 'none';
    c.speedMul = on ? (alive ? 2.1 : 0.55) : 1;
    // body sits on the seat while riding; pushing walks beside it
    this.scooter.position.set(on && alive ? 0 : -0.55, 0, 0);
  }

  enter() {
    const s = this.state;
    if (s.stage === 'locked') {
      this.host.converse([
        { speaker: PHARMACIST, text: 'عابادو! ٣ طلبات مستعجلة. العناوين على الموبايل.' },
        { speaker: 'Abdo', text: 'حاضر يا دكتور. بس البطارية…' },
        { speaker: PHARMACIST, text: 'هتفصل. عارف. إنت بتقولها من أول يوم شغل.' },
        { speaker: 'Abdo', text: 'ما هي فعلًا بتفصل!', expression: 'annoyed' },
        { speaker: '', text: 'وصّل الـ٣ طلبات وارجع. البطارية بتخلص وإنت سايق: بدّلها في محطات التبديل ⚡. لو فصلت هتزق الموتوسيكل.' },
      ], this.pharmacist.position).then(() => { s.stage = 'deliver'; this.last.copy(this.host.char(this.owner).position); this.mount(true); this.host.save(); });
      return;
    }
    if (s.stage === 'return') {
      this.mount(false);
      const died = s.deaths > 0;
      this.host.converse([
        { speaker: PHARMACIST, text: 'وصّلت الـ٣؟ في الوقت ده؟ برافو يا عابادو.', expression: 'happy' },
        { speaker: 'Abdo', text: died ? `البطارية فصلت ${s.deaths} مرة. أنا قلتلكم.` : 'البطارية ما فصلتش ولا مرة… أنا مش مصدّق.', expression: died ? 'annoyed' : 'shocked' },
        { speaker: PHARMACIST, text: 'طب فيه ٤ طلبات تانيين.' },
        { speaker: 'Abdo', text: 'البطارية هتفصل.' },
      ] as Script, this.pharmacist.position).then(() => {
        s.stage = 'done';
        this.host.addFlag(died ? 'abdo_pushed' : 'abdo_never_died');
        this.host.play('success');
        this.host.toast('مهمة عبدو خلصت! 🛵⚡', 2.6);
        this.host.save();
      });
      return;
    }
    if (s.stage === 'deliver') this.host.toast(`لسه ${s.delivered.filter(d => !d).length} طلبات`, 1.6);
  }

  private drop(i: number) {
    const d = DROPS[i];
    this.state.delivered[i] = true;
    this.host.play('interact');
    this.host.converse([{ speaker: d.who, text: d.line }, { speaker: 'Abdo', text: d.reply }], d.at).then(() => {
      if (this.state.delivered.every(Boolean)) { this.state.stage = 'return'; this.host.toast('ارجع الأجزخانة', 2); }
      this.host.save();
    });
  }

  private swap() {
    this.state.swaps++;
    this.host.setStatus(this.owner, 100);
    this.host.play('clank');
    this.host.toast('⚡ بطارية مشحونة ١٠٠٪… "هتفصل برضه"', 2);
    this.mount(true);
  }

  update(dt: number) {
    const c = this.host.char(this.owner);
    if (!this.riding) return;
    if (!this.mine) { this.last.copy(c.position); return; }
    if (!this.scooter.parent) this.mount(true);
    const moved = Math.hypot(c.position.x - this.last.x, c.position.z - this.last.z);
    this.last.copy(c.position);
    const before = this.host.status(this.owner);
    if (before > 0 && moved < 3) {
      this.host.adjustStatus(this.owner, -moved * DRAIN);
      if (this.host.status(this.owner) <= 0) {
        this.state.deaths++;
        this.host.play('fail');
        this.host.toast('🪫 البطارية فصلت!!! (زي ما قال بالظبط)', 2.6);
        this.mount(true);
      }
    }
    if ((this.bark -= dt) <= 0 && !this.host.busy()) {
      this.bark = 10 + Math.random() * 8;
      this.host.toast(`عبدو: ${BARKS[Math.floor(Math.random() * BARKS.length)]}`, 2);
    }
  }

  target() {
    if (!this.mine) return null;
    const s = this.state;
    if (s.stage === 'locked' || s.stage === 'return') return this.host.world.locations.find(l => l.id === 'pharmacy')!.door;
    if (s.stage !== 'deliver') return null;
    if (this.host.status(this.owner) < 25) { // nearest swap station
      const p = this.host.char(this.owner).position;
      return [...this.host.world.swapStations].sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0];
    }
    const i = s.delivered.indexOf(false);
    return i >= 0 ? DROPS[i].at : null;
  }

  objective(): Objective | null {
    const s = this.state;
    if (!this.riding) return null;
    const b = Math.round(this.host.status(this.owner));
    return {
      title: `🛵 ديليفري · البطارية ${b}٪ ${b <= 0 ? '(بتزق)' : b < 25 ? '⚠️' : ''}`,
      items: [
        ...DROPS.map((d, i) => ({ label: d.who, done: s.delivered[i] })),
        { label: 'ارجع الأجزخانة في التجمع', done: false },
      ],
    };
  }

  restore(raw: unknown) {
    this.state = { ...this.fresh(), ...(raw as Partial<State> | undefined) };
    if (this.riding) this.mount(true); else this.mount(false);
    this.last.copy(this.host.char(this.owner).position);
  }
}

export const abdoMission = (h: MissionHost) => new AbdoMission(h);
