import * as THREE from 'three';
import { CHARACTERS, CHARACTER_IDS, type CharacterId } from '../characters/characterData';
import { Character } from '../characters/Character';
import { STATUS } from '../characters/status';
import { World } from '../world/World';
import { Input } from '../input/Input';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { Audio } from '../audio/Audio';
import { Dialogue, type Line, type Script } from '../dialogue/Dialogue';
import { INTRO, NPC as NPC_NAMES, PASSERBY_BARKS, aleppoTalk, doorTalk, dukhanTalk, friendTalk, kioskTalk, tataTalk, waiterTalk } from '../dialogue/scripts';
import { Interaction } from '../interaction/Interaction';
import { NPC, NPC_DEFS } from '../npc/NPC';
import { Prologue } from '../missions/Prologue';
import { WarehouseMission } from '../missions/WarehouseMission';
import { ferasMission } from '../missions/FerasMission';
import { diabloMission } from '../missions/DiabloMission';
import { badMission } from '../missions/BadMission';
import { mission7at7ot } from '../missions/7at7otMission';
import { ablenkenoMission } from '../missions/AblenkenoMission';
import { slavioMission } from '../missions/SlavioMission';
import { abdoMission } from '../missions/AbdoMission';
import { abbasiMission } from '../missions/AbbasiMission';
import { amrMission } from '../missions/AmrMission';
import { moamenMission } from '../missions/MoamenMission';
import type { MissionHost, MissionLike, Objective } from '../missions/Mission';
import { Minigame } from '../minigames/Minigame';
import { mergeWorld } from './merge';
import { EPILOGUE } from '../dialogue/epilogue';
import { UI } from '../ui/UI';
import { Save, type SaveData, type Settings } from '../save/Save';

