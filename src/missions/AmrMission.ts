import * as THREE from 'three';
import type { CharacterState } from '../characters/Character';
import type { Script } from '../dialogue/Dialogue';
import { Quiz, type QuizQuestion } from '../minigames/Quiz';
import { makeSign } from '../world/World';
import { InteriorMission, type MissionHost, type Objective } from './Mission';

// Amr Khaled, physiotherapy student: films an episode of his TikTok channel
// "Behind the Injury" with Nasr (whose back is wrecked from the racks) as the
// patient. Right answers = proper physio = views. The friends keep calling him
// a masseur. (General, light information only; not medical advice.)

type Stage = 'locked' | 'arrive' | 'film' | 'done';
interface State { stage: Stage; views: number; score: number }

const QS: QuizQuestion[] = [
  { q: 'نصر ضهره واجعه من شيل الحديد. أول خطوة؟', options: ['تقييم: الوجع فين، من إمتى، وبيزيد مع إيه', 'مساج بالزيت على طول', 'نطقطق ضهره ونشوف'], answer: 0, right: 'التقييم الأول. دايمًا.', wrong: 'نصر: "أيوه كده يا مدلكاتي"' },
  { q: 'إيه الفرق بين العلاج الطبيعي والمساج؟', options: ['مفيش فرق', 'العلاج الطبيعي تقييم وتمارين وخطة علاج', 'المساج أغلى'], answer: 1, right: 'عمرو بيبص للكاميرا بفخر', wrong: 'الكومنتات: "مدلكاتي confirmed"' },
  { q: 'إزاي نصر يشيل حاجة تقيلة صح؟', options: ['يثني ضهره ويشد', 'يثني ركبه، ضهره مفرود، والحاجة قريبة من جسمه', 'يخلي عم رجب يشيلها'], answer: 1, right: 'شرح جامد', wrong: 'نصر: "عم رجب أصلًا مبيشيلش حاجة"' },
  { q: 'نصر يعمل إيه في البيت؟', options: ['تمارين إطالة وتقوية خفيفة زي ما الأخصائي يحدد', 'ينام ٣ أيام على ضهره', 'يركّب رفوف أكتر عشان يتعود'], answer: 0, right: 'خطة واضحة', wrong: 'نصر: "أنا هعمل كده أصلًا غصب عني"' },
  { q: 'نصر بيقول: "تسلم إيدك يا مدلكاتي". ترد بإيه؟', options: ['العفو يا حبيبي', 'علاج. طبيعي.', '(تعيط قدام الكاميرا)'], answer: 1, right: 'الجملة دي بقت تريند', wrong: 'اللايف كله بيضحك' },
];
const CHATTER = ['💬 مدلكاتي!!', '💬 عايز حلقة عن الركبة', '💬 هو نصر ده مين؟', '💬 فين الزيت؟', '💬 شرح محترم بجد 👏', '💬 عباسي: أنا عايز مساج بعد الماتش', '💬 سلافيو: سلاااام من طنطا!!!'];

export class AmrMission extends InteriorMission<State> {
  readonly id = 'physio';
  readonly owner = 'AmrKhaled' as const;
  readonly locationId = 'amrHome' as const;
  readonly title = 'حلقة Behind the Injury';
  private table: THREE.Vector3;
  private nasrBefore: CharacterState | null = null;

