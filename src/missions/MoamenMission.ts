import * as THREE from 'three';
import type { Script } from '../dialogue/Dialogue';
import { CatModel } from '../characters/models/CatModel';
import { DesignJob } from '../minigames/DesignJob';
import { Quiz, type QuizQuestion } from '../minigames/Quiz';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// Moamen: finish a poster for the ad company while Zaatar sits on the keyboard,
// chase Zaatar when he escapes into the street, then go to bad's for
// programming tutoring (bad tutors Moamen for his university exams).

type Stage = 'locked' | 'arrive' | 'design' | 'chase' | 'study' | 'done';
interface State { stage: Stage; design: number; zaatarChaos: number; study: number }

const STUDY: QuizQuestion[] = [
  { q: 'باد: "يعني إيه variable؟"', options: ['مكان بنحط فيه قيمة وليه اسم', 'حاجة متغيرة زي مزاجي', 'زعتر'], answer: 0, right: 'باد: "الله ينور"', wrong: 'باد بيتنهد' },
  { q: 'باد: "الـ for loop بتعمل إيه؟"', options: ['بتلف بيك في الشارع', 'بتكرر كود عدد مرات', 'نوع عجلة'], answer: 1, right: 'باد: "برافو!"', wrong: 'باد: "يا مؤمن…"' },
  { q: 'باد: "الكود طلّع error. أول حاجة تعملها؟"', options: ['أقرا رسالة الـ error', 'أقفل اللابتوب وأنام', 'ألوم زعتر'], answer: 0, right: 'باد: "أخيرًا حد بيقرا الـ error"', wrong: 'زعتر: "مياو" (بريء)' },
  { q: 'باد: "يعني إيه bug؟"', options: ['حشرة', 'غلطة في الكود بتخليه يشتغل غلط', 'زعتر برضه'], answer: 1, right: 'باد مبسوط', wrong: 'باد بيبص للسقف' },
  { q: 'باد: "فهمت؟"', options: ['آه (مفهمتش حاجة)', 'لأ', 'ممكن تعيد من الأول؟'], answer: 0, right: 'باد: "أنا عارف إنك مفهمتش بس ماشي"', wrong: 'باد بيعيد من الأول… للمرة التالتة' },
];
const STUDY_CHATTER = ['🐈 زعتر عض كابل الشاحن', '💻 الرندر بتاع باد لسه ٩٩٪', '🐈 زعتر قعد على اللابتوب', '😴 مؤمن بيتاوب', '📱 العميل بتاع مؤمن بيتصل'];

