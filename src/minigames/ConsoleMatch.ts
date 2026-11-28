import { Minigame } from './Minigame';

// Abbasi on the PlayStation: a penalty shootout in "فيفو 26" (a parody football
// game). A power marker sweeps a bar: Space in the green zone scores. Thoughts
// of "ميندي" keep popping up; press M to snap out of it, or the next shot is lost.

export interface ConsoleResult { goals: number; shots: number; daydreams: number }

export class ConsoleMatch extends Minigame<ConsoleResult> {
  private shot = 0;
  private goals = 0;
  private x = 0;
  private dir = 1;
  private zone = [0.42, 0.6];
  private lock = 0;
  private msg = '';
  private dream = 0;          // > 0 while a Mindy thought is on screen
  private nextDream = 2.5;
  private daydreams = 0;
  private lostShot = false;

  constructor(private shots = 5, private onEvent: (e: 'goal' | 'miss' | 'dream') => void) { super('console'); this.newZone(); }

  private newZone() { const w = 0.16 - this.shot * 0.015, c = 0.25 + Math.random() * 0.5; this.zone = [c - w / 2, c + w / 2]; }

  key(code: string) {
    if (code === 'KeyM' && this.dream > 0) { this.dream = 0; this.msg = '💪 ركّز يا عباسي!'; this.render(); return; }
    if (code !== 'Space' || this.lock > 0) return;
    const inZone = this.x >= this.zone[0] && this.x <= this.zone[1];
    const scored = inZone && !this.lostShot && this.dream <= 0;
    if (scored) { this.goals++; this.msg = '⚽ جووووول!'; this.onEvent('goal'); }
    else { this.msg = this.dream > 0 || this.lostShot ? '💭 سرحت في ميندي… الكورة في المدرجات' : '🥅 الحارس مسكها'; this.onEvent('miss'); }
    this.shot++; this.lock = 1.2; this.lostShot = false; this.dream = 0;
    this.render();
  }

  update(dt: number) {
    if (this.lock > 0) {
      if ((this.lock -= dt) <= 0) {
        if (this.shot >= this.shots) return this.finish({ goals: this.goals, shots: this.shots, daydreams: this.daydreams });
        this.newZone(); this.msg = '';
      }
      this.render(); return;
    }
    const speed = 0.9 + this.shot * 0.18 + (this.dream > 0 ? 0.8 : 0);
    this.x += this.dir * speed * dt;
    if (this.x > 1) { this.x = 1; this.dir = -1; } if (this.x < 0) { this.x = 0; this.dir = 1; }
    if (this.dream > 0 && (this.dream -= dt) <= 0) { this.lostShot = true; this.msg = '💭 فضل سرحان…'; }
    if ((this.nextDream -= dt) <= 0) { this.dream = 2.2; this.daydreams++; this.nextDream = 3.5 + Math.random() * 3; this.onEvent('dream'); }
    this.render();
  }

  render() {
    const [a, b] = this.zone;
    this.root.innerHTML = `
      <h2>🎮 فيفو 26 · ضربات جزاء · ${this.goals} - ${this.shot - this.goals}</h2>
      <div class="sub">ضربة ${Math.min(this.shot + 1, this.shots)} من ${this.shots}. اضغط <kbd>مسافة</kbd> لما المؤشر يبقى في الأخضر.</div>
      <div class="pbar" dir="ltr"><div class="zone" style="left:${a * 100}%;width:${(b - a) * 100}%"></div><div class="mark" style="left:${this.x * 100}%"></div></div>
      ${this.dream > 0 ? `<div class="dream">💭 ميندي… <small>(اضغط <kbd>M</kbd> عشان تركّز)</small></div>` : ''}
      <div class="row"><b class="big">${this.msg}</b></div>
      <div class="hint">عباسي بيحاول يكسب الماتش… بس دماغه في GTA 6</div>`;
  }
}
