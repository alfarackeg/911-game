import '@fontsource/cairo/arabic-800.css';
import '@fontsource/cairo/latin-800.css';
import * as THREE from 'three';
import { CHARACTERS, type CharacterId } from './characters/characterData';
import { CharacterModel, type Expression } from './characters/CharacterModel';
import { NasrModel } from './characters/models/NasrModel';
import { FerasModel } from './characters/models/FerasModel';
import { DiabloModel } from './characters/models/DiabloModel';

// Dev-only turnaround sheet for reviewing a character design. Not part of the game build.
const W = 1200, H = 900, CELL = 300;
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.setSize(W, H);
renderer.setScissorTest(true);
renderer.shadowMap.enabled = true;

// ?char=Feras etc. picks whose sheet to show
const id = (new URLSearchParams(location.search).get('char') ?? 'Nasr') as CharacterId;
const MODELS: Partial<Record<CharacterId, new (d: typeof CHARACTERS.Nasr) => CharacterModel>> = { Nasr: NasrModel, Feras: FerasModel, Diablo: DiabloModel };
const Model = MODELS[id] ?? CharacterModel;
const def = { ...CHARACTERS[id], width: 1, height: 1 };
document.querySelector('h1')!.firstChild!.textContent = id + ' ';
interface Cell { label: string; build: () => CharacterModel; rot: number; close?: boolean; expr?: Expression; hat?: boolean; walk?: boolean }
const cells: Cell[] = [
  { label: 'أمام · Front', build: () => new Model(def), rot: 0 },
  { label: 'ثلاثة أرباع · 3/4', build: () => new Model(def), rot: 0.65 },
  { label: 'جنب · Side', build: () => new Model(def), rot: Math.PI / 2 },
  { label: 'ضهر · Back', build: () => new Model(def), rot: Math.PI },
  { label: 'عادي (مش مبسوط) · Neutral', build: () => new Model(def), rot: 0.35, close: true, expr: 'neutral' },
  { label: 'مبسوط · Happy', build: () => new Model(def), rot: 0.35, close: true, expr: 'happy' },
  { label: 'متضايق · Annoyed', build: () => new Model(def), rot: 0.35, close: true, expr: 'annoyed' },
  { label: 'مصدوم · Shocked', build: () => new Model(def), rot: 0.35, close: true, expr: 'shocked' },
  { label: id === 'Nasr' ? 'الخوذة في الشغل · Hard hat on' : 'ثلاثة أرباع (ضهر) · 3/4 back', rot: id === 'Nasr' ? 0.5 : 2.4, build: () => new Model(def), hat: id === 'Nasr' },
  { label: id === 'Nasr' ? 'الخوذة · Close-up' : 'جنب · Profile close-up', rot: id === 'Nasr' ? 0.5 : 1.3, build: () => new Model(def), hat: id === 'Nasr', close: true },
  { label: 'ماشي · Walking', build: () => new Model(def), rot: 0.8, walk: true },
  { label: 'القديم (مؤقت) · Old placeholder', build: () => new CharacterModel(CHARACTERS[id]), rot: 0.5 },
];

const wrap = document.getElementById('wrap')!;
const scenes = cells.map((c, i) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(i >= 4 && i < 8 ? 0xf3e6d0 : 0xdff0f7);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x9a8a70, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 4, 4); sun.castShadow = true; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshLambertMaterial({ color: 0xd8c49a }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const model = c.build();
  model.group.rotation.y = c.rot;
  if (c.expr) model.setExpression(c.expr);
  if (c.hat && model instanceof NasrModel) model.wearHardHat(true);
  scene.add(model.group);
  const cam = new THREE.PerspectiveCamera(c.close ? 22 : 32, 1, 0.1, 50);
  if (c.close) { cam.position.set(0, 1.72, 3.7); cam.lookAt(0, 1.66, 0); } else { cam.position.set(0, 1.4, 5.4); cam.lookAt(0, 1.08, 0); }
  const head = (model as unknown as { head: THREE.Group }).head;
  if (new URLSearchParams(location.search).has('noblink')) head.userData.blinkIn = 1e9;
  const el = document.createElement('div'); el.className = 'cell';
  el.style.left = `${(i % 4) * CELL}px`; el.style.top = `${Math.floor(i / 4) * CELL}px`;
  el.innerHTML = `<span>${c.label}</span>`; wrap.append(el);
  return { scene, cam, model, c };
});

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  scenes.forEach(({ scene, cam, model, c }, i) => {
    model.update(dt, c.walk ? 4 : 0, true, 0);
    const x = (i % 4) * CELL, y = H - (Math.floor(i / 4) + 1) * CELL;
    renderer.setViewport(x, y, CELL, CELL); renderer.setScissor(x, y, CELL, CELL);
    renderer.render(scene, cam);
  });
});
