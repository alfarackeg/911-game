import * as THREE from 'three';
import { BD_ARRIVE, BD_IDLE, bdResult } from '../dialogue/badScripts';
import { VideoEdit } from '../minigames/VideoEdit';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// bad's mission at home: his editing studio (Mac, iPhone, ring light) and a
// client ad to deliver before the deadline.

type Stage = 'locked' | 'arrive' | 'edit' | 'done';
interface State { stage: Stage; onTime: boolean; both: boolean }

function monitorTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1b22'; g.fillRect(0, 0, 512, 300);
  g.fillStyle = '#2d2d38'; g.fillRect(16, 16, 300, 168);
  g.fillStyle = '#ff9f43'; g.fillRect(120, 60, 90, 80); // a frame of the ad
  const colors = ['#6c5ce7', '#00b894', '#fdcb6e', '#e17055', '#0984e3'];
  for (let t = 0; t < 3; t++) for (let i = 0; i < 9; i++) { g.fillStyle = colors[(i + t) % 5]; g.fillRect(16 + i * 54, 200 + t * 30, 48, 22); }
  g.fillStyle = '#ff4757'; g.fillRect(250, 190, 3, 100); // playhead
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class BadMission extends InteriorMission<State> {
  readonly id = 'studio';
  readonly owner = 'bad' as const;
  readonly locationId = 'badHome' as const;
  readonly title = 'إعلان عم شوقي';
  private mac: THREE.Vector3;
  private idle = 0;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(500, 0, 0), 18, 14);
    this.state = this.fresh();
    this.buildRoom({ floor: 0xb08968, wall: 0xe9dfc9, height: 4.5 });
    const s = host.scene, W = host.world, o = this.origin;
    this.mac = this.at(0, -4.4);

    // the desk setup: big monitor showing a timeline, Mac, keyboard, iPhone
    W.solid(o.x, o.z - 5.6, 3.4, 1.2, 0.85, 0x2d3436);
    W.decor(o.x, o.z - 6, 2.2, 0.08, 1.25, 0x111111, 1.05);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.15), new THREE.MeshBasicMaterial({ map: monitorTexture() }));
    screen.position.set(o.x, 1.68, o.z - 5.95); s.add(screen);
    W.decor(o.x, o.z - 6, 0.15, 0.15, 0.25, 0xb2bec3, 0.85);
    W.decor(o.x + 1.25, o.z - 5.7, 0.4, 0.4, 0.12, 0xdfe6e9, 0.85); // Mac mini
    W.decor(o.x, o.z - 5.25, 1, 0.3, 0.04, 0xdfe6e9, 0.86);
    W.decor(o.x - 1.1, o.z - 5.3, 0.16, 0.3, 0.03, 0xf0cfc4, 0.86); // iPhone, pink case
    W.solid(o.x, o.z - 4.3, 0.8, 0.8, 0.6, 0x2d3436); // chair
    // ring light, bed, shelf of hard drives, posters, mini fridge
    W.decor(o.x + 2.6, o.z - 5.4, 0.06, 0.06, 1.6, 0x222222);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }));
    ring.position.set(o.x + 2.6, 1.9, o.z - 5.4); s.add(ring);
    W.solid(o.x - 6, o.z - 3.5, 2.4, 3.6, 0.6, 0x74b9ff);
    W.decor(o.x - 6, o.z - 5, 2.4, 0.6, 0.3, 0xffffff, 0.6);
    W.solid(o.x + 7.5, o.z - 2, 0.8, 3, 2, 0x8d6e63);
    for (let i = 0; i < 5; i++) W.decor(o.x + 7.5, o.z - 3 + i * 0.5, 0.5, 0.3, 0.2, 0x2d3436, 1.2);
    W.solid(o.x + 6.5, o.z + 4, 0.9, 0.9, 1.3, 0xdfe6e9);
    for (const [dx, ar, en, bg] of [[-4, 'سيبني أرندر', 'RENDERING…', '#6c5ce7'], [4, '٩٩٪', 'ALWAYS', '#e17055']] as const) {
      const p = makeSign(ar, en, bg, '#fff', 2, 1.3); p.position.set(o.x + dx, 2.4, o.z - 6.75); s.add(p);
    }

    const add = host.interaction.add.bind(host.interaction);
    add({ position: () => this.mac, radius: 1.7, enabled: () => this.isOwner && this.state.stage === 'edit', prompt: () => 'اقعد على الماك 🎬', action: () => this.edit() });
    add({ position: () => this.at(-1.1, -4.6), radius: 1.1, enabled: () => this.isOwner && this.inside() && this.state.stage !== 'edit', prompt: () => 'بص على الآيفون',
      action: () => host.converse(BD_IDLE[this.idle++ % BD_IDLE.length], null) });
  }

  fresh(): State { return { stage: 'locked', onTime: false, both: false }; }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse(BD_ARRIVE, null).then(() => { this.state.stage = 'edit'; this.host.save(); });
  }

  private async edit() {
    this.owner_.setState({ x: this.mac.x, y: 0, z: this.mac.z + 0.5, heading: Math.PI });
    const r = await new VideoEdit(e => this.host.play(e)).open();
    this.state.onTime = r.onTime; this.state.both = r.both;
    await this.host.converse(bdResult(r.onTime, r.both), null);
    this.state.stage = 'done';
    this.host.addFlag(r.onTime ? 'bad_ontime' : 'bad_late');
    if (r.both) this.host.addFlag('bad_logo_both');
    this.host.setStatus('bad', 100); // for one glorious frame, before it drops back to 99
    this.host.play('success');
    this.host.toast('مهمة bad خلصت! 🎬 (الرندر رجع ٩٩٪)', 3);
    this.host.save();
  }

  update(_dt: number) {}

  target() {
    const out = this.outsideTarget();
    if (out || !this.isOwner || !this.inside()) return out;
    return this.state.stage === 'edit' ? this.mac : null;
  }

  objective(): Objective | null {
    if (this.state.stage !== 'edit' && this.state.stage !== 'arrive') return null;
    return { title: 'ديدلاين الساعة ٥', items: [{ label: 'اقعد على الماك وخلّص إعلان عم شوقي', done: false }] };
  }
}

export const badMission = (h: MissionHost) => new BadMission(h);
