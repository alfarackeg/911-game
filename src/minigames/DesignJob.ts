import { Minigame } from './Minigame';

// Moamen's design job for the ad company: build the poster the client asked for
// (headline, colour, image, font) by picking 1/2/3 for each slot. Zaatar keeps
// walking onto the keyboard: mash Space to get him off before he types garbage.

const SLOTS = [
  { name: 'العنوان', options: ['"خصم ٥٠٪ على كل حاجة"', '"ججججججججج" (زعتر كتبه)', '"اشتري وخلاص"'], answer: 0 },
  { name: 'اللون', options: ['أخضر نيون على بمبي', 'ألوان البراند (أزرق وأبيض)', 'كله أسود'], answer: 1 },
  { name: 'الصورة', options: ['صورة المنتج', 'صورة زعتر نايم', 'صورة مؤمن وهو سهران'], answer: 0 },
  { name: 'الخط', options: ['خط واضح ومقروء', 'Comic Sans', 'خط إيد زعتر'], answer: 0 },
];

export interface DesignResult { right: number; zaatar: number }

export class DesignJob extends Minigame<DesignResult> {
  private i = 0;
  private picks: number[] = [];
  private cat = 0;          // presses needed to shoo Zaatar (0 = he's not on the keyboard)
  private nextCat = 2.2;
  private zaatar = 0;
  private msg = '';
  private lock = 0;

  constructor(private onEvent: (e: 'meow' | 'pick' | 'done') => void) { super('design'); }

  key(code: string) {
    if (this.cat > 0) { if (code === 'Space') { this.cat--; if (!this.cat) this.msg = '🐈 زعتر نزل… لحد إمتى؟'; this.render(); } return; }
    if (this.lock > 0) return;
    const n = Number(code.replace('Digit', '').replace('Numpad', ''));
    if (n < 1 || n > 3) return;
    this.picks.push(n - 1); this.onEvent('pick');
    this.msg = n - 1 === SLOTS[this.i].answer ? '👌 حلو' : '🤔 العميل مش هيحب ده';
    this.i++; this.lock = 0.5;
    this.render();
  }

  update(dt: number) {
    if (this.lock > 0 && (this.lock -= dt) <= 0) {
      if (this.i >= SLOTS.length) { this.onEvent('done'); return this.finish({ right: this.picks.filter((p, k) => p === SLOTS[k].answer).length, zaatar: this.zaatar }); }
      this.render();
    }
    if (this.cat === 0 && this.i < SLOTS.length && (this.nextCat -= dt) <= 0) {
      this.cat = 6; this.zaatar++; this.nextCat = 3 + Math.random() * 3;
      this.msg = '🐈 زعتر قعد على الكيبورد!!! (دوس مسافة كتير)'; this.onEvent('meow');
      if (this.picks.length && Math.random() < 0.5) { this.picks[this.picks.length - 1] = -1; this.msg += ' ومسح آخر اختيار!'; }
      this.render();
    }
  }

  render() {
    const slot = SLOTS[Math.min(this.i, SLOTS.length - 1)];
    const done = SLOTS.map((s, k) => `<div class="slot ${k < this.picks.length ? (this.picks[k] === s.answer ? 'ok' : 'bad') : ''}">${s.name}: ${k < this.picks.length ? (this.picks[k] < 0 ? 'ججججج 🐾' : s.options[this.picks[k]]) : '…'}</div>`).join('');
    this.root.innerHTML = `
      <h2>🎨 بوستر لشركة الإعلانات</h2>
      <div class="brief"><b>📋 البريف:</b> إعلان خصم ٥٠٪. ألوان البراند. صورة المنتج. خط واضح.</div>
      <div class="poster">${done}</div>
      ${this.cat > 0 ? `<div class="cat">🐈 زعتر على الكيبورد! <kbd>مسافة</kbd> × ${this.cat}</div>` : this.i < SLOTS.length ? `
        <div class="sub">اختار ${slot.name}:</div>
        ${slot.options.map((o, k) => `<button class="opt"><kbd>${k + 1}</kbd> ${o}</button>`).join('')}` : ''}
      <div class="row"><b>${this.msg}</b></div>`;
  }
}
