import { Minigame } from './Minigame';

// Slavio dancing in front of the police car: arrows scroll toward a line;
// press the matching arrow key when each one reaches it.

const KEYS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'] as const;
const ICON: Record<string, string> = { ArrowLeft: '⬅️', ArrowUp: '⬆️', ArrowDown: '⬇️', ArrowRight: '➡️' };
const MOVES = 12, SPEED = 0.45; // lane units per second (1 = full lane)

export interface DanceResult { hits: number; total: number }

export class Dance extends Minigame<DanceResult> {
  private notes: { key: string; t: number; done: boolean; hit: boolean }[] = [];
  private time = 0;
  private hits = 0;
  private flash = '';

  constructor(private onHit: (good: boolean) => void) {
    super('dance');
    for (let i = 0; i < MOVES; i++) this.notes.push({ key: KEYS[Math.floor(Math.random() * 4)], t: 1.2 + i * 0.9, done: false, hit: false });
  }

  key(code: string) {
    if (!KEYS.includes(code as typeof KEYS[number])) return;
    const n = this.notes.find(x => !x.done && Math.abs(x.t - this.time) < 0.32);
    if (n && n.key === code) { n.done = n.hit = true; this.hits++; this.flash = ['🕺 جااامد!', '🔥 الله!', '😂 يا راجل!'][this.hits % 3]; this.onHit(true); }
    else { this.flash = '😵 لخبطة!'; this.onHit(false); if (n) n.done = true; }
    this.render();
  }

  update(dt: number) {
    this.time += dt;
    for (const n of this.notes) if (!n.done && this.time - n.t > 0.32) { n.done = true; this.flash = '😶 فاتت'; }
    if (this.notes.every(n => n.done) && this.time > this.notes[this.notes.length - 1].t + 0.6) return this.finish({ hits: this.hits, total: MOVES });
    this.render();
  }

  render() {
    const lane = this.notes.filter(n => !n.done && n.t - this.time < 1 / SPEED).map(n => {
      const pos = (n.t - this.time) * SPEED; // 0 = at the line
      return `<span class="note" style="left:${8 + pos * 84}%">${ICON[n.key]}</span>`;
    }).join('');
    this.root.innerHTML = `
      <h2>🕺 سلافيو بيرقص قدام عربية البوليس</h2>
      <div class="sub">اضغط السهم لما يوصل للخط. <b>${this.hits}/${MOVES}</b></div>
      <div class="lane" dir="ltr"><div class="hitline"></div>${lane}</div>
      <div class="row"><b class="big">${this.flash}</b></div>
      <div class="hint">الأسهم ⬅️ ⬆️ ⬇️ ➡️ · الأمين بيتفرج… والسواق بيستغفر</div>`;
  }
}
