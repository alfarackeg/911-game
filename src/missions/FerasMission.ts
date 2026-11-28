import * as THREE from 'three';
import { FR_ARRIVE, FR_DONE_OK, FR_IDLE, FR_LINE_LATE, FR_LINE_OK, FR_SWEPT, frDoneCaught } from '../dialogue/ferasScripts';
import { KeypadText } from '../minigames/KeypadText';
import { InteriorMission, type MissionHost, type Objective } from './Mission';
import type { NPC } from '../npc/NPC';

// Feras's mission at the (fictional) base: make the lineup before the whistle,
// sweep the yard, then text "tamam" to the group on his keypad phone while the
// sergeant's back is turned.

type Stage = 'locked' | 'arrive' | 'lineup' | 'sweep' | 'text' | 'done';
interface State { stage: Stage; lineupT: number; swept: boolean[]; outcome: '' | 'sent' | 'caught'; late: boolean }

const LEAVES: [number, number][] = [[-8, 4], [8, 5], [-7, -6], [6, -2]];

export class FerasMission extends InteriorMission<State> {
  readonly id = 'base';
  readonly owner = 'Feras' as const;
  readonly locationId = 'base' as const;
  readonly title = 'طابور ورسالة';
  private sgt: NPC;
  private piles: THREE.Group[] = [];
  private spot: THREE.Vector3;
  private bench: THREE.Vector3;
  private idle = 0;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(300, 0, 0), 26, 20);
    this.state = this.fresh();
    this.buildRoom({ floor: 0xcbb98f, wall: 0x7d8b5a, signAr: 'المعسكر (خيالي)', signEn: 'BASE · fictional', signBg: '#3d4a26' });
    const s = host.scene, W = host.world, o = this.origin;
    this.spot = this.at(0, -3);
    this.bench = this.at(9, -7.2);

    // flagpole with a plain pennant (no real flag), barracks bunks, sandbags
    W.decor(o.x - 10, o.z - 8, 0.15, 0.15, 6, 0xdddddd);
    W.decor(o.x - 9.4, o.z - 8, 1.1, 0.05, 0.7, 0x4b5a2a, 5.1);
    for (let i = 0; i < 4; i++) {
      W.solid(o.x - 12, o.z - 4 + i * 2.6, 1.2, 2.2, 0.5, 0x6b5a3c);
      W.decor(o.x - 12, o.z - 4 + i * 2.6, 1.2, 2.2, 0.15, 0x5f6b3a, 1.3);
    }
    for (let i = 0; i < 6; i++) W.solid(o.x + 4 + (i % 3) * 1.1, o.z + 7 + Math.floor(i / 3) * 0.6, 1, 0.5, 0.45, 0xb59f6b, Math.floor(i / 3) * 0.45);
    W.solid(this.bench.x, this.bench.z - 0.4, 2.4, 0.6, 0.45, 0x8d6e63);

    // lineup squares; Feras's spot is the bright one
    for (const dx of [-4, -2, 0, 2, 4]) {
      const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: dx === 0 ? 0xffd32a : 0xf5f0e1 }));
      sq.rotation.x = -Math.PI / 2; sq.position.set(o.x + dx, 0.03, this.spot.z); s.add(sq);
    }
    // the rest of the platoon already in line, and the sergeant facing them
    const soldier = (seed: number) => ({ shirt: 0xb8a070, pants: 0xa08a5a, skin: 0xc4926b, hair: 0x1b130e, height: 1, width: 1, npc: { seed, hairStyle: 'short' as const } });
    [-4, -2, 2, 4].forEach((dx, i) => { const n = this.npc({ name: 'soldier', look: soldier(60 + i), position: [o.x + dx, this.spot.z] }); n.heading = Math.PI; });
    this.sgt = this.npc({ name: 'sgt', look: { shirt: 0xa58458, pants: 0x8c7448, skin: 0xb9805a, hair: 0x15100c, height: 1.05, width: 1.25, npc: { seed: 66, hairStyle: 'short', mustache: true } }, position: [o.x, o.z - 6.5] });

    LEAVES.forEach(([dx, dz]) => {
      const g = new THREE.Group();
      for (let i = 0; i < 14; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.08, 6, 4), new THREE.MeshLambertMaterial({ color: [0x7a8c3a, 0x9c7a3c, 0x5f7a2a][i % 3] }));
        leaf.scale.y = 0.4; leaf.position.set((Math.random() - 0.5) * 1.2, 0.05, (Math.random() - 0.5) * 1.2); g.add(leaf);
      }
      g.userData.dynamic = true; // swept away later: keep out of the static merge
      g.position.set(o.x + dx, 0, o.z + dz); s.add(g); this.piles.push(g);
    });

    const add = host.interaction.add.bind(host.interaction);
    LEAVES.forEach((_, i) => add({
      position: () => this.piles[i].position, radius: 1.6, enabled: () => this.isOwner && this.state.stage === 'sweep' && !this.state.swept[i],
      prompt: () => 'اكنس الورق 🧹', action: () => this.sweep(i),
    }));
    add({ position: () => this.bench, radius: 1.8, enabled: () => this.isOwner && this.state.stage === 'text', prompt: () => 'اقعد على الدكة واكتب "tamam" 📟', action: () => this.text() });
    add({ position: () => this.sgt.position, radius: 2.4, enabled: () => this.isOwner && this.inside() && this.state.stage !== 'arrive', prompt: () => 'اتكلم مع الشاويش',
      action: () => host.converse(FR_IDLE[this.idle++ % FR_IDLE.length], this.sgt.position) });
  }

  fresh(): State { return { stage: 'locked', lineupT: 15, swept: [false, false, false, false], outcome: '', late: false }; }

  protected sync() { this.piles.forEach((p, i) => (p.visible = !this.state.swept[i])); }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse(FR_ARRIVE, this.sgt.position).then(() => { this.state.stage = 'lineup'; this.state.lineupT = 15; });
  }

  private sweep(i: number) {
    this.state.swept[i] = true;
    this.owner_.model.playInteract();
    this.host.play('step'); this.host.play('blip');
    this.sync();
    const left = this.state.swept.filter(x => !x).length;
    this.host.toast(left ? `فاضل ${left} كوم` : 'الساحة نضيفة… لحد ما الريح تهب', 1.8);
    if (!left) this.host.converse(FR_SWEPT, this.sgt.position).then(() => { this.state.stage = 'text'; this.host.save(); });
  }

  private async text() {
    const r = await new KeypadText('tamam', () => { this.host.play('fail'); this.host.adjustStatus('Feras', -10); }).open();
    this.state.outcome = r.sent ? 'sent' : 'caught';
    await this.host.converse(r.sent ? FR_DONE_OK : frDoneCaught(r.strikes), this.sgt.position);
    this.state.stage = 'done';
    this.host.addFlag(r.sent ? 'feras_sent' : 'feras_caught');
    this.host.play('success');
    this.host.toast(r.sent ? 'مهمة Feras خلصت! 📟 tamam' : 'مهمة Feras خلصت… من غير tamam', 3);
    this.host.save();
  }

  update(dt: number) {
    if (this.state.stage !== 'lineup' || !this.isOwner || !this.inside() || this.host.busy()) return;
    this.state.lineupT -= dt;
    const there = this.owner_.position.distanceTo(this.spot) < 0.8;
    if (there || this.state.lineupT <= 0) {
      this.state.late = !there;
      this.state.stage = 'sweep';
      if (!there) this.host.adjustStatus('Feras', -12);
      this.host.play(there ? 'success' : 'fail');
      this.host.converse(there ? FR_LINE_OK : FR_LINE_LATE, this.sgt.position).then(() => this.host.save());
    }
  }

  target() {
    const out = this.outsideTarget();
    if (out || !this.isOwner || !this.inside()) return out;
    const s = this.state;
    if (s.stage === 'lineup') return this.spot;
    if (s.stage === 'sweep') { const i = s.swept.indexOf(false); return i >= 0 ? this.piles[i].position : null; }
    if (s.stage === 'text') return this.bench;
    return null;
  }

  objective(): Objective | null {
    const s = this.state;
    if (s.stage === 'locked' || s.stage === 'done') return null;
    return {
      title: s.stage === 'lineup' ? `الطابور! ⏱ ${Math.max(0, Math.ceil(s.lineupT))} ثانية` : 'يوم في المعسكر (خيالي)',
      items: [
        { label: 'اقف في مكانك في الطابور (المربع الأصفر)', done: s.stage !== 'lineup' && s.stage !== 'arrive' },
        { label: `اكنس الساحة (${s.swept.filter(Boolean).length}/4)`, done: s.swept.every(Boolean) },
        { label: 'ابعت "tamam" من غير ما الشاويش يشوفك', done: false },
      ],
    };
  }
}

export const ferasMission = (h: MissionHost) => new FerasMission(h);