/** Every friend's mission, in the order they appear in the overview. */
function createMissions(host: MissionHost): MissionLike[] {
  return [new WarehouseMission(host), ...MISSION_FACTORIES.map(f => f(host))];
}
/** Filled in as each friend's mission is added (see src/missions). */
const MISSION_FACTORIES: ((h: MissionHost) => MissionLike)[] = [ferasMission, diabloMission, badMission, mission7at7ot, ablenkenoMission, slavioMission, abdoMission, abbasiMission, amrMission, moamenMission];

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  private cam = new ThirdPersonCamera(this.camera);
  private input: Input;
  private world: World;
  private audio = new Audio();
  private dialogue = new Dialogue();
  private interaction = new Interaction();
  private ui: UI;
  private settings: Settings = Save.loadSettings();
  private chars = new Map<CharacterId, Character>();
  private status = {} as Record<CharacterId, number>;
  private npcs: NPC[] = [];
  private current: CharacterId = 'Nasr';
  private prologue = new Prologue();
  private flags = new Set<string>();
  private talks: Record<string, number> = {};
  private playing = false;
  private clock = new THREE.Clock();
  private autosave = 0;
  private wasGrounded = true;
  private markers = new Map<CharacterId, THREE.Mesh>();
  private plazaMarker: THREE.Mesh;
  private releasingPointer = false;
  private missions: MissionLike[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // desktop app: full native resolution; browser: capped for speed
    const desktop = new URLSearchParams(location.search).has('desktop');
    this.renderer.setPixelRatio(desktop ? devicePixelRatio : Math.min(devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.input = new Input(canvas);
    this.world = new World(this.scene);
    this.ui = new UI(this.settings);

    for (const id of CHARACTER_IDS) {
      this.chars.set(id, new Character(id, this.scene));
      this.status[id] = STATUS[id].start;
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0xffd32a }));
      m.rotation.x = Math.PI; this.scene.add(m); this.markers.set(id, m);
    }
    this.plazaMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), new THREE.MeshBasicMaterial({ color: 0xffd32a }));
    this.plazaMarker.position.set(0, 7, 0); this.scene.add(this.plazaMarker);
    for (const d of NPC_DEFS) this.npcs.push(new NPC(d, this.scene));

    this.registerInteractions();
    const host: MissionHost = {
      scene: this.scene, world: this.world, interaction: this.interaction,
      current: () => this.current, char: id => this.chars.get(id)!, nasr: () => this.chars.get('Nasr')!,
      converse: (s, p) => this.converse(s, p),
      toast: (t, sec) => this.ui.toast(t, sec), play: id => this.audio.play(id),
      snapCamera: yaw => { this.cam.snapTo(this.player.position); this.cam.yaw = yaw; },
      adjustStatus: (id, d) => { this.status[id] = THREE.MathUtils.clamp(this.status[id] + d, 0, 100); },
      setStatus: (id, v) => { this.status[id] = THREE.MathUtils.clamp(v, 0, 100); },
      status: id => this.status[id],
      save: () => this.saveGame(), busy: () => this.dialogue.active || !!Minigame.current,
      hasFlag: f => this.flags.has(f), addFlag: f => { this.flags.add(f); },
      dayStarted: () => this.prologue.state.stage === 'done',
      introDone: () => this.prologue.state.stage !== 'intro',
    };
    this.missions = createMissions(host);
    for (const m of this.missions) this.npcs.push(...m.npcs);
    Minigame.paused = () => !!this.ui.screen;
    this.wireUI(canvas);
    this.applySettings();
    addEventListener('resize', () => this.resize());
    this.resize();
    this.setupCulling();
    this.ui.setContinueEnabled(!!Save.load());
    this.ui.show('menu');
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private get player() { return this.chars.get(this.current)!; }

  // ---------------------------------------------------------------- performance
  /** Town is region -1; each interior is built 100 m apart starting at x = 200. */
  private regionOf(x: number) { return x < 150 ? -1 : Math.round((x - 200) / 100); }
  private staticParts: { obj: THREE.Object3D; region: number }[] = [];
  private lateParts: THREE.Object3D[] = [];   // groups that were empty at start (filled later)

  /**
   * Only draw the area the player is in (the town, or one interior), and push
   * every shader and texture to the GPU now so nothing compiles or uploads
   * mid-game when the camera turns.
   */
  private setupCulling() {
    const dynamic = new Set<THREE.Object3D>([this.plazaMarker, ...this.markers.values()]);
    for (const c of this.chars.values()) dynamic.add(c.model.group);
    for (const n of this.npcs) dynamic.add(n.model.group);
    const box = new THREE.Box3(), centre = new THREE.Vector3();
    for (const obj of this.scene.children) {
      if (dynamic.has(obj) || obj.userData.noCull || (obj as THREE.Light).isLight || obj === this.world.sun.target) continue;
      box.setFromObject(obj);
      if (box.isEmpty()) { this.lateParts.push(obj); continue; }
      this.staticParts.push({ obj, region: this.regionOf(box.getCenter(centre).x) });
    }
    // bake each region's static plain-colour geometry into a few meshes
    const regions = new Set(this.staticParts.map(p => p.region));
    for (const r of regions) {
      const parts = this.staticParts.filter(p => p.region === r).map(p => p.obj);
      for (const m of mergeWorld(parts, this.scene)) this.staticParts.push({ obj: m, region: r });
    }
    this.renderer.compile(this.scene, this.camera);
    this.scene.traverse(o => {
      const mats = (o as THREE.Mesh).material;
      for (const m of Array.isArray(mats) ? mats : mats ? [mats] : []) {
        const map = (m as THREE.MeshBasicMaterial).map;
        if (map) this.renderer.initTexture(map);
      }
    });
  }

  private cull() {
    const pr = this.regionOf(this.player.position.x);
    for (const s of this.staticParts) s.obj.visible = s.region === pr;
    const box = new THREE.Box3(), centre = new THREE.Vector3();
    for (const o of this.lateParts) {
      box.setFromObject(o);
      o.visible = box.isEmpty() || this.regionOf(box.getCenter(centre).x) === pr;
    }
    for (const c of this.chars.values()) if (this.regionOf(c.position.x) !== pr) c.model.group.visible = false;
    for (const n of this.npcs) n.model.group.visible = this.regionOf(n.position.x) === pr;
  }

  // ---------------------------------------------------------------- setup
  private registerInteractions() {
    for (const id of CHARACTER_IDS) {
      const c = this.chars.get(id)!;
      this.interaction.add({
        position: () => c.position, radius: 2.4, enabled: () => id !== this.current,
        prompt: () => `اتكلم مع ${id}`,
        action: () => {
          const key = `${this.current}>${id}`;
          const n = this.talks[key] ?? 0; this.talks[key] = n + 1;
          this.converse(friendTalk(this.current, id, n), c.position);
        },
      });
    }
    const sayed = this.npcs.find(n => n.def.name === 'sayed')!;
    this.interaction.add({
      position: () => sayed.position, radius: 2.6, prompt: () => 'اتكلم مع أبو ملك',
      action: () => this.converse(waiterTalk(this.current, this.flags), sayed.position),
    });
    const hamdy = this.npcs.find(n => n.def.name === 'hamdy')!;
    this.interaction.add({
      position: () => hamdy.position, radius: 2.6, prompt: () => 'اتكلم مع عم طارق',
      enabled: () => !this.missions.some(m => m.owner === this.current && m.claims?.('hamdy')),
      action: async () => {
        await this.converse(kioskTalk(this.current), hamdy.position);
        if (this.current === '7at7ot') { this.status['7at7ot'] = 100; this.ui.toast('البطارية ١٠٠٪… والمكالمة لسه شغالة'); }
        if (this.current === 'Ablenkeno') { this.status.Ablenkeno = 100; this.ui.toast('البيبسي ١٠٠٪ 🥤'); }
      },
    });
    for (const [name, label, talk, after] of [
      ['aleppo', 'اطلب من حلب الشهباء', aleppoTalk, () => this.ui.toast('🥙 صحتين', 1.4)],
      ['tata', 'اطلب من طأطأ', tataTalk, () => this.ui.toast('🍔 صحتين', 1.4)],
      ['dukhan', 'اتكلم مع صاحب دخان', dukhanTalk, () => { if (this.current === '7at7ot') this.ui.toast('🪑 حتحوت رجع لدكته', 1.4); }],
    ] as const) {
      const npc = this.npcs.find(n => n.def.name === name)!;
      this.interaction.add({
        position: () => npc.position, radius: 2.6, prompt: () => label,
        action: async () => { await this.converse(talk(this.current), npc.position); after(); },
      });
    }
    for (const loc of this.world.locations) {
      if (['ahwa', 'kiosk', 'aleppo', 'tata', 'dukhan', 'microbus', 'tanta', 'pitch'].includes(loc.id) && !this.missions.some(m => m.locationId === loc.id)) continue;
      // a friend's own place opens for them once the prologue is done
      const mission = () => this.missions.find(m => m.locationId === loc.id);
      const opens = () => { const m = mission(); return !!m && this.current === m.owner && this.prologue.state.stage === 'done'; };
      this.interaction.add({
        position: () => loc.door, radius: 2.2, enabled: () => !this.missions.some(m => m.claims?.('door:' + loc.id)),
        prompt: () => opens() ? `ادخل ${loc.name}` : mission() ? `${loc.name} (مكان ${mission()!.owner})` : `${loc.name} (قريبًا)`,
        action: () => {
          if (opens()) return mission()!.enter();
          this.audio.play('door'); this.converse(doorTalk(this.current, loc.id), null);
        },
      });
    }
  }

  private wireUI(canvas: HTMLCanvasElement) {
    canvas.addEventListener('click', () => {
      if (!this.playing || this.ui.screen) return;
      this.audio.unlock();
      if (!this.input.locked) this.input.lock();
      else if (this.dialogue.active) this.dialogue.advance();
    });
    document.addEventListener('pointerlockchange', () => {
      // Browsers swallow the Esc key that releases pointer lock, so treat the release as "pause".
      if (!this.input.locked && this.playing && !this.ui.screen && !this.releasingPointer) this.ui.show('pause');
      this.releasingPointer = false;
    });
    this.ui.onAction = a => {
      this.audio.unlock();
      if (a === 'new') this.newGame();
      if (a === 'continue') this.loadGame();
      if (a === 'resume') this.resume();
      if (a === 'switch') this.ui.show('switcher');
      if (a === 'save') { this.saveGame(); this.ui.toast('اتحفظت ✔'); this.resume(); }
      if (a === 'load') this.loadGame();
      if (a === 'menu') { this.saveGame(); this.playing = false; this.ui.setHud(false); this.ui.setContinueEnabled(!!Save.load()); this.ui.show('menu'); }
    };
    this.ui.onSwitch = id => { this.switchTo(id); this.resume(); };
    this.ui.onSettings = () => this.applySettings();
    this.dialogue.onLine = l => this.onDialogueLine(l);
    this.dialogue.onBlip = () => this.audio.play('blip');
    this.dialogue.onFlag = f => this.flags.add(f);
  }

  private applySettings() {
    this.audio.sfxVolume = this.settings.sfx;
    this.audio.musicVolume = this.settings.music;
    this.audio.applyVolumes();
    this.cam.sensitivity = this.settings.sensitivity;
    Save.writeSettings(this.settings);
  }

  private resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- game flow
  private newGame() {
    Save.clear();
    this.flags.clear(); this.talks = {};
    this.prologue.state = { stage: 'intro' };
    for (const m of this.missions) m.restore(undefined);
    for (const id of CHARACTER_IDS) {
      const [x, z] = CHARACTERS[id].spawn;
      this.chars.get(id)!.setState({ x, y: 0, z, heading: Math.atan2(-x, -z) });
      this.status[id] = STATUS[id].start;
    }
    this.start('Nasr');
  }

  private loadGame() {
    const data = Save.load();
    if (!data) return this.newGame();
    this.flags = new Set(data.flags); this.talks = data.talks ?? {};
    // older saves opened the day with a gathering; that part is gone now
    this.prologue.state = { stage: data.prologue?.stage === 'intro' ? 'intro' : 'done' };
    for (const id of CHARACTER_IDS) {
      const s = data.characters[id];
      if (s) { this.chars.get(id)!.setState(s); this.status[id] = s.status; }
    }
    const saved = data.missions ?? (data.warehouse ? { warehouse: data.warehouse } : {});
    for (const m of this.missions) m.restore(saved[m.id]);
    this.start(data.current);
    this.ui.toast('رجعنا تاني 👋');
  }

  private start(id: CharacterId) {
    this.playing = true;
    this.ui.setHud(true);
    this.switchTo(id, true);
    this.resume();
    if (this.prologue.state.stage === 'intro') this.runIntro();
  }

  private resume() {
    this.ui.show(null);
    this.input.lock();
  }

  private async runIntro() {
    await this.dialogue.play(INTRO);
    this.prologue.state.stage = 'done';
    this.saveGame();
  }

  /** Friends who finished their mission and made it to the ahwa (sticky, saved as flags). */
  private arrived(id: CharacterId) { return this.flags.has('ahwa:' + id); }
  private missionDone(id: CharacterId) { return this.missions.find(m => m.owner === id)?.done() ?? true; }

  /** The current friend's mission, then "go to the ahwa", plus the overview of everyone's day. */
  private dayObjective(): Objective {
    if (this.flags.has('epilogue')) return { title: 'يوم عادي جدًا… خلص 🎉', items: [{ label: 'لف في المدينة براحتك', done: true }] };
    const mine = this.missions.find(m => m.owner === this.current);
    if (mine && mine.started() && !mine.done()) { const o = mine.objective(); if (o) return o; }
    const n = CHARACTER_IDS.filter(id => this.arrived(id)).length;
    if (this.missionDone(this.current) && !this.arrived(this.current)) return {
      title: '☕ روح القهوة', items: [{ label: `خلصت مشوارك. اتمشى للقهوة واستنى الشلة (${n}/${CHARACTER_IDS.length} وصلوا)`, done: false }],
    };
    return {
      title: `يوم الشلة: على القهوة ${n}/${CHARACTER_IDS.length} · F للتبديل`,
      items: this.missions.map(m => ({
        label: `${m.owner}: ${m.done() ? (this.arrived(m.owner) ? 'على القهوة ☕' : 'خلص، في الطريق للقهوة') : m.title}`,
        done: this.arrived(m.owner),
      })),
    };
  }

  private async runEpilogue() {
    this.flags.add('epilogue');
    CHARACTER_IDS.forEach((id, i) => {
      const a = ((i + 0.5) / CHARACTER_IDS.length) * Math.PI * 2;
      const c = this.chars.get(id)!;
      c.setState({ x: Math.sin(a) * 4.6, y: 0, z: 2.2 + Math.cos(a) * 4.6, heading: 0 });
      c.faceTowards(new THREE.Vector3(0, 0, 2.2));
    });
    this.cam.setDialogueFocus(new THREE.Vector3(0, 0, 2.2), 11, 0.5); // group scene: pull back
    this.cam.yaw = 0;
    await this.dialogue.play(EPILOGUE(this.flags));
    this.cam.setDialogueFocus(null);
    this.audio.play('success');
    this.ui.toast('خلصت اللعبة! 🎉 يوم عادي جدًا', 4);
    this.saveGame();
  }

  switchTo(id: CharacterId, instant = false) {
    const prev = this.player;
    prev.anchor.copy(prev.position);
    prev.onFootstep = undefined;
    prev.velocity.set(0, prev.velocity.y, 0);
    this.current = id;
    const p = this.player;
    p.onFootstep = () => this.audio.play('step');
    p.wanderTarget = null;
    if (instant) { this.cam.snapTo(p.position); this.cam.yaw = p.heading + Math.PI; }
    this.ui.setCharacter(id);
    if (!instant) { this.audio.play('switch'); this.ui.toast(`دلوقتي إنت ${id}`, 1.4); } // toast() shows the Arabic name
  }

  private async converse(script: Script, partner: THREE.Vector3 | null) {
    if (this.dialogue.active) return;
    this.player.model.playInteract();
    this.audio.play('interact');
    if (partner) {
      this.player.faceTowards(partner);
      this.cam.setDialogueFocus(partner.clone().add(this.player.position).multiplyScalar(0.5));
      for (const c of this.chars.values()) if (c.position === partner) c.faceTowards(this.player.position);
    }
    await this.dialogue.play(script);
    this.cam.setDialogueFocus(null);
    for (const c of this.chars.values()) c.model.setExpression('neutral');
    for (const n of this.npcs) n.model.setExpression('neutral');
  }

  private onDialogueLine(l: Line) {
    if (l.sfx) this.audio.play(l.sfx);
    const t = Dialogue.talkTime(l.text);
    const c = this.chars.get(l.speaker as CharacterId);
    if (c) { c.model.talk(t); c.model.setExpression(l.expression ?? 'neutral'); return; }
    const npcKey = (Object.keys(NPC_NAMES) as (keyof typeof NPC_NAMES)[]).find(k => NPC_NAMES[k] === l.speaker);
    const npc = npcKey && this.npcs.find(n => n.def.name === npcKey);
    if (npc) { npc.model.talk(t); npc.model.setExpression(l.expression ?? 'neutral'); }
  }

  private saveGame() {
    const characters: SaveData['characters'] = {};
    for (const id of CHARACTER_IDS) characters[id] = { ...this.chars.get(id)!.getState(), status: this.status[id] };
    Save.write({
      version: 1, savedAt: Date.now(), current: this.current, characters,
      prologue: { ...this.prologue.state },
      flags: [...this.flags], talks: this.talks,
      missions: Object.fromEntries(this.missions.map(m => [m.id, m.state])),
    });
  }

  // ---------------------------------------------------------------- per frame
  private fpsFrames = 0;
  private fpsTime = 0;
  private fpsEl = document.getElementById('fps')!;

  private frame() {
    const raw = this.clock.getDelta();
    const dt = Math.min(raw, 0.05);
    this.fpsFrames++; this.fpsTime += raw;
    if (this.fpsTime >= 0.5) { this.fpsEl.textContent = `${Math.round(this.fpsFrames / this.fpsTime)} FPS`; this.fpsFrames = 0; this.fpsTime = 0; }
    if (this.playing) this.update(dt);
    this.audio.update();
    this.renderer.render(this.scene, this.camera);
    this.input.endFrame();
  }

  private handleKeys() {
    const k = (c: string) => this.input.wasPressed(c);
    const screen = this.ui.screen;
    if (k('F3')) this.fpsEl.hidden = !this.fpsEl.hidden;
    if (Minigame.current && !screen) { // minigames own the keyboard (except Esc = pause)
      if (k('Escape')) { this.releasingPointer = true; this.input.unlock(); this.ui.show('pause'); }
      return;
    }
    if (k('Escape')) {
      if (this.ui.back()) return;
      if (screen === 'pause' || screen === 'switcher') return this.resume();
      if (!screen) { this.releasingPointer = true; this.input.unlock(); this.ui.show('pause'); }
      return;
    }
    if (k('KeyH') && (!screen || screen === 'help')) {
      if (screen === 'help') this.ui.back(); else { this.releasingPointer = true; this.input.unlock(); this.ui.show('pause'); this.ui.show('help'); }
      return;
    }
    if (k('KeyF') && !this.dialogue.active && (!screen || screen === 'switcher')) {
      if (screen === 'switcher') return this.resume();
      this.releasingPointer = true; this.input.unlock(); this.ui.show('switcher'); return;
    }
    const digitsTaken = this.missions.some(m => m.owner === this.current && m.capturesDigits?.());
    const switchCodes = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus'];
    for (let i = 0; i < CHARACTER_IDS.length; i++) if (k(switchCodes[i]) && !digitsTaken) {
      if (this.dialogue.waitingForChoice) { if (i < 6) this.dialogue.pickChoice(i); continue; }
      else if ((!screen || screen === 'switcher') && !this.dialogue.active) {
        if (CHARACTER_IDS[i] !== this.current) this.switchTo(CHARACTER_IDS[i]);
        if (screen) this.resume();
      }
    }
  }

  private update(dt: number) {
    this.handleKeys();
    this.ui.update(dt);
    this.ui.setClickHint(!this.input.locked && !this.ui.screen);
    if (this.ui.screen) return; // paused

    this.dialogue.update(dt);
    Minigame.current?.update(dt);
    const talking = this.dialogue.active || !!Minigame.current;
    if (talking && (this.input.wasPressed('KeyE') || this.input.wasPressed('Space') || this.input.wasPressed('Enter'))) this.dialogue.advance();

    // Player movement (camera-relative)
    const move = new THREE.Vector3();
    if (!talking) {
      const { forward, right } = this.cam.basis();
      if (this.input.isDown('KeyW')) move.add(forward);
      if (this.input.isDown('KeyS')) move.sub(forward);
      if (this.input.isDown('KeyD')) move.add(right);
      if (this.input.isDown('KeyA')) move.sub(right);
    }
    const running = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    const p = this.player;
    const vyBefore = p.velocity.y;
    const canJump = !talking && !this.missions.some(m => m.owner === this.current && m.blocksJump?.()); // e.g. carrying something heavy
    const driven = this.missions.some(m => m.owner === this.current && m.controlsPlayer?.());
    if (!driven) p.control(dt, move, running, canJump && this.input.wasPressed('Space'), this.world);
    if (this.wasGrounded && !p.grounded && p.velocity.y > 0) this.audio.play('jump');
    if (!this.wasGrounded && p.grounded && vyBefore < -6) this.audio.play('land');
    this.wasGrounded = p.grounded;

    for (const c of this.chars.values()) if (c !== p) {
      c.simulate(dt, this.world, c.id === '7at7ot' && !talking); // 7at7ot paces while on the phone
      if (!talking && c.position.distanceTo(p.position) < 3) c.faceTowards(p.position);
    }
    for (const n of this.npcs) {
      n.update(dt, this.world, p.position, talking);
      if (n.def.barks && !talking && n.barkCooldown <= 0 && n.position.distanceTo(p.position) < 3) {
        n.barkCooldown = 25;
        n.model.talk(1);
        this.ui.toast(`${NPC_NAMES.passerby}: ${PASSERBY_BARKS[Math.floor(Math.random() * PASSERBY_BARKS.length)]}`, 3);
      }
    }

    // Status meters
    for (const id of CHARACTER_IDS) {
      this.status[id] = STATUS[id].tick(this.status[id], dt, id === this.current, running && move.lengthSq() > 0);
    }
    this.ui.setStatus(this.status[this.current]);

    // Interaction prompt
    const near = talking ? null : this.interaction.nearest(p.position, p.heading);
    this.ui.setPrompt(near ? near.prompt() : null);
    if (near && this.input.wasPressed('KeyE')) near.action();

    // Mission
    this.prologue.update(this.chars, this.world);
    for (const m of this.missions) m.update(dt);
    const dayOn = this.prologue.state.stage === 'done';
    const ended = this.flags.has('epilogue');
    // a friend who's done with their mission and reaches the ahwa stays there for the night
    if (dayOn && !ended) for (const id of this.prologue.present) {
      if (this.arrived(id) || !this.missionDone(id) || talking) continue;
      this.flags.add('ahwa:' + id);
      const n = CHARACTER_IDS.filter(x => this.arrived(x)).length;
      this.audio.play('success');
      this.ui.toast(n === CHARACTER_IDS.length ? 'الشلة كلها على القهوة! 🌙' : `${id} وصل القهوة ☕ (${n}/${CHARACTER_IDS.length})`, 2.4);
      if (id !== this.current) this.chars.get(id)!.anchor.copy(this.chars.get(id)!.position);
      this.saveGame();
    }
    const allHere = CHARACTER_IDS.every(id => this.arrived(id));
    if (dayOn && allHere && !ended && !talking) this.runEpilogue();
    // the day gets later with every finished mission; the night out is at 1
    const doneCount = this.missions.filter(m => m.done()).length;
    this.world.setTimeOfDay(ended || allHere ? 1 : 0.85 * doneCount / this.missions.length);
    this.ui.setObjective(talking || !dayOn ? null : this.dayObjective());
    const t = performance.now() / 1000;
    const mine = this.missions.find(m => m.owner === this.current);
    const goAhwa = dayOn && !ended && this.missionDone(this.current) && !this.arrived(this.current);
    const guide = dayOn && !ended && !goAhwa && mine ? mine.target() : null;
    this.plazaMarker.visible = goAhwa || !!guide;
    this.plazaMarker.rotation.y = t * 2;
    if (guide) this.plazaMarker.position.set(guide.x, 3.4 + Math.sin(t * 3) * 0.2, guide.z);
    else this.plazaMarker.position.set(0, 7 + Math.sin(t * 3) * 0.3, 0);
    this.plazaMarker.scale.setScalar(guide ? 0.45 : 1);
    for (const [id, m] of this.markers) {
      const c = this.chars.get(id)!;
      m.visible = dayOn && !ended && id !== this.current && this.missionDone(id) && !this.arrived(id) && !this.dialogue.active;
      m.position.set(c.position.x, c.position.y + 3 + Math.sin(t * 4) * 0.15, c.position.z);
    }

    this.cam.update(dt, p.position, this.input, this.world.cameraBlockers);
    // hide friends standing between the camera and the player (they'd fill the screen)
    const camPos = this.camera.position, toPlayer = p.position.clone().setY(p.position.y + 1.2).sub(camPos);
    for (const c of this.chars.values()) {
      if (c === p) { c.model.group.visible = true; continue; }
      const rel = c.position.clone().setY(c.position.y + 1.2).sub(camPos);
      const along = rel.dot(toPlayer) / toPlayer.lengthSq();
      const off = rel.clone().sub(toPlayer.clone().multiplyScalar(along)).length();
      c.model.group.visible = !(along > 0 && along < 0.95 && off < 0.9 && rel.length() < 4);
    }
    this.cull();
    this.world.followSun(p.position);
    this.audio.update();

    if ((this.autosave += dt) > 15 && !talking) { this.autosave = 0; this.saveGame(); }
  }
}
