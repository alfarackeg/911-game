import { Minigame } from './Minigame';

// Feras's keypad phone: type the target word with old-school multi-tap
// (2=abc, 3=def … 9=wxyz) while the sergeant isn't looking. Q / Space hides
// the phone. Caught with the phone out = a strike (and lost leave hours).

const KEYS: Record<string, string> = { '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz' };
type Watch = 'away' | 'turning' | 'looking';

export interface KeypadResult { sent: boolean; strikes: number }

export class KeypadText extends Minigame<KeypadResult> {
  private text = '';
  private pendingKey = '';
  private pendingIdx = 0;
  private pendingT = 0;
  private phoneOut = true;
  private watch: Watch = 'away';
  private watchT = 5;
  private strikes = 0;
  private flash = '';
  private flashT = 0;

  constructor(private target: string, private onCaught: () => void, private maxStrikes = 3) { super('keypad'); }

  private commit() {
    if (this.pendingKey) this.text += KEYS[this.pendingKey][this.pendingIdx];
    this.pendingKey = ''; this.pendingIdx = 0;
  }

  key(code: string) {
    if (code === 'KeyQ' || code === 'Space') { this.phoneOut = !this.phoneOut; this.render(); return; }
    if (!this.phoneOut) return;
    const d = code.replace('Digit', '').replace('Numpad', '');
    if (KEYS[d]) {
      if (this.pendingKey === d) this.pendingIdx = (this.pendingIdx + 1) % KEYS[d].length;
      else { this.commit(); this.pendingKey = d; this.pendingIdx = 0; }
      this.pendingT = 1;
    } else if (code === 'Backspace') {
      if (this.pendingKey) { this.pendingKey = ''; } else this.text = this.text.slice(0, -1);
    } else if (code === 'Enter' || code === 'NumpadEnter') {
      this.commit();
      if (this.text === this.target) return this.finish({ sent: true, strikes: this.strikes });
      this.say('الكلمة غلط! المفروض: ' + this.target);
    }
    this.render();
  }

  private say(s: string) { this.flash = s; this.flashT = 1.8; }

  update(dt: number) {
    if (this.pendingKey && (this.pendingT -= dt) <= 0) { this.commit(); this.render(); }
    if (this.flashT > 0 && (this.flashT -= dt) <= 0) { this.flash = ''; this.render(); }
    this.watchT -= dt;
    if (this.watchT <= 0) {
      if (this.watch === 'away') { this.watch = 'turning'; this.watchT = 0.9; }
      else if (this.watch === 'turning') { this.watch = 'looking'; this.watchT = 1.8 + Math.random() * 1.5; }
      else { this.watch = 'away'; this.watchT = 3 + Math.random() * 3.5; }
      this.render();
    }
    if (this.watch === 'looking' && this.phoneOut) {
      this.strikes++; this.text = ''; this.pendingKey = ''; this.phoneOut = false;
      this.onCaught();
      this.say(`اتمسكت! (${this.strikes}/${this.maxStrikes}) الرسالة اتمسحت`);
      if (this.strikes >= this.maxStrikes) return this.finish({ sent: false, strikes: this.strikes });
      this.render();
    }
  }

  render() {
    const typed = this.text + (this.pendingKey ? `<u>${KEYS[this.pendingKey][this.pendingIdx]}</u>` : '');
    const watch = { away: '🙈 الشاويش مدّي ضهره… اكتب!', turning: '⚠️ الشاويش بيلف! خبّي الموبايل (Q)', looking: '👀 الشاويش بيبص!' }[this.watch];
    const keypad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(k =>
      `<div class="k ${k === this.pendingKey ? 'on' : ''}"><b>${k}</b><small>${KEYS[k] ?? ''}</small></div>`).join('');
    this.root.innerHTML = `
      <h2>📟 الموبايل أبو زراير</h2>
      <div class="sub">اكتب <b dir="ltr">${this.target}</b> وابعتها (<kbd>Enter</kbd>). كل زرار يتداس كذا مرة: <kbd>8</kbd>=t · <kbd>2</kbd>=a · <kbd>6</kbd>=m. خبّي/طلّع الموبايل <kbd>Q</kbd></div>
      <div class="row"><div class="big ${this.watch === 'away' ? 'good' : 'warn'}">${watch}</div></div>
      <div class="phone ${this.phoneOut ? '' : 'hidden'}">
        <div class="screen" dir="ltr">${this.phoneOut ? (typed || '<span class="ph">…</span>') : '🫥 (الموبايل في الجيب)'}</div>
        <div class="pad" dir="ltr">${keypad}</div>
      </div>
      <div class="row"><span>مرات الإمساك: ${'❌'.repeat(this.strikes)}${'▫️'.repeat(this.maxStrikes - this.strikes)}</span>
      ${this.flash ? `<span class="warn">${this.flash}</span>` : ''}</div>`;
  }
}
