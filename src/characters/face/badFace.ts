import { TEX_H, TEX_W, ellipse, fx, rng, smooth, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// bad's face, painted from his video frames: clean-shaven, warm tan skin,
// thick expressive brows with the inner ends raised (his built-in worried
// "really?" look), heavy-lidded eyes, broad rounded nose, full lips that turn
// down a little, buzz cut with a high skin fade.

export const BAD_SKIN = '#c99577';
const SKIN_SHADE = '#b08066';
const HAIR = '#2a211b'; // buzz-cut stubble base

export function paintBadStatic(g: Ctx) {
  const r = rng(4040);
  g.fillStyle = BAD_SKIN; g.fillRect(0, 0, TEX_W, TEX_H);
  const jaw = g.createLinearGradient(0, fx(0, 42).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(120,72,52,0)'); jaw.addColorStop(1, 'rgba(120,72,52,0.42)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 42).y, TEX_W, TEX_H);

  // very short crop on top, HIGH skin fade: skin shows well above the ears
  const fade = document.createElement('canvas'); fade.width = TEX_W; fade.height = TEX_H;
  const f = fade.getContext('2d')!;
  const top = fx(0, -38).y, bottom = fx(0, -14).y;
  const grad = f.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, 'rgba(22,17,14,1)'); grad.addColorStop(0.5, 'rgba(45,36,30,0.6)'); grad.addColorStop(1, 'rgba(70,55,45,0)');
  f.fillStyle = grad; f.fillRect(0, top, TEX_W, bottom - top);
  for (let i = 0; i < 6000; i++) {
    const x = r() * TEX_W, y = top + Math.pow(r(), 1.7) * (bottom - top);
    f.fillStyle = r() < 0.5 ? 'rgba(15,11,9,0.45)' : 'rgba(80,62,50,0.3)'; f.fillRect(x, y, 2, 2);
  }
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000';
  smooth(f as Ctx, [[-44, -30], [-30, -32], [0, -33], [30, -32], [44, -30], [52, -20], [56, 30], [-56, 30], [-52, -20]]);
  f.fill();
  g.drawImage(fade, 0, 0);
  // buzz cut: the whole top is painted stubble with a crisp, slightly rounded hairline
  g.fillStyle = HAIR;
  smooth(g, [[-48, -46], [48, -46], [48, -30], [42, -29], [34, -32], [0, -33.5], [-34, -32], [-42, -29], [-48, -30]]); g.fill();
  g.fillStyle = HAIR; g.fillRect(0, 0, TEX_W, fx(0, -36).y);
  for (let i = 0; i < 26000; i++) {
    const x = r() * TEX_W, y = r() * fx(0, -30).y;
    const p = { x, y };
    g.fillStyle = r() < 0.6 ? 'rgba(8,6,5,0.6)' : 'rgba(90,72,60,0.35)'; g.fillRect(p.x, p.y, 2, 2);
  }
  // re-open the forehead under the hairline (the stipple loop paints a rectangle)
  g.save();
  smooth(g, [[-48, -30], [-42, -29], [-34, -32], [0, -33.5], [34, -32], [42, -29], [48, -30], [56, 0], [56, 40], [-56, 40], [-56, 0]]);
  g.clip(); g.fillStyle = BAD_SKIN; g.fillRect(0, fx(0, -34).y, TEX_W, fx(0, -20).y - fx(0, -34).y);
  g.restore();

  // cheeks
  for (const s of [1, -1]) {
    const c = fx(s * 30, 12), rad = Math.abs(fx(s * 30 + 13, 12).x - c.x);
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
    b.addColorStop(0, 'rgba(205,110,90,0.2)'); b.addColorStop(1, 'rgba(205,110,90,0)');
    g.fillStyle = b; g.fillRect(c.x - 220, c.y - 220, 440, 440);
  }
  // under-eye shadows (tired editor eyes)
  for (const s of [1, -1]) {
    g.fillStyle = 'rgba(120,70,55,0.18)'; ellipse(g, s * 18.5, 4.5, 7, 2.2); g.fill();
  }

  // broad, rounded nose
  g.fillStyle = 'rgba(150,90,65,0.3)'; ellipse(g, 0, 10, 8, 9.5); g.fill();
  g.fillStyle = 'rgba(80,40,28,0.7)';
  for (const s of [1, -1]) { ellipse(g, s * 4.6, 17, 2, 1.05, s * 0.45); g.fill(); }
}

export function paintBadDynamic(g: Ctx, st: FaceState) {
  const r = rng(404);
  const eye = {
    x: 18.5, y: -2, rx: 7.6, ry: 4.6, iris: '#2b190f', irisR: 4.1, lash: '#0d0806', lidColor: SKIN_SHADE, skin: BAD_SKIN,
    lid: { neutral: 0.5, happy: 0.55, annoyed: 0.64, shocked: 0.02 },
  };
  paintEye(g, 1, st, eye); paintEye(g, -1, st, eye);
  paintBrows(g, st, {
    top: [[6.5, -13], [15, -15.6], [24, -15.8], [32, -12.8]],
    bottom: [[31, -10.6], [23, -12.2], [14, -11.6], [7, -8.8]],
    color: '#140e0b', hair: ['#2a1f19', '#060403'], innerLift: 4.8,
  }, r);
  // full lips, corners turned slightly down at rest
  paintMouth(g, st, {
    y: 30, w: 10, upper: '#a35c55', lower: '#b86f67', line: '#45201c', inside: '#2e100d', lowerDepth: 5.2, bow: 0.5, smile: -0.9,
  });
}
