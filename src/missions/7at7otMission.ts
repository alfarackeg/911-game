import * as THREE from 'three';
import { isolateIds } from '../characters/characterData';
import { HER, HT_HANGUP, HT_INTRO, HT_ITEMS, HT_MSGS, htDone, type Msg } from '../dialogue/7at7otScripts';
import { NPC as NPC_NAMES } from '../dialogue/scripts';
import type { MissionHost, MissionLike, Objective } from './Mission';
import type { NPC } from '../npc/NPC';

// 7at7ot's mission, out in the streets: fetch the gang's order from the kiosk
// and bring it to the ahwa while his girlfriend keeps messaging. Replies are
// picked with 1/2/3 (number keys stop switching characters while a message is
// open); slow or bad replies raise her "upset" meter; full meter = she hangs up.

type Stage = 'locked' | 'intro' | 'errand' | 'done';
interface State { stage: Stage; items: number; upset: number; hangups: number; replies: number }

const KIOSK = new THREE.Vector3(-14, 0, 16.9);
const TABLE = new THREE.Vector3(0, 0, 2.4);
const REPLY_TIME = 6;

export class Mission7at7ot implements MissionLike {
  readonly id = 'errand';
  readonly owner = '7at7ot' as const;
  readonly locationId = null;
  readonly title = 'طلبات الشلة';
  readonly npcs: NPC[] = [];
  state: State = this.fresh();
  private bubble: HTMLDivElement;
  private msg: Msg | null = null;
  private msgT = 0;
  private nextMsg = 6;
  private order: number[] = [];
  private repliedAt = -1e9;

  constructor(private host: MissionHost & { dayStarted(): boolean }) {
    this.bubble = document.createElement('div');
    this.bubble.className = 'msg-bubble'; this.bubble.dir = 'rtl'; this.bubble.hidden = true;
    document.body.append(this.bubble);
    addEventListener('keydown', e => {
      if (!this.msg || this.host.current() !== this.owner) return;
      const n = Number(e.code.replace('Digit', '').replace('Numpad', ''));
      if (n >= 1 && n <= 3) this.reply(n - 1);
    });
    const add = host.interaction.add.bind(host.interaction);
    add({ position: () => KIOSK, radius: 2.2, enabled: () => this.isOwner && this.state.stage === 'errand' && this.state.items < 3,
      prompt: () => `اشتري: ${HT_ITEMS[this.state.items].name}`, action: () => this.buy() });
    add({ position: () => TABLE, radius: 2.2, enabled: () => this.isOwner && this.state.stage === 'errand' && this.state.items >= 3,
      prompt: () => 'حط الطلبات على الترابيزة', action: () => this.deliver() });
  }

  enter() {} // played out in the streets, no door
  fresh(): State { return { stage: 'locked', items: 0, upset: 30, hangups: 0, replies: 0 }; }
  private get isOwner() { return this.host.current() === this.owner; }
  started() { return this.state.stage !== 'locked'; }
  done() { return this.state.stage === 'done'; }
  /** Also swallow the key press that answered (Game reads it later in the same frame). */
  capturesDigits() { return !!this.msg || performance.now() - this.repliedAt < 400; }
  /** While on the errand, the kiosk counter belongs to this mission (not the usual chat with Hamdy). */
  claims(what: string) { return what === 'hamdy' && this.state.stage === 'errand' && this.state.items < 3; }

  private buy() {
    const item = HT_ITEMS[this.state.items];
    this.host.play('interact');
    this.host.converse([{ speaker: NPC_NAMES.hamdy, text: item.line }], KIOSK).then(() => {
      if (item.name === 'شاحن') { this.host.setStatus('7at7ot', 100); this.host.toast('🔋 البطارية ١٠٠٪… والمكالمة لسه شغالة'); }
      this.host.save();
    });
    this.state.items++;
    this.host.toast(`✔ ${item.name} (${this.state.items}/3)`, 1.6);
  }

  private deliver() {
    this.closeMsg();
    this.host.converse(htDone(this.state.hangups), TABLE).then(() => {
      this.state.stage = 'done';
      this.host.addFlag(this.state.hangups ? '7at7ot_hungup' : '7at7ot_smooth');
      this.host.play('success');
      this.host.toast('مهمة 7at7ot خلصت! 📱 (المكالمة لسه شغالة)', 3);
      this.host.save();
    });
  }

