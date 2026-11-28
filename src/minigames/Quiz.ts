import { Minigame } from './Minigame';

// Generic 1/2/3 quiz with a live meter and a comment feed. Used for Amr Khaled's
// TikTok physio episode (views) and bad tutoring Moamen in programming (patience).

export interface QuizQuestion { q: string; options: string[]; answer: number; right?: string; wrong?: string }
export interface QuizOpts {
  title: string; meterLabel: string; meterIcon: string;
  start: number; perRight: number; perWrong: number;
  /** Random lines that scroll in the feed (comments, side remarks). */
  chatter: string[];
  hint: string;
}
export interface QuizResult { score: number; meter: number }

export class Quiz extends Minigame<QuizResult> {
  private i = 0;
  private score = 0;
  private meter: number;
  private clock = 18;
  private lock = 0;
  private chosen = -1;
  private feed: string[] = [];
  private chatT = 1.5;

  constructor(private qs: QuizQuestion[], private o: QuizOpts, private onAnswer: (right: boolean) => void) { super('quiz'); this.meter = o.start; }

  key(code: string) {
    if (this.lock > 0) return;
    const n = Number(code.replace('Digit', '').replace('Numpad', ''));
    if (n >= 1 && n <= 3) this.answer(n - 1);
  }

  private answer(k: number) {
    const q = this.qs[this.i], right = k === q.answer;
    this.chosen = k;
    if (right) { this.score++; this.meter += this.o.perRight; this.feed.unshift('✔ ' + (q.right ?? 'صح')); }
    else { this.meter = Math.max(0, this.meter + this.o.perWrong); this.feed.unshift('✘ ' + (q.wrong ?? (k < 0 ? 'الوقت خلص' : 'غلط'))); }
    this.onAnswer(right);
    this.lock = 1.4;
    this.render();
  }

  update(dt: number) {
    if ((this.chatT -= dt) <= 0) { this.chatT = 1.4 + Math.random() * 1.6; this.feed.unshift(this.o.chatter[Math.floor(Math.random() * this.o.chatter.length)]); this.render(); }
    this.feed.length = Math.min(this.feed.length, 5);
    if (this.lock > 0) {
      if ((this.lock -= dt) <= 0) {
        this.i++; this.clock = 18; this.chosen = -1;
        if (this.i >= this.qs.length) return this.finish({ score: this.score, meter: this.meter });
        this.render();
      }
      return;
    }
    const before = Math.ceil(this.clock);
    if ((this.clock -= dt) <= 0) return this.answer(-1);
    if (Math.ceil(this.clock) !== before) this.render();
  }

  render() {
    const q = this.qs[this.i];
    if (!q) return;
    const opts = q.options.map((op, k) => {
      const cls = this.lock > 0 ? (k === q.answer ? 'right' : k === this.chosen ? 'wrong' : '') : '';
      return `<button class="opt ${cls}"><kbd>${k + 1}</kbd> ${this.t_(op)}</button>`;
    }).join('');
    this.root.innerHTML = `
      <h2>${this.o.title} · ${this.i + 1}/${this.qs.length}</h2>
      <div class="row"><b>${this.o.meterIcon} ${this.o.meterLabel}: ${Math.round(this.meter).toLocaleString('ar-EG')}</b>
        <div class="meter"><i style="width:${(this.clock / 18) * 100}%"></i></div><b>${Math.ceil(this.clock)}ث</b></div>
      <p class="big" style="font-size:21px">${this.t_(q.q)}</p>
      ${opts}
      <div class="feed">${this.feed.map(f => `<div>${this.t_(f)}</div>`).join('')}</div>
      <div class="hint">${this.o.hint}</div>`;
  }
  private t_(s: string) { return super.t(s); }
}
