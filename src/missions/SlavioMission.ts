import * as THREE from 'three';
import { SL_CHECKPOINT, SL_GREETS, SL_START, slAfterDance, slArrive } from '../dialogue/slavioScripts';
import { Dance } from '../minigames/Dance';
import { NPC } from '../npc/NPC';
import { makeSign } from '../world/World';
import type { MissionHost, MissionLike, Objective } from './Mission';

// Slavio's mission: the microbus from Tanta to the ahwa. It runs during the
// prologue (that's how he gets to the gathering). Lean out of the window to
// greet people on the pavement (E), then dance in front of the police car at
// the checkpoint (arrow-key rhythm game). Fictional and friendly.

type Stage = 'locked' | 'start' | 'ride' | 'police' | 'done';
interface State { stage: Stage; vanX: number; greeted: number; checkpoint: boolean; danceGood: boolean }

const LANE_Z = 20.6, START_X = 98, STOP_X = -1, CHECK_X = 47, SPEED = 8;
const GREETERS = [86, 72, 60, 30, 18];
const POLICE = new THREE.Vector3(42, 0, 16.4);

export class SlavioMission implements MissionLike {
  readonly id = 'microbus';
  readonly owner = 'Slavio' as const;
  readonly locationId = null;
  readonly title = 'الميكروباص من طنطا';
  readonly npcs: NPC[] = [];
  state: State = this.fresh();
  private van = new THREE.Group();
  private greeters: { npc: NPC; x: number; done: boolean; missed: boolean }[] = [];
  private officer: NPC;
  private waveT = 0;
  private window = -1; // index of the greeter currently in reach

  constructor(private host: MissionHost) {
    this.buildVan();
    this.buildCheckpoint();
    const looks = [0x1abc9c, 0xe67e22, 0x3498db, 0xf1c40f, 0x95a5a6];
    GREETERS.forEach((x, i) => {
      const npc = new NPC({ name: 'greeter', look: { shirt: looks[i], pants: 0x3d3d3d, skin: 0xc68a5e, hair: 0x1c1410, height: 1, width: 1, npc: { seed: 70 + i, hairStyle: (['short', 'grey', 'curly', 'bald', 'short'] as const)[i], mustache: i % 2 === 0 } }, position: [x, 16.9] }, host.scene);
      this.npcs.push(npc); this.greeters.push({ npc, x, done: false, missed: false });
    });
    this.officer = new NPC({ name: 'officer', look: { shirt: 0x1e3799, pants: 0x0c2461, skin: 0xb9805a, hair: 0x15100c, height: 1.05, width: 1.15, npc: { seed: 79, hairStyle: 'short', mustache: true } }, position: [POLICE.x - 1.5, POLICE.z - 1.6] }, host.scene);
    this.npcs.push(this.officer);
    addEventListener('keydown', e => {
      if (e.code === 'KeyE' && this.host.current() === this.owner && this.state.stage === 'ride' && this.window >= 0) this.greet(this.window);
    });
    this.placeVan();
  }

  fresh(): State { return { stage: 'locked', vanX: START_X, greeted: 0, checkpoint: false, danceGood: false }; }
  enter() {}
  started() { return this.state.stage !== 'locked'; }
  done() { return this.state.stage === 'done'; }
  controlsPlayer() { return ['start', 'ride', 'police'].includes(this.state.stage); }