  constructor(host: MissionHost) {
    super(host, new THREE.Vector3(800, 0, 0), 16, 12);
    this.state = this.fresh();
    this.buildRoom({ floor: 0xdfe6e9, wall: 0xf5f6fa, height: 4.5 });
    const s = host.scene, W = host.world, o = this.origin;
    this.table = this.at(0, -2.4);
    // treatment table, ring light + phone on a tripod, anatomy poster, exercise ball and bands
    W.solid(o.x, o.z - 3.4, 2.2, 0.9, 0.75, 0x0097e6);
    W.decor(o.x - 0.8, o.z - 3.4, 0.5, 0.8, 0.15, 0xffffff, 0.75);
    for (const dx of [-0.9, 0.9]) for (const dz of [-0.35, 0.35]) W.decor(o.x + dx, o.z - 3.4 + dz, 0.08, 0.08, 0.75, 0x7f8fa6);
    W.decor(o.x + 2.6, o.z - 0.4, 0.05, 0.05, 1.5, 0x222222);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }));
    ring.position.set(o.x + 2.6, 1.7, o.z - 0.4); s.add(ring);
    W.decor(o.x + 2.6, o.z - 0.4, 0.1, 0.03, 0.2, 0x111111, 1.6);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshLambertMaterial({ color: 0x9c88ff }));
    ball.position.set(o.x - 5, 0.4, o.z + 1); s.add(ball);
    const sign = makeSign('Behind the Injury', 'TIKTOK · عمرو خالد', '#00a8ff', '#fff', 4, 1.3);
    sign.position.set(o.x, 3.2, o.z - 5.75); s.add(sign);
    const note = makeSign('علاج طبيعي ≠ مساج', 'PHYSIOTHERAPY', '#e84118', '#fff', 2.4, 1);
    note.position.set(o.x - 4.6, 2.2, o.z - 5.75); s.add(note);
    const spine = makeSign('🦴 العمود الفقري', 'ANATOMY', '#f5f6fa', '#2f3640', 1.6, 2.2);
    spine.position.set(o.x + 4.8, 2.2, o.z - 5.75); s.add(spine);

    host.interaction.add({ position: () => this.table, radius: 1.8, enabled: () => this.isOwner && this.state.stage === 'film', prompt: () => 'ابدأ التصوير 🎥', action: () => this.film() });
  }

  fresh(): State { return { stage: 'locked', views: 0, score: 0 }; }

  protected onFirstEnter() {
    this.state.stage = 'arrive';
    this.host.converse([
      { speaker: 'AmrKhaled', text: 'حلقة النهارده من Behind the Injury: "وجع الضهر من الشغل". محتاج حالة حقيقية.' },
      { speaker: '', text: '(بيكلّم نصر)', sfx: 'ring', auto: 1.2 },
      { speaker: 'AmrKhaled', text: 'يا نصر، ضهرك لسه واجعك من الرفوف؟ تعالى أصوّرك حلقة.' },
      { speaker: 'Nasr', text: 'هتعملي مساج ببلاش؟ جاي حالًا.' },
      { speaker: 'AmrKhaled', text: 'علاج. طبيعي.', expression: 'annoyed' },
    ], null).then(() => {
      this.bringNasr();
      this.state.stage = 'film'; this.host.save();
    });
  }

  /** Nasr comes over for the episode, and goes back to where he was afterwards. */
  private bringNasr() {
    const n = this.host.char('Nasr');
    this.nasrBefore = n.getState();
    n.setState({ x: this.table.x - 1.3, y: 0, z: this.table.z, heading: Math.PI / 2 });
  }
  private sendNasrBack() {
    if (this.nasrBefore) this.host.char('Nasr').setState(this.nasrBefore);
    this.nasrBefore = null;
  }

  private async film() {
    if (!this.nasrBefore) this.bringNasr();
    this.owner_.setState({ x: this.table.x + 1.2, y: 0, z: this.table.z, heading: -Math.PI / 2 });
    await this.host.converse([
      { speaker: 'AmrKhaled', text: 'إزيكم يا جماعة، معاكم عمرو خالد، وده Behind the Injury.' },
      { speaker: 'Nasr', text: 'وأنا الزبون. ابدأ المساج.' },
      { speaker: 'AmrKhaled', text: '…الحلقة دي هتبقى طويلة.', expression: 'annoyed' },
    ], this.table);
    const r = await new Quiz(QS, {
      title: '🎥 لايف: Behind the Injury', meterLabel: 'مشاهدات', meterIcon: '👁️',
      start: 120, perRight: 900, perWrong: -150, chatter: CHATTER,
      hint: '<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> اختار الصح. (معلومات عامة للضحك، مش نصيحة طبية)',
    }, right => this.host.play(right ? 'success' : 'fail')).open();
    this.state.views = Math.round(r.meter); this.state.score = r.score;
    const viral = r.score >= 4;
    await this.host.converse([
      { speaker: '', text: `(الحلقة خلصت: ${this.state.views.toLocaleString('ar-EG')} مشاهدة)`, auto: 1.8 },
      { speaker: 'Nasr', text: viral ? 'بصراحة… ضهري أحسن. إنت شاطر يا عمرو.' : 'ضهري لسه واجعني… بس الفيديو حلو.', expression: viral ? 'happy' : 'annoyed' },
      { speaker: 'AmrKhaled', text: viral ? 'شكرًا يا نصر!' : 'هنكمّل جلسات.', expression: 'happy' },
      { speaker: 'Nasr', text: 'شكرًا يا مدلكاتي.' },
      { speaker: 'AmrKhaled', text: 'علاج. طبيعي!!!', expression: 'annoyed' },
      { speaker: '', text: viral ? '(وجملة "علاج. طبيعي!!!" بقت تريند على تيكتوك.)' : '(والكومنت الأول على الفيديو: "مدلكاتي".)' },
    ] as Script, this.table);
    this.sendNasrBack();
    this.host.setStatus('AmrKhaled', Math.min(100, this.state.views / 50));
    this.host.adjustStatus('Nasr', viral ? 15 : 5);
    this.state.stage = 'done';
    this.host.addFlag(viral ? 'amr_viral' : 'amr_masseur');
    this.host.play('success');
    this.host.toast('مهمة عمرو خالد خلصت! 🎥', 2.6);
    this.host.save();
  }

  update(_dt: number) {}

  target() {
    const out = this.outsideTarget();
    if (out || !this.isOwner || !this.inside()) return out;
    return this.state.stage === 'film' ? this.table : null;
  }

  objective(): Objective | null {
    if (this.state.stage !== 'film') return null;
    return { title: '🎥 حلقة Behind the Injury', items: [{ label: 'صوّر الحلقة مع نصر (من غير ما تتقلب مدلكاتي)', done: false }] };
  }
}

export const amrMission = (h: MissionHost) => new AmrMission(h);
