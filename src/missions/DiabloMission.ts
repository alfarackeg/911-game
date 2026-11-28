import * as THREE from 'three';
import { DI_ARRIVE, DI_IDLE, DI_PAGE, DI_QUESTIONS, diResult } from '../dialogue/diabloScripts';
import { Exam } from '../minigames/Exam';
import type { NPC } from '../npc/NPC';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// Diablo's mission at the university: find the three lost lecture-note pages
// (optional, each one reveals answers), then survive the exam.

type Stage = 'locked' | 'arrive' | 'search' | 'done';
interface State { stage: Stage; pages: boolean[]; score: number; caught: number }

const PAGES: [number, number][] = [[-11, 6], [11, 7.5], [-10, -7.5]];

export class DiabloMission extends InteriorMission<State> {
  readonly id = 'university';
  readonly owner = 'Diablo' as const;
  readonly locationId = 'university' as const;
  readonly title = 'الامتحان';
  private prof: NPC;
  private pageMeshes: THREE.Mesh[] = [];
  private seat: THREE.Vector3;
  private idle = 0;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(400, 0, 0), 26, 20);
    this.state = this.fresh();
    this.buildRoom({ floor: 0xd9cdb4, wall: 0xe8d8b0, signAr: 'قاعة الامتحانات', signEn: 'EXAM HALL', signBg: '#8e2b2b' });
    const s = host.scene, W = host.world, o = this.origin;
    this.seat = this.at(0, -2.2);

    // blackboard + professor's desk
    W.decor(o.x, o.z - 9.75, 8, 0.1, 2.4, 0x1e3a2b, 1.2);
    const board = makeSign('امتحان آخر الترم · ممنوع الغش', 'FINAL EXAM · NO CHEATING', '#1e3a2b', '#f5f5f0', 7, 1.6);
    board.position.set(o.x, 2.4, o.z - 9.65); s.add(board);
    W.solid(o.x, o.z - 7.5, 3, 1, 1, 0x6d4c41);
    // exam desks in rows (Diablo's is the marked one)
    for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) {
      const x = o.x + c * 2.6, z = o.z - 3.4 + r * 2.4;
      W.solid(x, z, 1.4, 0.8, 0.8, c === 0 && r === 0 ? 0xc0392b : 0x8d6e63);
      W.decor(x, z + 0.75, 0.6, 0.5, 0.45, 0x5d4037);
    }
    // corridor stuff: lockers, vending machine, a cafeteria table
    for (let i = 0; i < 6; i++) W.solid(o.x - 12.4, o.z + 1 + i * 1.1, 0.8, 1, 2.2, [0x2980b9, 0x2471a3][i % 2]);
    W.solid(o.x + 12, o.z + 7.5, 1.2, 1, 2.2, 0xc0392b);
    W.solid(o.x - 9.5, o.z - 7.5, 2, 1.2, 0.8, 0xbdc3c7);

    // students already seated, and the professor
    const student = (seed: number, shirt: number, style: 'short' | 'curly' | 'long') => ({ shirt, pants: 0x34495e, skin: 0xc99a72, hair: 0x2a1d14, height: 0.98, width: 1, npc: { seed, hairStyle: style } });
    ([[-2.6, 0, 0x3498db, 'short'], [2.6, 0, 0x27ae60, 'curly'], [-5.2, 2.4, 0x9b59b6, 'long'], [5.2, 2.4, 0xe67e22, 'short']] as const)
      .forEach(([dx, dz, shirt, style], i) => { const n = this.npc({ name: 'student', look: student(80 + i, shirt, style), position: [o.x + dx, o.z - 2.2 + dz] }); n.heading = Math.PI; });
    this.prof = this.npc({ name: 'prof', look: { shirt: 0xecf0f1, pants: 0x2c3e50, skin: 0xd1a07a, hair: 0x888888, height: 1.02, width: 1.15, npc: { seed: 90, hairStyle: 'grey', beard: true, glasses: true } }, position: [o.x, o.z - 8.4] });

    // the lost pages, floating a little so you can spot them
    PAGES.forEach(([dx, dz]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), new THREE.MeshBasicMaterial({ color: 0xfdfdf5, side: THREE.DoubleSide }));
      m.position.set(o.x + dx, 0.6, o.z + dz); s.add(m); this.pageMeshes.push(m);
    });

    const add = host.interaction.add.bind(host.interaction);
    PAGES.forEach((_, i) => add({
      position: () => this.pageMeshes[i].position, radius: 1.5,
      enabled: () => this.isOwner && this.state.stage === 'search' && !this.state.pages[i],
      prompt: () => 'خد الورقة 📄', action: () => this.takePage(i),
    }));
    add({ position: () => this.seat, radius: 1.6, enabled: () => this.isOwner && this.state.stage === 'search', prompt: () => 'اقعد وابدأ الامتحان ✍️', action: () => this.exam() });
    add({ position: () => this.prof.position, radius: 2.4, enabled: () => this.isOwner && this.inside() && this.state.stage !== 'arrive', prompt: () => 'اتكلم مع الدكتور',
      action: () => host.converse(DI_IDLE[this.idle++ % DI_IDLE.length], this.prof.position) });
  }

  fresh(): State { return { stage: 'locked', pages: [false, false, false], score: 0, caught: 0 }; }
  protected sync() { this.pageMeshes.forEach((m, i) => (m.visible = !this.state.pages[i])); }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse(DI_ARRIVE, this.prof.position).then(() => { this.state.stage = 'search'; this.host.save(); });
  }

  private takePage(i: number) {
    this.state.pages[i] = true;
    this.sync();
    this.owner_.model.playInteract();
    this.host.play('interact');
    this.host.adjustStatus('Diablo', 10);
    this.host.converse([{ speaker: 'Diablo', text: DI_PAGE[i] }], null);
    this.host.save();
  }

  private async exam() {
    if (this.state.pages.filter(Boolean).length < 3) {
      // a last-second warning, not a blocker
      this.host.toast(`معاك ${this.state.pages.filter(Boolean).length}/3 ورق بس… بالتوفيق`, 2);
    }
    this.owner_.setState({ x: this.seat.x, y: 0, z: this.seat.z + 0.3, heading: Math.PI });
    const r = await new Exam(DI_QUESTIONS, this.state.pages, () => { this.host.play('fail'); }).open();
    this.state.score = r.score; this.state.caught = r.caught;
    await this.host.converse(diResult(r.score), this.prof.position);
    this.state.stage = 'done';
    this.host.addFlag(r.score >= 3 ? 'diablo_pass' : 'diablo_fail');
    this.host.setStatus('Diablo', r.score * 20);
    this.host.play('success');
    this.host.toast(`مهمة Diablo خلصت! النتيجة ${r.score}/5`, 3);
    this.host.save();
  }

  update(_dt: number) {
    const t = performance.now() / 1000;
    this.pageMeshes.forEach((m, i) => { m.position.y = 0.6 + Math.sin(t * 2 + i) * 0.08; m.rotation.y = t + i; });
  }

  target() {
    const out = this.outsideTarget();
    if (out || !this.isOwner || !this.inside() || this.state.stage !== 'search') return out;
    const i = this.state.pages.indexOf(false);
    return i >= 0 ? this.pageMeshes[i].position : this.seat;
  }

  objective(): Objective | null {
    const s = this.state;
    if (s.stage === 'locked' || s.stage === 'done') return null;
    return {
      title: 'يوم الامتحان',
      items: [
        { label: `دوّر على ورق المحاضرة (${s.pages.filter(Boolean).length}/3) · اختياري`, done: s.pages.every(Boolean) },
        { label: 'اقعد على دكتك (الحمرا) وابدأ الامتحان', done: false },
      ],
    };
  }
}

export const diabloMission = (h: MissionHost) => new DiabloMission(h);