  private buildVan() {
    const m = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); mesh.position.set(x, y, z); mesh.castShadow = true; this.van.add(mesh); return mesh;
    };
    // body built along +z (forward), then rotated to drive toward -x
    m(new THREE.BoxGeometry(2.2, 1.0, 5.4), 0xf5f6fa, 0, 0.9, 0);            // lower body
    m(new THREE.BoxGeometry(2.24, 0.25, 5.44), 0xe1b12c, 0, 1.25, 0);        // the stripe
    m(new THREE.BoxGeometry(2.2, 0.25, 5.4), 0xf5f6fa, 0, 2.55, 0);          // roof
    for (const x of [-1.05, 1.05]) for (const z of [-2.6, -0.9, 0.9, 2.6]) m(new THREE.BoxGeometry(0.1, 1.2, 0.15), 0xdcdde1, x, 1.85, z); // pillars (open windows)
    m(new THREE.BoxGeometry(2.0, 1.1, 0.08), 0x74b9ff, 0, 1.9, 2.68).material = new THREE.MeshLambertMaterial({ color: 0x74b9ff, transparent: true, opacity: 0.5 }); // windscreen
    for (const x of [-1, 1]) for (const z of [-1.8, 1.8]) {
      const w = m(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), 0x111111, x, 0.42, z); w.rotation.z = Math.PI / 2;
    }
    const plate = makeSign('طنطا ⇄ القاهرة', '', '#e1b12c', '#1d1b2f', 1.6, 0.45);
    plate.position.set(0, 2.85, 2.71); this.van.add(plate);
    const rear = plate.clone(); rear.rotation.y = Math.PI; rear.position.z = -2.71; this.van.add(rear);
    // the driver
    const driver = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshLambertMaterial({ color: 0xc68a5e }));
    driver.position.set(0.5, 1.9, 1.9); this.van.add(driver);
    this.van.rotation.y = -Math.PI / 2;
    this.van.userData.dynamic = true; // moves: keep out of the static merge
    this.host.scene.add(this.van);
  }

  private buildCheckpoint() {
    const car = new THREE.Group(); car.userData.dynamic = true;
    const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); mesh.position.set(x, y, z); mesh.castShadow = true; car.add(mesh);
    };
    box(4.2, 0.85, 1.9, 0xf5f6fa, 0, 0.7, 0); box(2.2, 0.7, 1.7, 0x273c75, -0.2, 1.45, 0); box(4.22, 0.22, 1.92, 0x273c75, 0, 0.85, 0);
    box(0.5, 0.15, 0.3, 0xe84118, -0.45, 1.88, 0); box(0.5, 0.15, 0.3, 0x0097e6, 0.05, 1.88, 0);
    for (const x of [-1.4, 1.4]) for (const z of [-0.95, 0.95]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), new THREE.MeshLambertMaterial({ color: 0x111111 })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); car.add(w);
    }
    const sign = makeSign('دورية', 'PATROL', '#273c75', '#fff', 1.4, 0.5); sign.position.set(0.3, 0.75, 0.97); car.add(sign);
    car.position.copy(POLICE);
    this.host.scene.add(car);
    this.host.world.colliders.push({ minX: POLICE.x - 2.1, maxX: POLICE.x + 2.1, minZ: POLICE.z - 0.95, maxZ: POLICE.z + 0.95, top: 1.8 });
  }

  private placeVan() { this.van.position.set(this.state.vanX, 0, LANE_Z); }

  /** Seat Slavio by the window (or hanging out of it while greeting). */
  private seat(dt: number) {
    const c = this.host.char(this.owner);
    const out = this.waveT > 0 ? 0.75 : 0;
    const p = new THREE.Vector3(this.state.vanX + 0.4, 0.55 + out * 0.4, LANE_Z - 0.7 - out);
    c.position.copy(p); c.velocity.set(0, 0, 0);
    c.heading = this.waveT > 0 ? Math.PI : -Math.PI / 2;
    c.model.group.position.copy(p); c.model.group.rotation.y = c.heading;
    c.model.pose = this.waveT > 0 ? 'wave' : 'ride';
    c.model.update(dt, 0, true, 0);
  }

  private greet(i: number) {
    const g = this.greeters[i];
    if (g.done) return;
    g.done = true; this.state.greeted++;
    this.waveT = 1.1;
    g.npc.model.playInteract(); g.npc.model.setExpression('shocked');
    this.host.play('interact');
    this.host.adjustStatus('Slavio', 4);
    this.host.toast(`سلافيو: ${SL_GREETS[i % SL_GREETS.length]}`, 1.6);
  }

  update(dt: number) {
    const s = this.state, mine = this.host.current() === this.owner;
    this.officer.position.set(POLICE.x - 1.5, 0, POLICE.z - 1.6);
    if (s.stage === 'locked') {
      if (mine && this.host.introDone() && !this.host.busy()) {
        s.stage = 'start';
        this.seat(dt); this.host.snapCamera(Math.PI / 2 + 0.6);
        this.host.converse(SL_START, null).then(() => { s.stage = 'ride'; this.host.save(); });
      }
      return;
    }
    if (s.stage === 'done') { this.van.position.x = Math.max(-200, this.van.position.x - dt * SPEED * 1.3); return; }
    if (!mine) return; // the microbus waits while you're someone else
    this.waveT = Math.max(0, this.waveT - dt);
    if (s.stage === 'ride' && !this.host.busy()) {
      const slow = s.vanX - CHECK_X < 8 && !s.checkpoint ? 0.45 : s.vanX - STOP_X < 10 ? 0.45 : 1;
      s.vanX -= SPEED * slow * dt;
      // the pavement greeters
      this.window = -1;
      this.greeters.forEach((g, i) => {
        if (g.done || g.missed) return;
        if (Math.abs(s.vanX - g.x) < 3.2) this.window = i;
        else if (s.vanX < g.x - 3.2) { g.missed = true; this.host.toast('فاتك واحد! 😩', 1); }
      });
      if (this.window >= 0) this.host.toast('اضغط E وسلّم! 👋', 0.3);
      if (!s.checkpoint && s.vanX <= CHECK_X) { s.vanX = CHECK_X; s.stage = 'police'; this.police(); }
      if (s.vanX <= STOP_X) { s.vanX = STOP_X; this.arrive(); }
    }
    this.placeVan();
    if (s.stage === 'ride' || s.stage === 'start') this.seat(dt);
  }

  private async police() {
    const c = this.host.char(this.owner);
    await this.host.converse(SL_CHECKPOINT, POLICE);
    // out of the van, in front of the patrol car
    const spot = new THREE.Vector3(POLICE.x, 0, POLICE.z + 1.9);
    c.position.copy(spot); c.heading = Math.PI; c.model.group.position.copy(spot); c.model.group.rotation.y = Math.PI;
    c.model.pose = 'dance';
    const tick = setInterval(() => c.model.update(0.016, 0, true, 0), 16);
    const r = await new Dance(good => this.host.play(good ? 'blip' : 'fail')).open();
    clearInterval(tick);
    c.model.pose = 'ride';
    this.state.danceGood = r.hits >= r.total * 0.6;
    this.state.checkpoint = true;
    this.host.adjustStatus('Slavio', 10);
    await this.host.converse(slAfterDance(this.state.danceGood), this.officer.position);
    this.state.stage = 'ride';
    this.host.save();
  }

  private async arrive() {
    if (this.state.stage !== 'ride') return;
    this.state.stage = 'done';
    const c = this.host.char(this.owner);
    c.model.pose = 'none';
    c.setState({ x: -5, y: 0, z: 17.2, heading: Math.PI });
    await this.host.converse(slArrive(this.state.greeted, GREETERS.length), null);
    this.host.addFlag(this.state.danceGood ? 'slavio_danced' : 'slavio_twitched');
    if (this.state.greeted === GREETERS.length) this.host.addFlag('slavio_greeted_all');
    this.host.play('success');
    this.host.toast('مهمة سلافيو خلصت! 🚐', 2.6);
    this.host.save();
  }

  target() { return null; }

  objective(): Objective | null {
    const s = this.state;
    if (!['ride', 'police', 'start'].includes(s.stage)) return null;
    return {
      title: '🚐 الميكروباص من طنطا',
      items: [
        { label: `سلّم على الناس من الشباك (${s.greeted}/${GREETERS.length})`, done: s.greeted === GREETERS.length },
        { label: 'عدّي الكمين (بالرقص)', done: s.checkpoint },
        { label: 'انزل عند موقف القهوة', done: false },
      ],
    };
  }

  restore(raw: unknown) {
    this.state = { ...this.fresh(), ...(raw as Partial<State> | undefined) };
    if (this.state.stage === 'start') this.state.stage = 'locked';
    if (this.state.stage === 'police') { this.state.stage = 'ride'; this.state.vanX = CHECK_X + 0.5; }
    if (this.state.stage === 'done') this.van.position.x = -200;
    this.greeters.forEach(g => { g.done = g.missed = this.state.vanX < g.x - 3.2; });
    this.placeVan();
  }
}

export const slavioMission = (h: MissionHost) => new SlavioMission(h);