  private pickMsg() {
    if (!this.order.length) this.order = HT_MSGS.map((_, i) => i).sort(() => Math.random() - 0.5);
    this.msg = HT_MSGS[this.order.pop()!];
    this.msgT = REPLY_TIME;
    this.host.play('ring');
    this.host.char(this.owner).speedMul = 0.6; // replying while walking: slow and distracted
    this.renderMsg();
  }

  private reply(k: number) {
    if (!this.msg) return;
    const r = this.msg.replies[k];
    this.repliedAt = performance.now();
    this.state.upset = THREE.MathUtils.clamp(this.state.upset + r.effect, 0, 100);
    this.state.replies++;
    this.host.toast(r.effect < 0 ? '❤️' : r.effect >= 20 ? '😠 …' : '😐', 1);
    this.closeMsg();
    this.checkHangup();
  }

  private closeMsg() {
    this.msg = null;
    this.bubble.hidden = true;
    this.host.char(this.owner).speedMul = 1;
    this.nextMsg = 6 + Math.random() * 5;
  }

  private checkHangup() {
    if (this.state.upset < 100) return;
    this.state.hangups++;
    this.state.upset = 45;
    this.host.converse(HT_HANGUP, null);
  }

  private renderMsg() {
    if (!this.msg) return;
    const t = Math.max(0, this.msgT);
    this.bubble.innerHTML = `
      <div class="who">💬 ${HER}</div>
      <div class="text">${isolateIds(this.msg.text)}</div>
      ${this.msg.replies.map((r, i) => `<div class="rep"><kbd>${i + 1}</kbd> ${isolateIds(r.text)}</div>`).join('')}
      <div class="bar"><i style="width:${(t / REPLY_TIME) * 100}%"></i></div>`;
    this.bubble.hidden = false;
  }

  update(dt: number) {
    if (!this.isOwner) { if (this.msg) this.closeMsg(); return; }
    if (this.state.stage === 'locked' && this.host.dayStarted() && !this.host.busy()) {
      this.state.stage = 'intro';
      this.host.converse(HT_INTRO, null).then(() => { this.state.stage = 'errand'; this.host.save(); });
      return;
    }
    if (this.state.stage !== 'errand' || this.host.busy()) return;
    if (this.msg) {
      const before = Math.ceil(this.msgT * 4);
      this.msgT -= dt;
      if (this.msgT <= 0) { // ignored her: worst thing you can do
        this.state.upset = Math.min(100, this.state.upset + 15);
        this.host.toast('😤 سيبتها من غير رد', 1.4);
        this.closeMsg(); this.checkHangup();
      } else if (Math.ceil(this.msgT * 4) !== before) this.renderMsg();
    } else if ((this.nextMsg -= dt) <= 0) this.pickMsg();
    const battery = this.host.status('7at7ot');
    if (battery < 8 && Math.random() < dt * 0.1) this.host.toast('🪫 البطارية بتموت… الشاحن عند عم حمدي', 2);
  }

  target() {
    if (!this.isOwner || this.done() || this.state.stage === 'locked') return null;
    return this.state.items < 3 ? KIOSK : TABLE;
  }

  objective(): Objective | null {
    const s = this.state;
    if (s.stage !== 'errand') return null;
    return {
      title: `طلبات الشلة · زعلها ${'❤️'.repeat(Math.max(0, 5 - Math.round(s.upset / 20)))}${'💔'.repeat(Math.round(s.upset / 20))}`,
      items: [
        ...HT_ITEMS.map((it, i) => ({ label: it.name, done: s.items > i })),
        { label: 'وصّل الطلبات لترابيزة القهوة', done: false },
      ],
    };
  }

  restore(raw: unknown) {
    this.closeMsg();
    this.state = { ...this.fresh(), ...(raw as Partial<State> | undefined) };
    if (this.state.stage === 'intro') this.state.stage = 'locked';
  }
}

export const mission7at7ot = (h: MissionHost) => new Mission7at7ot(h as MissionHost & { dayStarted(): boolean });
