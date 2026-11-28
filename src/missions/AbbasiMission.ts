import * as THREE from 'three';
import type { Script } from '../dialogue/Dialogue';
import { ConsoleMatch } from '../minigames/ConsoleMatch';
import type { NPC } from '../npc/NPC';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// Abbasi: a match on the 11-a-side pitch (dribble by running into the ball,
// E to shoot, beat the keeper and two defenders), then home to the
// PlayStation, where thoughts of "ميندي" (a GTA 6 character) wreck his focus.

type Stage = 'locked' | 'match' | 'home' | 'done';
interface State { stage: Stage; goals: number; consoleGoals: number }

const PITCH = { x: -85, minX: -96.6, maxX: -73.4, minZ: -18.6, maxZ: 18.6, goalZ: 17, post: 2.9 };
const MATCH_TIME = 75, TARGET = 3;
const TEAMMATE = 'زميله في الفريق';

export class AbbasiMission extends InteriorMission<State> {
  readonly id = 'football';
  readonly owner = 'Abbasi' as const;
  readonly locationId = 'abbasiHome' as const;
  readonly title = 'الماتش… وفيفا';
  private ball: THREE.Mesh;
  private ballV = new THREE.Vector3();
  private keeper: NPC;
  private defenders: NPC[] = [];
  private clock = MATCH_TIME;
  private playing = false;
  private sofa: THREE.Vector3;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(700, 0, 0), 16, 12);
    this.state = this.fresh();
    this.buildRoom({ floor: 0x8e7f6f, wall: 0xdcdde1, height: 4.5 });
    const s = host.scene, W = host.world, o = this.origin;
    // living room: sofa, TV with a console, a football on the shelf, a Mindy poster (no picture, just a heart)
    this.sofa = this.at(0, 1.2);
    W.solid(o.x, o.z + 2.2, 4, 1.1, 0.7, 0x2f3640); W.decor(o.x, o.z + 2.7, 4, 0.3, 0.6, 0x2f3640, 0.7);
    W.solid(o.x, o.z - 5.2, 3.6, 0.6, 0.7, 0x353b48);
    W.decor(o.x, o.z - 5.5, 3.2, 0.08, 1.8, 0x111111, 0.9);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), new THREE.MeshBasicMaterial({ color: 0x27ae60 }));
    tv.position.set(o.x, 1.8, o.z - 5.44); s.add(tv);
    W.decor(o.x + 1.2, o.z - 5.1, 0.5, 0.35, 0.12, 0xf5f6fa, 0.7); // the console
    const poster = makeSign('💗 ميندي', 'GTA 6', '#fd79a8', '#fff', 1.6, 1.1);
    poster.position.set(o.x - 5, 2.4, o.z - 5.75); s.add(poster);
    const club = makeSign('عباسي ١٠', 'CAPTAIN', '#27ae60', '#fff', 1.4, 1.1);
    club.position.set(o.x + 5, 2.4, o.z - 5.75); s.add(club);

    // the ball and the opposition
    this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
    this.ball.castShadow = true; this.ball.userData.dynamic = true; this.ball.visible = false;
    s.add(this.ball);
    const kit = (shirt: number, seed: number, style: 'short' | 'curly' | 'bald') => ({ shirt, pants: 0x111111, skin: 0xc68a5e, hair: 0x1c1410, height: 1, width: 1, npc: { seed, hairStyle: style } });
    this.keeper = this.npc({ name: 'keeper', look: kit(0xfbc531, 150, 'bald'), position: [PITCH.x, PITCH.goalZ - 0.8] });
    this.defenders.push(this.npc({ name: 'defender', look: kit(0xc0392b, 151, 'curly'), position: [PITCH.x - 4, 9] }));
    this.defenders.push(this.npc({ name: 'defender', look: kit(0xc0392b, 152, 'short'), position: [PITCH.x + 4, 11] }));

    const add = host.interaction.add.bind(host.interaction);
    const pitchDoor = host.world.locations.find(l => l.id === 'pitch')!.door;
    add({ position: () => pitchDoor, radius: 2.6, enabled: () => this.isOwner && (this.state.stage === 'locked' || this.state.stage === 'match') && !this.playing,
      prompt: () => 'انزل الماتش ⚽', action: () => this.startMatch() });
    add({ position: () => this.ball.position, radius: 1.5, enabled: () => this.isOwner && this.playing, prompt: () => 'شوط! ⚽', action: () => this.shoot() });
    add({ position: () => this.sofa, radius: 1.8, enabled: () => this.isOwner && this.state.stage === 'home', prompt: () => 'العب فيفو 26 🎮', action: () => this.console() });
  }

  fresh(): State { return { stage: 'locked', goals: 0, consoleGoals: 0 }; }

  override enter() {
    if (this.state.stage === 'locked' || this.state.stage === 'match') { this.host.toast('عندك ماتش الأول! روح الملعب ⚽', 2); return; }
    super.enter();
  }
  protected onFirstEnter() {}

  // ------------------------------------------------------------ the match
  private async startMatch() {
    this.state.stage = 'match';
    const c = this.owner_;
    c.setState({ x: PITCH.x, y: 0, z: -2, heading: 0 });
    this.host.snapCamera(Math.PI);
    await this.host.converse([
      { speaker: TEAMMATE, text: 'يا عباسي! محتاجين ٣ جون والوقت دقيقة وربع!' },
      { speaker: 'Abbasi', text: 'ولا يهمك. ٣ جون وأروّح ألحق ماتش فيفا.' },
      { speaker: TEAMMATE, text: 'إنت بتفكر في فيفا وإحنا في ماتش حقيقي؟' },
      { speaker: 'Abbasi', text: 'وفي ميندي كمان. يلا.', expression: 'happy' },
      { speaker: '', text: 'اجري على الكورة عشان تسوقها، واضغط E عشان تشوط. الجون فوق (الحارس الأصفر).' },
    ], null);
    this.state.goals = 0; this.clock = MATCH_TIME; this.playing = true;
    this.resetBall();
  }

  private resetBall() {
    this.ball.visible = true;
    this.ball.position.set(PITCH.x, 0.28, 0);
    this.ballV.set(0, 0, 0);
    this.defenders[0].position.set(PITCH.x - 4, 0, 9); this.defenders[1].position.set(PITCH.x + 4, 0, 11);
  }

  private shoot() {
    const c = this.owner_;
    const dir = new THREE.Vector3(Math.sin(c.heading), 0, Math.cos(c.heading));
    this.ballV.copy(dir.multiplyScalar(17)).setY(3.2);
    c.model.playInteract();
    this.host.play('clank');
  }

  private async endMatch() {
    this.playing = false;
    this.ball.visible = false;
    for (const d of [...this.defenders, this.keeper]) d.manualSpeed = null;
    const won = this.state.goals >= TARGET;
    this.host.adjustStatus('Abbasi', won ? 20 : -10);
    this.host.addFlag(won ? 'abbasi_hattrick' : 'abbasi_lost');
    await this.host.converse(won ? [
      { speaker: TEAMMATE, text: 'هاتريك!!! عباسي يا جدعان!!!', expression: 'happy' },
      { speaker: 'Abbasi', text: 'شكرًا شكرًا. أنا ماشي بقى، عندي ماتش تاني.' },
      { speaker: TEAMMATE, text: 'ماتش فين؟' },
      { speaker: 'Abbasi', text: 'على البلايستيشن.' },
    ] : [
      { speaker: TEAMMATE, text: `${this.state.goals} جون بس يا عباسي؟ كنت سرحان في إيه؟` },
      { speaker: 'Abbasi', text: '…في ميندي.', expression: 'annoyed' },
      { speaker: TEAMMATE, text: 'مين ميندي؟!' },
      { speaker: 'Abbasi', text: 'متسألش. أنا مروّح أكسب في فيفا على الأقل.' },
    ] as Script, null);
    this.state.stage = 'home';
    this.host.save();
  }

  // ------------------------------------------------------------ home
  private async console() {
    this.owner_.setState({ x: this.sofa.x, y: 0, z: this.sofa.z, heading: Math.PI });
    await this.host.converse([
      { speaker: 'Abbasi', text: 'أخيرًا. البلايستيشن. ماتش فيفا واحد بس… وبعدين GTA 6.' },
      { speaker: '', text: 'ضربات جزاء: مسافة في الأخضر. ولو ميندي جت على باله، اضغط M عشان يركّز.' },
    ], null);
    const r = await new ConsoleMatch(5, e => this.host.play(e === 'goal' ? 'success' : e === 'dream' ? 'ring' : 'fail')).open();
    this.state.consoleGoals = r.goals;
    await this.host.converse([
      { speaker: '', text: `(النتيجة: ${r.goals} من ٥. وسرح في ميندي ${r.daydreams} مرة.)`, auto: 2 },
      { speaker: 'Abbasi', text: r.goals >= 3 ? 'كسبت! يبقى أستاهل مكافأة.' : 'خسرت… يبقى محتاج أفك عن نفسي.', expression: r.goals >= 3 ? 'happy' : 'annoyed' },
      { speaker: '', text: '(بيقفل فيفا. وبيفتح GTA 6.)', auto: 1.8 },
      { speaker: 'Abbasi', text: 'ميندي… أنا جيت.', expression: 'happy' },
      { speaker: '', text: '(وهنا عباسي اختفى من الدنيا لمدة ٤ ساعات.)', auto: 2 },
    ], null);
    this.state.stage = 'done';
    this.host.addFlag(r.goals >= 3 ? 'abbasi_fifa_win' : 'abbasi_fifa_loss');
    this.host.play('success');
    this.host.toast('مهمة عباسي خلصت! ⚽🎮', 2.6);
    this.host.save();
  }

  // ------------------------------------------------------------ per frame
  update(dt: number) {
    if (!this.playing) return;
    if (!this.isOwner) return; // the match waits while you're someone else
    if (this.host.busy()) return;
    const c = this.owner_, b = this.ball.position, v = this.ballV;
    this.clock -= dt;

    // dribbling: running into the ball pushes it
    const toBall = new THREE.Vector3(b.x - c.position.x, 0, b.z - c.position.z);
    if (toBall.length() < 0.75 && b.y < 0.6) {
      const push = new THREE.Vector3(c.velocity.x, 0, c.velocity.z).multiplyScalar(1.25);
      if (push.length() > 0.5) { v.x = push.x; v.z = push.z; } else { toBall.normalize(); v.x = toBall.x * 2; v.z = toBall.z * 2; }
    }
    // physics
    v.y -= 20 * dt;
    b.addScaledVector(v, dt);
    if (b.y < 0.28) { b.y = 0.28; if (v.y < 0) v.y = -v.y * 0.45; const f = Math.pow(0.25, dt); v.x *= f; v.z *= f; }
    if (b.x < PITCH.minX || b.x > PITCH.maxX) { b.x = THREE.MathUtils.clamp(b.x, PITCH.minX, PITCH.maxX); v.x *= -0.6; }
    const inMouth = Math.abs(b.x - PITCH.x) < PITCH.post;
    if (b.z > PITCH.goalZ && inMouth && b.y < 2.2) { this.goal(); return; }
    if (b.z < PITCH.minZ || b.z > PITCH.maxZ) { b.z = THREE.MathUtils.clamp(b.z, PITCH.minZ, PITCH.maxZ); v.z *= -0.6; }
    this.ball.rotation.x += v.z * dt * 2; this.ball.rotation.z -= v.x * dt * 2;

    // keeper tracks the ball along the line, and saves anything close
    const k = this.keeper.position;
    const kx = THREE.MathUtils.clamp(b.x, PITCH.x - 2.4, PITCH.x + 2.4);
    k.x += THREE.MathUtils.clamp(kx - k.x, -3.2 * dt, 3.2 * dt); k.z = PITCH.goalZ - 0.8;
    this.keeper.heading = Math.PI; this.keeper.manualSpeed = 3;
    if (Math.hypot(b.x - k.x, b.z - k.z) < 0.9 && b.y < 2) { v.z = -Math.abs(v.z) - 6; v.x += (Math.random() - 0.5) * 6; this.host.toast('🧤 الحارس صدّها!', 1.2); }
    // defenders chase the ball and clear it
    for (const d of this.defenders) {
      const to = new THREE.Vector3(b.x - d.position.x, 0, b.z - d.position.z);
      const dist = to.length();
      if (dist > 0.1) { to.normalize(); d.position.addScaledVector(to, Math.min(dist, 2.7 * dt)); d.heading = Math.atan2(to.x, to.z); }
      d.manualSpeed = 2.7;
      if (dist < 0.7 && b.y < 0.8) { v.set((Math.random() - 0.5) * 8, 2, -12); this.host.toast('🦵 المدافع شالها!', 1); }
    }
    if (this.clock <= 0 || this.state.goals >= TARGET) this.endMatch();
  }

  private goal() {
    this.state.goals++;
    this.host.play('success');
    this.host.toast(`⚽ جووووول!!! (${this.state.goals}/${TARGET})`, 2);
    this.resetBall();
  }

  target() {
    if (!this.isOwner || this.done()) return null;
    if (this.state.stage === 'locked' || (this.state.stage === 'match' && !this.playing)) return this.host.world.locations.find(l => l.id === 'pitch')!.door;
    if (this.playing) return this.ball.position;
    if (this.state.stage === 'home') return this.inside() ? this.sofa : this.door();
    return null;
  }

  objective(): Objective | null {
    const s = this.state;
    if (s.stage === 'locked' || s.stage === 'done') return null;
    return {
      title: this.playing ? `⚽ الماتش · ${s.goals}/${TARGET} · ⏱ ${Math.max(0, Math.ceil(this.clock))}ث` : 'يوم عباسي',
      items: [
        { label: `جيب ${TARGET} جون في الماتش`, done: s.stage === 'home' },
        { label: 'روّح والعب فيفو 26 (وحاول متسرحش في ميندي)', done: false },
      ],
    };
  }

  protected sync() { if (this.state.stage === 'match') this.state.stage = 'locked'; }
}

export const abbasiMission = (h: MissionHost) => new AbbasiMission(h);