export class MoamenMission extends InteriorMission<State> {
  readonly id = 'zaatar';
  readonly owner = 'Moamen' as const;
  readonly locationId = 'moamenHome' as const;
  readonly title = 'الديزاين وزعتر والمذاكرة';
  private cat = new CatModel();
  private catPos = new THREE.Vector3();
  private catHeading = 0;
  private catSpeed = 0;
  private desk: THREE.Vector3;
  private wander = 0;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(900, 0, 0), 16, 12);
    this.state = this.fresh();
    this.buildRoom({ floor: 0xc7a17a, wall: 0xf6e58d, height: 4.5 });
    const s = host.scene, W = host.world, o = this.origin;
    this.desk = this.at(-3, -3.6);
    // desk + PC, a knocked-over cup, a scratched sofa, a cat tree, a litter box
    W.solid(o.x - 3, o.z - 4.8, 3, 1, 0.8, 0x6d4c41);
    W.decor(o.x - 3, o.z - 5.1, 1.6, 0.08, 0.95, 0x111111, 0.9);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.82), new THREE.MeshBasicMaterial({ color: 0xa29bfe }));
    screen.position.set(o.x - 3, 1.38, o.z - 5.05); s.add(screen);
    W.solid(o.x + 3, o.z + 2.5, 3.4, 1.1, 0.7, 0x786fa6);
    W.decor(o.x + 5.5, o.z - 4, 0.6, 0.6, 1.8, 0xb8a07a); W.decor(o.x + 5.5, o.z - 4, 1, 1, 0.08, 0xb8a07a, 1.8);
    W.decor(o.x - 6, o.z + 3, 1, 0.7, 0.25, 0x74b9ff);
    const poster = makeSign('🐈 زعتر ممنوع من المطبخ', 'ZAATAR RULES', '#9c88ff', '#fff', 2.6, 1.1);
    poster.position.set(o.x + 2, 2.6, o.z - 5.75); s.add(poster);
    this.cat.group.userData.dynamic = true; this.cat.group.userData.noCull = true; // the mission shows/hides him
    s.add(this.cat.group);
    this.catPos.set(o.x + 2, 0, o.z);

    const add = host.interaction.add.bind(host.interaction);
    add({ position: () => this.desk, radius: 1.8, enabled: () => this.isOwner && this.state.stage === 'design', prompt: () => 'اشتغل على البوستر 🎨', action: () => this.design() });
    add({ position: () => this.catPos, radius: 1.5, enabled: () => this.isOwner && this.state.stage === 'chase', prompt: () => 'امسك زعتر! 🐈', action: () => this.caught() });
    add({ position: () => this.catPos, radius: 1.3, enabled: () => this.state.stage !== 'chase' && this.inside(this.host.char(this.host.current())), prompt: () => 'دلّع زعتر',
      action: () => { this.host.play('blip'); this.host.toast(['🐈 مياو (وعضّك)', '🐈 زعتر سابك ومشي', '🐈 خرررر… وبعدين خربشك'][Math.floor(Math.random() * 3)], 1.6); } });
    // bad's house: the tutoring happens there
    const badDoor = host.world.locations.find(l => l.id === 'badHome')!.door;
    add({ position: () => badDoor, radius: 2.2, enabled: () => this.isOwner && this.state.stage === 'study', prompt: () => 'ادخل لباد يذاكرلك 💻', action: () => this.study() });
  }

  fresh(): State { return { stage: 'locked', design: 0, zaatarChaos: 0, study: 0 }; }
  claims(what: string) { return what === 'door:badHome' && this.isOwner && this.state.stage === 'study'; }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse([
      { speaker: 'Moamen', text: 'عندي بوستر لازم يتسلم للشركة، وبعدين رايح لباد يذاكرلي برمجة.' },
      { speaker: '', text: '(زعتر بيبص لمؤمن… وبيبص للكيبورد… وبيبص لمؤمن تاني)', auto: 2 },
      { speaker: 'Moamen', text: 'لا يا زعتر. لا. النهارده لا.', expression: 'annoyed' },
      { speaker: '', text: 'اقعد على المكتب واعمل البوستر. وخلّي بالك من زعتر.' },
    ], this.catPos).then(() => { this.state.stage = 'design'; this.host.save(); });
  }

  private async design() {
    this.owner_.setState({ x: this.desk.x, y: 0, z: this.desk.z + 0.4, heading: Math.PI });
    this.catPos.set(this.desk.x + 0.6, 0, this.desk.z - 0.3); // he's coming
    const r = await new DesignJob(e => this.host.play(e === 'meow' ? 'ring' : e === 'done' ? 'success' : 'blip')).open();
    this.state.design = r.right; this.state.zaatarChaos = r.zaatar;
    this.host.setStatus('Moamen', Math.min(100, 40 + r.zaatar * 12));
    // and then he escapes
    this.catPos.copy(this.exitPos).setZ(this.exitPos.z - 1.5);
    await this.host.converse([
      { speaker: '', text: `(البوستر اتبعت: ${r.right}/٤ زي البريف. وزعتر قاطع الشغل ${r.zaatar} مرات.)`, auto: 2 },
      { speaker: '', text: '(صوت كوباية بتتكسر)', sfx: 'fail', auto: 1.2 },
      { speaker: 'Moamen', text: 'زعتر!!! الباب مفتوح!!! زعتر طلع الشارع!!!', expression: 'shocked' },
      { speaker: '', text: 'اجري ورا زعتر (Shift) وامسكه بـ E.' },
    ] as Script, null);
    // he bolts outside, near Moamen's front door
    const d = this.door();
    this.catPos.set(d.x + 2, 0, d.z - 3);
    this.state.stage = 'chase';
    this.host.save();
  }

  private caught() {
    this.host.play('success');
    this.host.adjustStatus('Moamen', -30);
    this.host.converse([
      { speaker: 'Moamen', text: 'مسكتك! إنت عارف إنت عملت إيه النهارده؟', expression: 'annoyed' },
      { speaker: '', text: '(زعتر بيعمل خرررر. مؤمن سامحه في ثانيتين.)', auto: 2 },
      { speaker: 'Moamen', text: 'ماشي يا زعتر… بس لما أرجع من عند باد هنتحاسب.' },
      { speaker: '', text: 'روّح زعتر، وبعدين روح لباد (البيت اللي جنبك) عشان يذاكرلك.' },
    ], this.catPos).then(() => {
      this.catPos.set(this.origin.x + 2, 0, this.origin.z);
      this.state.stage = 'study'; this.host.save();
    });
  }

  private async study() {
    await this.host.converse([
      { speaker: 'bad', text: 'اتأخرت ليه؟' },
      { speaker: 'Moamen', text: 'زعتر.' },
      { speaker: 'bad', text: 'كفاية. فهمت. يلا نبدأ.' },
    ], null);
    const r = await new Quiz(STUDY, {
      title: '💻 باد بيذاكر لمؤمن برمجة', meterLabel: 'صبر باد', meterIcon: '🧘',
      start: 60, perRight: 10, perWrong: -20, chatter: STUDY_CHATTER,
      hint: '<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> جاوب على باد',
    }, right => this.host.play(right ? 'success' : 'fail')).open();
    this.state.study = r.score;
    const good = r.score >= 4;
    await this.host.converse([
      { speaker: 'bad', text: good ? 'إنت كده جاهز للامتحان. تقريبًا.' : 'هنعيد بكرة. ومتجيبش زعتر.', expression: good ? 'happy' : 'annoyed' },
      { speaker: 'Moamen', text: good ? 'شكرًا يا باد! هعزمك على حلب الشهباء.' : 'زعتر مش معايا أصلًا!' },
      { speaker: '', text: '(من شباك بيت مؤمن، زعتر بيبص عليهم. ومعاه الشاحن بتاع باد في بقه.)', auto: 2.2 },
    ] as Script, null);
    this.state.stage = 'done';
    this.host.addFlag(good ? 'moamen_studied' : 'moamen_confused');
    if (this.state.zaatarChaos >= 3) this.host.addFlag('zaatar_chaos');
    this.host.play('success');
    this.host.toast('مهمة مؤمن خلصت! 🎨🐈💻', 2.6);
    this.host.save();
  }

  update(dt: number) {
    const s = this.state;
    if (s.stage === 'chase' && this.isOwner && !this.host.busy()) {
      // Zaatar keeps away from Moamen, zig-zagging around the street outside
      const me = this.owner_.position;
      const away = new THREE.Vector3(this.catPos.x - me.x, 0, this.catPos.z - me.z);
      const d = away.length();
      if (d < 7) {
        away.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(performance.now() / 600) * 0.9);
        this.catSpeed = 5.2;
        this.catPos.addScaledVector(away, this.catSpeed * dt);
        this.catHeading = Math.atan2(away.x, away.z);
      } else this.catSpeed = 0;
      // stay in the neighbourhood (between Moamen's and bad's houses and the road)
      this.catPos.x = THREE.MathUtils.clamp(this.catPos.x, -40, 12);
      this.catPos.z = THREE.MathUtils.clamp(this.catPos.z, 27, 47);
      this.host.world.resolve(this.catPos, 0.3);
    } else if (s.stage !== 'chase') {
      // indoors: wander a little
      if ((this.wander -= dt) <= 0) { this.wander = 2 + Math.random() * 3; this.catHeading = Math.random() * Math.PI * 2; this.catSpeed = Math.random() < 0.5 ? 0 : 0.8; }
      const o = this.origin;
      if (this.catSpeed > 0 && this.catPos.x > 150) {
        this.catPos.x = THREE.MathUtils.clamp(this.catPos.x + Math.sin(this.catHeading) * this.catSpeed * dt, o.x - 6.5, o.x + 6.5);
        this.catPos.z = THREE.MathUtils.clamp(this.catPos.z + Math.cos(this.catHeading) * this.catSpeed * dt, o.z - 4.5, o.z + 4.5);
      }
    }
    this.catPos.y = 0;
    this.cat.group.position.copy(this.catPos);
    this.cat.group.rotation.y = this.catHeading;
    this.cat.update(dt, this.catSpeed);
    // the cat is only drawn where the player is (town vs. Moamen's flat)
    const here = this.host.char(this.host.current()).position.x > 150;
    this.cat.group.visible = (this.catPos.x > 150) === here;
  }

  target() {
    const s = this.state;
    if (!this.isOwner || this.done()) return null;
    if (s.stage === 'chase') return this.catPos;
    if (s.stage === 'study') return this.inside() ? this.exitPos : this.host.world.locations.find(l => l.id === 'badHome')!.door;
    const out = this.outsideTarget();
    if (out || !this.inside()) return out;
    return s.stage === 'design' ? this.desk : null;
  }

  objective(): Objective | null {
    const s = this.state;
    if (s.stage === 'locked' || s.stage === 'done' || s.stage === 'arrive') return null;
    const order: Stage[] = ['design', 'chase', 'study'];
    const at = order.indexOf(s.stage);
    return {
      title: '🐈 يوم مؤمن (وزعتر)',
      items: [
        { label: 'خلّص البوستر لشركة الإعلانات', done: at > 0 },
        { label: 'امسك زعتر في الشارع', done: at > 1 },
        { label: 'روح لباد يذاكرلك برمجة', done: false },
      ],
    };
  }

  protected sync() {
    if (this.state.stage === 'chase') { const d = this.door(); this.catPos.set(d.x + 2, 0, d.z - 3); }
  }
}

export const moamenMission = (h: MissionHost) => new MoamenMission(h);
