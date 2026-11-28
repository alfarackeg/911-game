import { TEX_H, TEX_W, ellipse, fx, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// Ablenkeno's face, painted from his photos: long face, thick arched brows,
// eyes that look slightly down, short stubbly beard along the jaw with a thin
// mustache and a darker chin, friendly smirk, high fade under a wavy top.

export const ABLENKENO_SKIN = '#cf9d7c';
const SKIN_SHADE = '#b78769';
const HAIR = '#1f1712';

const mirror = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => [-a, b]);

export function paintAblenkenoStatic(g: Ctx) {
  const r = rng(3141);
  g.fillStyle = ABLENKENO_SKIN; g.fillRect(0, 0, TEX_W, TEX_H);
  const jaw = g.createLinearGradient(0, fx(0, 42).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(130,80,58,0)'); jaw.addColorStop(1, 'rgba(130,80,58,0.4)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 42).y, TEX_W, TEX_H);

  // hair: dark top, fade on the sides/back, slightly lined-up front
  g.fillStyle = HAIR; g.fillRect(0, 0, TEX_W, fx(0, -35).y);
  const fade = document.createElement('canvas'); fade.width = TEX_W; fade.height = TEX_H;
  const f = fade.getContext('2d')!;
  const top = fx(0, -37).y, bottom = fx(0, 0).y;
  const grad = f.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, 'rgba(31,23,18,1)'); grad.addColorStop(0.5, 'rgba(48,37,29,0.75)'); grad.addColorStop(1, 'rgba(70,55,45,0)');
  f.fillStyle = grad; f.fillRect(0, top, TEX_W, bottom - top);
  for (let i = 0; i < 8000; i++) {
    const x = r() * TEX_W, y = top + Math.pow(r(), 1.5) * (bottom - top);
    f.fillStyle = r() < 0.5 ? 'rgba(20,14,10,0.45)' : 'rgba(85,65,50,0.3)';
    f.fillRect(x, y, 2, 2);
  }
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000';
  smooth(f as Ctx, [[-46, -29], [-30, -31], [0, -31.5], [30, -31], [46, -29], [53, -18], [56, 30], [-56, 30], [-53, -18]]);
  f.fill();
  g.drawImage(fade, 0, 0);
  g.fillStyle = HAIR;
  poly4(g, [[-50, -46], [50, -46], [50, -25], [45, -25], [41, -30], [0, -31.5], [-41, -30], [-45, -25], [-50, -25]]);

  // short sideburns down into the stubble beard
  for (const s of [1, -1]) {
    g.fillStyle = 'rgba(31,23,18,0.8)';
    smooth(g, [[s * 46, -24], [s * 53, -24], [s * 59, 6], [s * 52, 8]]); g.fill();
  }

  // cheek warmth
  for (const s of [1, -1]) {
    const c = fx(s * 30, 10), rad = Math.abs(fx(s * 30 + 12, 10).x - c.x);
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
    b.addColorStop(0, 'rgba(214,118,96,0.2)'); b.addColorStop(1, 'rgba(214,118,96,0)');
    g.fillStyle = b; g.fillRect(c.x - 200, c.y - 200, 400, 400);
  }

  // short stubbly beard: translucent base + dense short strokes, darker chin
  const outer: [number, number][] = [[52, 6], [59, 8], [59, 24], [52, 36], [40, 46], [22, 52], [0, 55]];
  const inner: [number, number][] = [[0, 33.6], [6, 33.4], [12, 31], [18, 28], [28, 24], [39, 18], [49, 10]];
  const outline: [number, number][] = [...outer, ...mirror(outer).reverse().slice(1), ...mirror(inner).reverse(), ...inner.slice(1)];
  g.save(); smooth(g, outline); g.fillStyle = 'rgba(35,25,18,0.55)'; g.fill(); g.clip();
  strokes(g, r, 3000, [-60, 6, 60, 56], ['rgba(20,14,10,0.7)', 'rgba(60,45,35,0.5)'], 1.6, 1.6);
  g.restore();
  // darker chin
  g.save(); smooth(g, [[-9, 36], [0, 35], [9, 36], [8, 46], [0, 51], [-8, 46]]); g.fillStyle = 'rgba(25,18,13,0.7)'; g.fill(); g.restore();
  // thin mustache
  const must: [number, number][] = [[0, 23.4], [6, 23], [11, 24], [14.5, 27], [13, 27.4], [9, 26], [4, 25.6], [0, 25.8], [-4, 25.6], [-9, 26], [-13, 27.4], [-14.5, 27], [-11, 24], [-6, 23]];
  g.save(); smooth(g, must); g.fillStyle = 'rgba(25,18,13,0.85)'; g.fill(); g.clip();
  strokes(g, r, 160, [-15, 22, 15, 28], ['#0f0a07', '#33251b'], 1.6, 1.4);
  g.restore();

  // long, straight nose
  g.fillStyle = 'rgba(150,95,70,0.3)';
  ellipse(g, 0, 8, 5.5, 11); g.fill();
  g.fillStyle = 'rgba(80,40,28,0.7)';
  for (const s of [1, -1]) { ellipse(g, s * 3.6, 18.2, 1.6, 0.85, s * 0.4); g.fill(); }
}

function poly4(g: Ctx, pts: [number, number][]) { smooth(g, pts); g.fill(); }

export function paintAblenkenoDynamic(g: Ctx, st: FaceState) {
  const r = rng(29);
  paintEye(g, 1, st, eyeOpts); paintEye(g, -1, st, eyeOpts);
  paintBrows(g, st, {
    top: [[7, -12.5], [15, -16.4], [23, -17.8], [32, -15.2]],
    bottom: [[31, -12.8], [22, -14.4], [14, -12.8], [7.5, -9.4]],
    color: '#17110c', hair: ['#2c2018', '#0a0705'],
  }, r);
  paintMouth(g, st, {
    y: 30, w: 10, upper: '#a35f58', lower: '#b7736b', line: '#45211d', inside: '#2e100d', lowerDepth: 4.6, bow: 0.3, smile: 1.4,
  });
}

const eyeOpts = {
  x: 18.5, y: -2, rx: 7.8, ry: 4.8, iris: '#36210f', irisR: 4.2, lash: '#100a07', lidColor: SKIN_SHADE, skin: ABLENKENO_SKIN,
  lid: { neutral: 0.44, happy: 0.5, annoyed: 0.62, shocked: 0.02 },
};
