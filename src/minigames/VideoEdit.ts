import { Minigame } from './Minigame';

// bad's editing job, in three phases:
//  1. build the timeline in the brief's order (and leave the blooper out)
//  2. the client's revision call: the logo "bigger and smaller"
//  3. export: the Mac freezes (mash Space), friends call (1/2), and 99% lasts forever
// A deadline clock runs through all of it.

const CLIPS = [
  { id: 'logo', ar: '🟧 اللوجو' },
  { id: 'blender', ar: '🌀 المنتج: الخلاط' },
  { id: 'laugh', ar: '😂 عم شوقي بيضحك' },
  { id: 'price', ar: '💸 السعر: ٤٩٩ بس' },
  { id: 'logo2', ar: '🟧 اللوجو تاني' },
  { id: 'sneeze', ar: '🤧 لقطة غلط: عم شوقي بيعطس' },
];
const ORDER = ['logo', 'blender', 'laugh', 'price', 'logo2'];
const SHUFFLED = [3, 5, 0, 2, 4, 1]; // fixed order in the bin

type Phase = 'timeline' | 'revision' | 'export' | 'call' | 'stuck';
export interface EditResult { onTime: boolean; both: boolean; mistakes: number }

export class VideoEdit extends Minigame<EditResult> {
  private phase: Phase = 'timeline';
  private timeline: string[] = [];
  private deadline = 150;
  private mistakes = 0;
  private msg = '';
  private both = false;
  private progress = 0;
  private frozen = 0;        // > 0 while the Mac is frozen; Space presses reduce it
  private nextFreeze = 12;
  private callDone = false;
  private stuckT = 0;

  constructor(private onEvent: (e: 'ring' | 'clank' | 'fail' | 'blip') => void) { super('edit'); }

  key(code: string) {
    const n = Number(code.replace('Digit', '').replace('Numpad', ''));
    if (this.phase === 'timeline') {
      if (n >= 1 && n <= 6) { const c = CLIPS[SHUFFLED[n - 1]]; if (this.timeline.length < 6) this.timeline.push(c.id); this.onEvent('blip'); }
      if (code === 'Backspace') this.timeline.pop();
      if (code === 'Enter') this.checkTimeline();
    } else if (this.phase === 'revision' && n >= 1 && n <= 3) {
      this.both = n === 3;
      this.msg = n === 3 ? 'حطيت اللوجو مرتين: مرة كبير ومرة صغير. عبقري.' : 'تمام… هو مش هياخد باله على أي حال.';
      this.phase = 'export';
    } else if (this.phase === 'export' && code === 'Space' && this.frozen > 0) {
      this.frozen = Math.max(0, this.frozen - 1);
      if (!this.frozen) this.msg = 'الماك فاق! كمّل…';
    } else if (this.phase === 'call' && (n === 1 || n === 2)) {
      this.msg = n === 1 ? 'تجاهلت المكالمة. Nasr هيزعل… بعدين.' : 'رديت: "مش هقدر أنزل، عندي رندر." (ضاع ١٠ ثواني)';
      if (n === 2) this.deadline -= 10;
      this.phase = 'export';
    }
    this.render();
  }

  private checkTimeline() {
    if (this.timeline.join() === ORDER.join()) {
      this.msg = '';
      this.phase = 'revision';
      this.onEvent('ring');
      return;
    }
    this.mistakes++; this.deadline -= 10; this.onEvent('fail');
    this.msg = this.timeline.includes('sneeze') ? 'العميل: "مين اللي عطس في الإعلان؟!" (شيل اللقطة الغلط)' : 'العميل: "مش ده الترتيب اللي في البريف!" (−١٠ ثواني)';
  }

  update(dt: number) {
    const before = Math.ceil(this.deadline);
    this.deadline -= dt;
    if (this.phase === 'export') {
      if (this.frozen > 0) { /* nothing moves */ }
      else {
        this.progress = Math.min(99, this.progress + dt * 9);
        if (this.progress > this.nextFreeze && this.progress < 90) { this.frozen = 8; this.nextFreeze += 30; this.msg = '🌈 الماك هنّج! (دوس مسافة كتير)'; this.onEvent('clank'); }
        if (this.progress > 55 && !this.callDone) { this.callDone = true; this.phase = 'call'; this.onEvent('ring'); }
        if (this.progress >= 99) { this.phase = 'stuck'; this.stuckT = 3; }
      }
      this.render();
    } else if (this.phase === 'stuck') {
      if ((this.stuckT -= dt) <= 0) return this.finish({ onTime: this.deadline > 0, both: this.both, mistakes: this.mistakes });
      this.render();
    } else if (Math.ceil(this.deadline) !== before) this.render();
  }

  render() {
    const clock = this.deadline > 0 ? `⏱ ${Math.floor(this.deadline / 60)}:${String(Math.ceil(this.deadline) % 60).padStart(2, '0')}` : '<span class="warn">⏱ اتأخرت!</span>';
    let body = '';
    if (this.phase === 'timeline') {
      const bin = SHUFFLED.map((ci, k) => `<div class="clip"><kbd>${k + 1}</kbd> ${CLIPS[ci].ar}</div>`).join('');
      const tl = this.timeline.map(id => `<div class="tl">${CLIPS.find(c => c.id === id)!.ar}</div>`).join('') || '<div class="tl empty">التايملاين فاضي</div>';
      body = `
        <div class="brief"><b>📋 البريف:</b> اللوجو ← الخلاط ← عم شوقي بيضحك ← السعر ← اللوجو تاني. <b>ومن غير أي لقطات غلط.</b></div>
        <div class="bin">${bin}</div>
        <div class="sub">التايملاين:</div><div class="timeline" dir="rtl">${tl}</div>
        <div class="hint"><kbd>1</kbd>–<kbd>6</kbd> ضيف لقطة · <kbd>⌫</kbd> امسح آخر لقطة · <kbd>Enter</kbd> ابعت للعميل</div>`;
    } else if (this.phase === 'revision') {
      body = `
        <div class="call">📱 العميل بيرن: "حلو… بس اللوجو. عايزه أكبر. وأصغر. في نفس الوقت."</div>
        <button class="opt"><kbd>1</kbd> أكبّره</button><button class="opt"><kbd>2</kbd> أصغّره</button>
        <button class="opt"><kbd>3</kbd> أحطه مرتين: مرة كبير ومرة صغير</button>`;
    } else if (this.phase === 'call') {
      body = `
        <div class="call">📱 Nasr بيرن: "انزل يا bad! الشلة كلها تحت!"</div>
        <button class="opt"><kbd>1</kbd> سيبه يرن</button><button class="opt"><kbd>2</kbd> رد وقوله إنك في رندر</button>`;
    } else {
      const pct = Math.floor(this.progress);
      body = `
        <div class="sub">${this.frozen > 0 ? `🌈 الماك هنّج… دوس <kbd>مسافة</kbd> (${this.frozen})` : this.phase === 'stuck' ? '٩٩٪… ٩٩٪… ٩٩٪…' : 'بيعمل Export…'}</div>
        <div class="row"><div class="meter"><i style="width:${pct}%"></i></div><b class="big">${pct}٪</b></div>`;
    }
    this.root.innerHTML = `
      <h2>🎬 Final Cut · إعلان محل عم شوقي <span style="float:left">${clock}</span></h2>
      ${body}
      ${this.msg ? `<div class="row"><b>${this.t(this.msg)}</b></div>` : ''}`;
  }
}
