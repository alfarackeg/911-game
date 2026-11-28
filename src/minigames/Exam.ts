import type { Question } from '../dialogue/diabloScripts';
import { Minigame } from './Minigame';

// Diablo's exam: 1/2/3 to answer, P to peek at the neighbour's paper. Peeking
// works only while the professor isn't looking; caught = that question is
// marked wrong. Pages found earlier mark the right answer with 📝.

type Watch = 'board' | 'turning' | 'looking';
export interface ExamResult { score: number; caught: number }

export class Exam extends Minigame<ExamResult> {
  private i = 0;
  private score = 0;
  private caught = 0;
  private timeLeft = 20;
  private peeked = false;
  private marked = -1;          // answer revealed by a peek
  private feedback = '';
  private lock = 0;             // short pause to show right/wrong
  private chosen = -1;
  private watch: Watch = 'board';
  private watchT = 4;

  constructor(private qs: Question[], private pages: boolean[], private onCaught: () => void) { super('exam'); }

  key(code: string) {
    if (this.lock > 0) return;
    const n = Number(code.replace('Digit', '').replace('Numpad', ''));
    if (n >= 1 && n <= 3) return this.answer(n - 1);
    if (code === 'KeyP' && !this.peeked) {
      this.peeked = true;
      if (this.watch === 'looking') { this.caught++; this.onCaught(); this.feedback = '👀 الدكتور شافك! السؤال ده اتحسب غلط.'; this.answer(-1); return; }
      this.marked = this.qs[this.i].answer; this.feedback = '🤫 بصّيت على ورقة اللي جنبك…';
      this.render();
    }
  }

  private answer(k: number) {
    const q = this.qs[this.i];
    this.chosen = k;
    if (k === q.answer) { this.score++; if (!this.feedback) this.feedback = '✔'; }
    else if (!this.feedback) this.feedback = k < 0 ? '⏱ الوقت خلص!' : '✘';
    this.lock = 1.1;
    this.render();
  }

  update(dt: number) {
    this.watchT -= dt;
    if (this.watchT <= 0) {
      this.watch = this.watch === 'board' ? 'turning' : this.watch === 'turning' ? 'looking' : 'board';
      this.watchT = this.watch === 'board' ? 2.5 + Math.random() * 3 : this.watch === 'turning' ? 0.8 : 1.5 + Math.random() * 1.5;
      this.render();
    }
    if (this.lock > 0) {
      if ((this.lock -= dt) <= 0) {
        this.i++; this.timeLeft = 20; this.peeked = false; this.marked = -1; this.feedback = ''; this.chosen = -1;
        if (this.i >= this.qs.length) return this.finish({ score: this.score, caught: this.caught });
        this.render();
      }
      return;
    }
    const before = Math.ceil(this.timeLeft);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) return this.answer(-1);
    if (Math.ceil(this.timeLeft) !== before) this.render();
  }

  render() {
    const q = this.qs[this.i];
    if (!q) return;
    const watch = { board: '✍️ الدكتور بيكتب على السبورة', turning: '⚠️ الدكتور بيلف!', looking: '👀 الدكتور بيبص على الطلبة' }[this.watch];
    const opts = q.options.map((o, k) => {
      const note = this.pages[q.page] && k === q.answer ? ' 📝' : '';
      const peek = this.marked === k ? ' 👀' : '';
      const cls = this.lock > 0 ? (k === q.answer ? 'right' : k === this.chosen ? 'wrong' : '') : '';
      return `<button class="opt ${cls}"><kbd>${k + 1}</kbd> ${this.t(o)}${note}${peek}</button>`;
    }).join('');
    this.root.innerHTML = `
      <h2>📝 الامتحان · سؤال ${this.i + 1}/${this.qs.length}</h2>
      <div class="row"><span class="${this.watch === 'board' ? 'good' : 'warn'}">${watch}</span>
        <div class="meter"><i style="width:${(this.timeLeft / 20) * 100}%"></i></div><b>${Math.ceil(this.timeLeft)}ث</b></div>
      <p class="big" style="font-size:22px">${this.t(q.q)}</p>
      ${opts}
      <div class="row"><span>الدرجة: ${this.score}</span>${this.feedback ? `<b>${this.feedback}</b>` : ''}</div>
      <div class="hint"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> اختار · <kbd>P</kbd> بُص على ورقة اللي جنبك (مرة في السؤال، وما تتمسكش) · 📝 = الإجابة من ورق المحاضرة</div>`;
  }
}
