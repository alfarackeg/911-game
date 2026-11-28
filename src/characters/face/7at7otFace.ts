import { TEX_H, TEX_W, ellipse, fx, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// 7at7ot's face, painted from his photo: round soft face with full cheeks,
// fair skin, full pouty lips, medium straight brows, slightly sleepy eyes,
// only a faint mustache shadow and light chin stubble, low taper haircut.
// Glasses are 3D (gold hexagons).

export const SKIN_7at7ot = '#e2b59a';
const SKIN_SHADE = '#cc9a80';
const HAIR = '#171310';

export function paint7at7otStatic(g: Ctx) {
  const r = rng(7707);
  g.fillStyle = SKIN_7at7ot; g.fillRect(0, 0, TEX_W, TEX_H);
  const jaw = g.createLinearGradient(0, fx(0, 44).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(140,90,70,0)'); jaw.addColorStop(1, 'rgba(140,90,70,0.35)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 44).y, TEX_W, TEX_H);

  // hair: dark top, low taper on the sides/back (darker for longer than a skin fade)
  g.fillStyle = HAIR; g.fillRect(0, 0, TEX_W, fx(0, -34).y);
  const fade = document.createElement('canvas'); fade.width = TEX_W; fade.height = TEX_H;
  const f = fade.getContext('2d')!;
  const top = fx(0, -36).y, bottom = fx(0, 8).y;
  const grad = f.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, 'rgba(23,19,16,1)'); grad.addColorStop(0.65, 'rgba(35,29,25,0.8)'); grad.addColorStop(1, 'rgba(60,50,45,0)');
  f.fillStyle = grad; f.fillRect(0, top, TEX_W, bottom - top);
  for (let i = 0; i < 7000; i++) {
    const x = r() * TEX_W, y = top + Math.pow(r(), 1.3) * (bottom - top);
    f.fillStyle = r() < 0.5 ? 'rgba(10,8,6,0.45)' : 'rgba(75,62,55,0.3)'; f.fillRect(x, y, 2, 2);
  }
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000';
  smooth(f as Ctx, [[-46, -28], [-30, -30], [0, -31], [30, -30], [46, -28], [54, -16], [57, 30], [-57, 30], [-54, -16]]);
  f.fill();
  g.drawImage(fade, 0, 0);
  // thin sideburns
  for (const s of [1, -1]) { g.fillStyle = 'rgba(23,19,16,0.75)'; smooth(g, [[s * 47, -22], [s * 53, -22], [s * 57, 6], [s * 52, 6]]); g.fill(); }

  // full, rosy cheeks (round soft face)
  for (const s of [1, -1]) {
    const c = fx(s * 30, 14), rad = Math.abs(fx(s * 30 + 15, 14).x - c.x);
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
    b.addColorStop(0, 'rgba(225,120,105,0.3)'); b.addColorStop(1, 'rgba(225,120,105,0)');
    g.fillStyle = b; g.fillRect(c.x - 260, c.y - 260, 520, 520);
  }

  // faint mustache shadow + light chin/jaw stubble
  g.save(); smooth(g, [[0, 23.4], [6, 23], [11, 24.4], [13, 27], [9, 26.4], [4, 26.2], [0, 26.4], [-4, 26.2], [-9, 26.4], [-13, 27], [-11, 24.4], [-6, 23]]);
  g.fillStyle = 'rgba(40,28,22,0.32)'; g.fill(); g.clip();
  strokes(g, r, 90, [-13, 22, 13, 27], ['rgba(20,14,10,0.5)'], 1.4, 1.2);
  g.restore();
  for (let i = 0; i < 1500; i++) {
    const ax = (r() * 2 - 1) * 46, k = Math.abs(ax);
    const top = 38 - k * 0.45, bottom = 52 - k * 0.3, ay = top + r() * (bottom - top);
    const p = fx(ax, ay); g.fillStyle = `rgba(45,32,26,${0.08 + (1 - k / 46) * 0.12})`; g.fillRect(p.x, p.y, 2, 2);
  }

  // soft rounded nose
  g.fillStyle = 'rgba(170,110,90,0.25)'; ellipse(g, 0, 10, 7, 9); g.fill();
  g.fillStyle = 'rgba(100,55,42,0.65)';
  for (const s of [1, -1]) { ellipse(g, s * 4, 16.4, 1.7, 1, s * 0.4); g.fill(); }
}

export function paint7at7otDynamic(g: Ctx, st: FaceState) {
  const r = rng(71);
  const eye = {
    x: 18, y: -2, rx: 7.6, ry: 5, iris: '#2b1b12', irisR: 4.2, lash: '#0e0a08', lidColor: SKIN_SHADE, skin: SKIN_7at7ot,
    lid: { neutral: 0.4, happy: 0.5, annoyed: 0.6, shocked: 0.02 },
  };
  paintEye(g, 1, st, eye); paintEye(g, -1, st, eye);
  paintBrows(g, st, {
    top: [[7, -12.6], [16, -14.8], [25, -15.4], [32, -14]],
    bottom: [[31, -11.8], [24, -12.4], [15, -11.4], [7.5, -9.2]],
    color: '#1a1410', hair: ['#2e241e', '#0a0806'],
  }, r);
  // full, pouty lips
  paintMouth(g, st, {
    y: 30.5, w: 9, upper: '#bd746c', lower: '#d4877d', line: '#5a2a26', inside: '#3a1412', lowerDepth: 5.8, bow: 0.6,
  });
}
