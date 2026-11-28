import { TEX_H, TEX_W, ellipse, fx, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// Diablo's face, painted from his photos: fair skin, thick full black beard that
// reaches high on the cheeks with a heavy mustache, thick dark brows, slightly
// smiling eyes, a resting smirk. Hair is long loose curls (3D), so the painted
// hair is just a dark base underneath them with no fade. Glasses are 3D.

export const DIABLO_SKIN = '#dcae90';
const SKIN_SHADE = '#c4927a';
const HAIR = '#141110';
const BEARD = '#151110';

const mirror = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => [-a, b]);

export function paintDiabloStatic(g: Ctx) {
  const r = rng(6660);
  g.fillStyle = DIABLO_SKIN; g.fillRect(0, 0, TEX_W, TEX_H);
  const jaw = g.createLinearGradient(0, fx(0, 40).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(130,80,60,0)'); jaw.addColorStop(1, 'rgba(130,80,60,0.4)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 40).y, TEX_W, TEX_H);

  // hair base: full on top and down the sides/back to ear level (no fade), soft hairline
  g.fillStyle = HAIR;
  g.fillRect(0, 0, TEX_W, fx(0, -30).y);
  const sides = document.createElement('canvas'); sides.width = TEX_W; sides.height = TEX_H;
  const f = sides.getContext('2d')!;
  // longer at the back: hair runs down to the nape; only the face window stays skin
  f.fillStyle = HAIR; f.fillRect(0, fx(0, -32).y, TEX_W, fx(0, 34).y - fx(0, -32).y);
  const fadeOut = f.createLinearGradient(0, fx(0, 22).y, 0, fx(0, 34).y);
  fadeOut.addColorStop(0, 'rgba(0,0,0,0)'); fadeOut.addColorStop(1, 'rgba(0,0,0,1)');
  f.globalCompositeOperation = 'destination-out';
  f.fillStyle = fadeOut; f.fillRect(0, fx(0, 22).y, TEX_W, fx(0, 34).y - fx(0, 22).y);
  f.fillStyle = '#000';
  smooth(f as Ctx, [[-48, -26], [-30, -29], [0, -30], [30, -29], [48, -26], [58, -12], [76, 4], [80, 40], [-80, 40], [-76, 4], [-58, -12]]);
  f.fill();
  g.drawImage(sides, 0, 0);

  // cheek warmth (mostly hidden by the beard, shows above it)
  for (const s of [1, -1]) {
    const c = fx(s * 30, 6), rad = Math.abs(fx(s * 30 + 12, 6).x - c.x);
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
    b.addColorStop(0, 'rgba(220,120,100,0.22)'); b.addColorStop(1, 'rgba(220,120,100,0)');
    g.fillStyle = b; g.fillRect(c.x - 200, c.y - 200, 400, 400);
  }

  // ---- thick full beard: sideburns into a high cheek line, full jaw and chin, heavy mustache
  const outer: [number, number][] = [[52, -14], [60, -8], [64, 10], [62, 28], [54, 42], [40, 54], [22, 61], [0, 64]];
  const inner: [number, number][] = [[0, 20.6], [5, 19.6], [11, 20.2], [16, 22], [22, 17], [31, 11], [41, 4], [50, -6]];
  const outline: [number, number][] = [...outer, ...mirror(outer).reverse().slice(1), ...mirror(inner).reverse(), ...inner.slice(1)];
  g.save();
  smooth(g, outline); g.lineWidth = 14; g.strokeStyle = 'rgba(30,22,18,0.3)'; g.stroke();
  g.fillStyle = BEARD; g.fill(); g.clip();
  strokes(g, r, 3200, [-64, -14, 64, 64], ['#2a221e', '#0a0807', '#332824', '#151110'], 2.6, 2.4);
  g.restore();

  // nose shading + nostrils
  g.fillStyle = 'rgba(160,100,80,0.3)';
  ellipse(g, 0, 8, 6, 10); g.fill();
  g.fillStyle = 'rgba(90,45,35,0.7)';
  for (const s of [1, -1]) { ellipse(g, s * 3.8, 16.6, 1.6, 0.9, s * 0.4); g.fill(); }
}

export function paintDiabloDynamic(g: Ctx, st: FaceState) {
  const r = rng(13);
  const eye = {
    x: 19, y: -3, rx: 8, ry: 4.8, iris: '#2e1d14', irisR: 4.2, lash: '#0d0907', lidColor: SKIN_SHADE, skin: DIABLO_SKIN,
    lid: { neutral: 0.36, happy: 0.44, annoyed: 0.6, shocked: 0.02 },
  };
  paintEye(g, 1, st, eye); paintEye(g, -1, st, eye);
  paintBrows(g, st, {
    top: [[7, -13], [16, -16.6], [25, -17.4], [33, -15.2]],
    bottom: [[32, -13], [24, -13.6], [15, -12.4], [7.5, -9.2]],
    color: '#120e0c', hair: ['#2a211c', '#050403'],
  }, r);
  paintMouth(g, st, {
    y: 28.5, w: 10.5, upper: '#9c5a55', lower: '#b26c66', line: '#3e1c18', inside: '#2b0f0c', lowerDepth: 4.6, bow: 0.2, smile: 1.6,
  });
}
