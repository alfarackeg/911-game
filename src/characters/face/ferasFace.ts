import { TEX_H, TEX_W, ellipse, fx, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// Feras's face, painted from his photo + video: slim longer face, relaxed
// heavy-lidded eyes, medium dark brows, a clear mustache that dips at the
// corners, small chin patch with light jaw stubble (no full beard), full lips
// with a prominent lower lip, short textured hair with a high fade.

export const FERAS_SKIN = '#d1a07f';
const SKIN_SHADE = '#b8866a';
const HAIR = '#261b14';
const MUSTACHE = '#1c140f';

export function paintFerasStatic(g: Ctx) {
  const r = rng(5150);
  g.fillStyle = FERAS_SKIN; g.fillRect(0, 0, TEX_W, TEX_H);
  const jaw = g.createLinearGradient(0, fx(0, 42).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(130,80,58,0)'); jaw.addColorStop(1, 'rgba(130,80,58,0.4)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 42).y, TEX_W, TEX_H);

  // ---- hair: dark top, natural rounded hairline, high fade that shows skin above the ears
  g.fillStyle = HAIR; g.fillRect(0, 0, TEX_W, fx(0, -36).y);
  const fade = document.createElement('canvas'); fade.width = TEX_W; fade.height = TEX_H;
  const f = fade.getContext('2d')!;
  const top = fx(0, -38).y, bottom = fx(0, -8).y;
  const grad = f.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, 'rgba(38,27,20,1)'); grad.addColorStop(0.45, 'rgba(55,42,33,0.7)'); grad.addColorStop(1, 'rgba(70,55,45,0)');
  f.fillStyle = grad; f.fillRect(0, top, TEX_W, bottom - top);
  for (let i = 0; i < 7000; i++) {
    const x = r() * TEX_W, y = top + Math.pow(r(), 1.6) * (bottom - top);
    f.fillStyle = r() < 0.5 ? 'rgba(20,14,10,0.45)' : 'rgba(90,70,55,0.3)';
    f.fillRect(x, y, 2, 2);
  }
  f.globalCompositeOperation = 'destination-out';
  smooth(f as Ctx, [[-44, -29], [-30, -31.5], [0, -32.5], [30, -31.5], [44, -29], [52, -18], [56, 30], [-56, 30], [-52, -18]]);
  f.fill();
  g.drawImage(fade, 0, 0);
  // soft, slightly rounded hairline with gently receding temples
  g.fillStyle = HAIR;
  smooth(g, [[-50, -46], [50, -46], [50, -27], [43, -26], [36, -30.5], [18, -32], [0, -32.5], [-18, -32], [-36, -30.5], [-43, -26], [-50, -27]]);
  g.fill();
  g.save();
  smooth(g, [[-50, -46], [50, -46], [50, -27], [43, -26], [36, -30.5], [18, -32], [0, -32.5], [-18, -32], [-36, -30.5], [-43, -26], [-50, -27]]);
  g.clip(); strokes(g, r, 700, [-50, -46, 50, -25], ['#3d2c20', '#140e0a'], 1.6, 2, -Math.PI / 2);
  g.restore();

  // cheek warmth
  for (const s of [1, -1]) {
    const c = fx(s * 30, 12), rad = Math.abs(fx(s * 30 + 12, 12).x - c.x);
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
    b.addColorStop(0, 'rgba(214,118,96,0.2)'); b.addColorStop(1, 'rgba(214,118,96,0)');
    g.fillStyle = b; g.fillRect(c.x - 200, c.y - 200, 400, 400);
  }

  // light stubble along the jaw, a bit denser at the chin
  for (let i = 0; i < 4200; i++) {
    const ax = (r() * 2 - 1) * 50, k = Math.abs(ax);
    const top = 34 - k * 0.4, bottom = 52 - k * 0.28, ay = top + r() * (bottom - top);
    const p = fx(ax, ay); g.fillStyle = `rgba(45,32,24,${0.16 + (1 - k / 50) * 0.12})`; g.fillRect(p.x, p.y, 2, 2);
  }
  // chin patch under the lower lip
  g.save(); smooth(g, [[-4.5, 38], [0, 37.2], [4.5, 38], [3.5, 44], [0, 47], [-3.5, 44]]);
  g.fillStyle = 'rgba(30,21,15,0.55)'; g.fill(); g.clip();
  strokes(g, r, 70, [-5, 37, 5, 47], ['#1a120c', '#3a2a1f'], 1.8, 1.4);
  g.restore();

  // mustache: clear, full width, dipping at the corners
  const must: [number, number][] = [[0, 23.6], [5, 23.1], [10, 23.7], [13.4, 25.4], [14.6, 27.6], [12.6, 27.2], [9.6, 26.3], [5, 26.2], [0, 26.5], [-5, 26.2], [-9.6, 26.3], [-12.6, 27.2], [-14.6, 27.6], [-13.4, 25.4], [-10, 23.7], [-5, 23.1]];
  g.save(); smooth(g, must); g.lineWidth = 6; g.strokeStyle = 'rgba(40,28,20,0.2)'; g.stroke();
  g.fillStyle = MUSTACHE; g.fill(); g.clip();
  strokes(g, r, 260, [-16, 22, 16, 30], ['#2f2219', '#0f0a07'], 2, 1.8);
  g.restore();

  // long nose: shading down the bridge + nostrils (3D tip sits on top)
  g.fillStyle = 'rgba(150,95,70,0.3)';
  ellipse(g, 0, 8, 5.5, 11); g.fill();
  g.fillStyle = 'rgba(80,40,28,0.7)';
  for (const s of [1, -1]) { ellipse(g, s * 3.4, 18.4, 1.5, 0.85, s * 0.4); g.fill(); }
}

export function paintFerasDynamic(g: Ctx, st: FaceState) {
  const r = rng(91);
  const eye = {
    x: 18, y: -2, rx: 7.8, ry: 4.7, iris: '#3b2418', irisR: 4, lash: '#140c08', lidColor: SKIN_SHADE, skin: FERAS_SKIN,
    lid: { neutral: 0.5, happy: 0.52, annoyed: 0.64, shocked: 0.02 },
  };
  paintEye(g, 1, st, eye); paintEye(g, -1, st, eye);
  paintBrows(g, st, {
    top: [[7, -11.8], [16, -14.2], [25, -15], [31.5, -13.4]],
    bottom: [[30.5, -11.9], [24, -12.4], [15, -11.4], [7.5, -8.8]],
    color: '#1d140e', hair: ['#33241a', '#0e0906'],
  }, r);
  paintMouth(g, st, {
    y: 31, w: 10.5, upper: '#a35f58', lower: '#bb776f', line: '#4a2420', inside: '#2e100d', lowerDepth: 5.6, bow: 0.4,
  });
}

