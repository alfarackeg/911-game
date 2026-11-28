import { TEX_H, TEX_W, ellipse, fx, poly, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';

// Nasr's face, painted from his reference photo:
// heavy-lidded relaxed eyes, thick straight brows, groomed Italian-style beard
// (short, densest at mustache + chin, thinning toward the ears) with a clean
// cheek line, full mustache joined at the corners, full lips, lined-up hairline,
// low fade + sideburns. Face-degree coordinates: see FaceCanvas.

export const NASR_SKIN = '#c99272';
const SKIN_SHADE = '#b07a5c';
const HAIR = '#221811';
const BEARD = '#1d1510';
const BROW = '#17100b';
const LASH = '#120b07';
const IRIS = '#3d2416';

const mirror = (pts: [number, number][]): [number, number][] => pts.map(([a, b]) => [-a, b]);

export function paintNasrStatic(g: Ctx) {
  const r = rng(424242);
  g.fillStyle = NASR_SKIN; g.fillRect(0, 0, TEX_W, TEX_H);

  // soft shading under the jaw / back of neck
  const jaw = g.createLinearGradient(0, fx(0, 40).y, 0, TEX_H);
  jaw.addColorStop(0, 'rgba(120,70,50,0)'); jaw.addColorStop(1, 'rgba(120,70,50,0.45)');
  g.fillStyle = jaw; g.fillRect(0, fx(0, 40).y, TEX_W, TEX_H);

  // ---- hair: top (under the 3D curls), low fade on sides/back, lined-up front
  g.fillStyle = HAIR; g.fillRect(0, 0, TEX_W, fx(0, -34).y);
  const fade = document.createElement('canvas'); fade.width = TEX_W; fade.height = TEX_H;
  const f = fade.getContext('2d')!;
  const top = fx(0, -36).y, bottom = fx(0, 10).y;
  const grad = f.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, 'rgba(34,24,17,1)'); grad.addColorStop(0.55, 'rgba(45,33,25,0.85)'); grad.addColorStop(1, 'rgba(60,45,35,0)');
  f.fillStyle = grad; f.fillRect(0, top, TEX_W, bottom - top);
  // short-hair stipple in the fade
  for (let i = 0; i < 9000; i++) {
    const x = r() * TEX_W, y = top + Math.pow(r(), 1.4) * (bottom - top);
    f.fillStyle = r() < 0.5 ? 'rgba(20,14,10,0.5)' : 'rgba(80,60,45,0.35)';
    f.fillRect(x, y, 2, 2);
  }
  // cut out the face window (forehead + temples) so the fade only wraps the sides/back
  f.globalCompositeOperation = 'destination-out';
  smooth(f as Ctx, [[-49, -31], [-40, -32], [0, -32.5], [40, -32], [49, -31], [53, -20], [56, 0], [56, 30], [-56, 30], [-56, 0], [-53, -20]]);
  f.fill();
  g.drawImage(fade, 0, 0);

  // crisp lined-up hairline across the forehead with squared temples
  g.fillStyle = HAIR;
  poly(g, [[-52, -45], [52, -45], [52, -24], [47, -24], [44, -30.5], [20, -31.5], [0, -32], [-20, -31.5], [-44, -30.5], [-47, -24], [-52, -24]]);
  g.fill();

  // sideburns: short and faded, thinning down into the beard (groomed, Italian style)
  for (const s of [1, -1]) {
    const t = fx(s * 50, -25), b = fx(s * 58, 6);
    const grad = g.createLinearGradient(0, t.y, 0, b.y);
    grad.addColorStop(0, 'rgba(34,24,17,0.9)'); grad.addColorStop(1, 'rgba(34,24,17,0.35)');
    g.fillStyle = grad;
    poly(g, [[s * 47, -25], [s * 54, -25], [s * 60, 6], [s * 54, 7]]);
    g.fill();
  }

  // gentle cheek warmth
  for (const s of [1, -1]) {
    const c = fx(s * 31, 12), rad = fx(s * 31 + 13, 12).x - c.x;
    const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.abs(rad));
    b.addColorStop(0, 'rgba(214,118,96,0.22)'); b.addColorStop(1, 'rgba(214,118,96,0)');
    g.fillStyle = b; g.fillRect(c.x - 200, c.y - 200, 400, 400);
  }

  // ---- beard, Italian style: short, groomed, sharp lines. Densest around the
  // mustache and chin, thinning toward the ears.
  const right: [number, number][] = [[53, 7], [59, 9], [59, 24], [53, 35], [41, 44], [24, 50], [0, 52]];
  const inner: [number, number][] = [[0, 22.8], [5, 21.6], [11, 22.2], [15.5, 27.5], [21, 31], [30, 28.5], [41, 22], [50, 13]];
  const outline: [number, number][] = [...right, ...mirror(right).reverse().slice(1), ...mirror(inner).reverse(), ...inner.slice(1)];
  g.save();
  smooth(g, outline); g.clip();
  const L = fx(-60, 30).x, R = fx(60, 30).x;
  const across = g.createLinearGradient(L, 0, R, 0);
  across.addColorStop(0, 'rgba(29,21,16,0.5)'); across.addColorStop(0.3, 'rgba(29,21,16,0.85)');
  across.addColorStop(0.5, 'rgba(24,17,12,0.97)');
  across.addColorStop(0.7, 'rgba(29,21,16,0.85)'); across.addColorStop(1, 'rgba(29,21,16,0.5)');
  g.fillStyle = across; g.fillRect(0, 0, TEX_W, TEX_H);
  strokes(g, r, 2600, [-60, 6, 60, 52], ['rgba(15,10,7,0.7)', 'rgba(60,44,33,0.45)'], 1.5, 1.6);
  g.restore();
  // crisp, clean cheek line
  smooth(g, outline); g.lineWidth = 2; g.strokeStyle = 'rgba(29,21,16,0.55)'; g.stroke();
  // fuller mustache and chin on top of the base
  const must: [number, number][] = [[0, 22.6], [6, 21.6], [11, 22.2], [15.5, 27.4], [13, 28.2], [9, 25.8], [4, 25.4], [0, 25.8], [-4, 25.4], [-9, 25.8], [-13, 28.2], [-15.5, 27.4], [-11, 22.2], [-6, 21.6]];
  g.save(); smooth(g, must); g.fillStyle = BEARD; g.fill(); g.clip();
  strokes(g, r, 200, [-16, 21, 16, 29], ['#0e0907', '#33241a'], 1.5, 1.4); g.restore();
  g.save(); smooth(g, [[-12, 36], [0, 35], [12, 36], [11, 47], [0, 52], [-11, 47]]); g.fillStyle = 'rgba(22,16,11,0.6)'; g.fill(); g.restore();

  // nose shading + nostrils (the 3D nose sits on top)
  g.fillStyle = 'rgba(140,85,60,0.35)';
  ellipse(g, 0, 10, 6.5, 9); g.fill();
  g.fillStyle = 'rgba(70,35,25,0.75)';
  for (const s of [1, -1]) { ellipse(g, s * 3.6, 16.2, 1.5, 0.9, s * 0.4); g.fill(); }
}

function eye(g: Ctx, s: number, st: FaceState) {
  const cx = s * 19, cy = -3;
  const shocked = st.expr === 'shocked';
  const rx = shocked ? 9 : 8.6, ry = shocked ? 6.3 : 5.2;
  // crease above the eye
  g.strokeStyle = 'rgba(120,70,50,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
  smooth(g, [[cx - s * 7, cy - 6.5], [cx, cy - 8.2], [cx + s * 8, cy - 6.8]], false); g.stroke();

  if (st.blink) {
    g.strokeStyle = LASH; g.lineWidth = 6;
    smooth(g, [[cx - s * 8, cy + 0.5], [cx, cy + 2.2], [cx + s * 9.5, cy + 0.2]], false); g.stroke();
    return;
  }
  g.save();
  ellipse(g, cx, cy, rx, ry); g.fillStyle = '#fbf7f0'; g.fill(); g.clip();
  // iris + pupil + sparkle
  const ir = shocked ? 3.6 : 4.4;
  ellipse(g, cx - s * 0.5, cy + 0.8, ir, ir * 1.05); g.fillStyle = IRIS; g.fill();
  ellipse(g, cx - s * 0.5, cy + 0.8, ir * 0.62, ir * 0.66); g.fillStyle = '#1f120b'; g.fill();
  ellipse(g, cx - s * 0.5, cy + 0.8, ir * 0.38, ir * 0.4); g.fillStyle = '#050302'; g.fill();
  ellipse(g, cx + s * 1.2, cy - 1.3, 1.3, 1.3); g.fillStyle = '#ffffff'; g.fill();
  ellipse(g, cx - s * 1.8, cy + 2.6, 0.6, 0.6); g.fill();
  // heavy upper lid (his signature relaxed look)
  const lid = { neutral: 0.46, happy: 0.5, annoyed: 0.62, shocked: 0.02 }[st.expr] ?? 0.46;
  const lidY = cy - ry + lid * ry * 2;
  g.fillStyle = SKIN_SHADE;
  smooth(g, [[cx - s * 10, cy - 8], [cx + s * 10, cy - 8], [cx + s * 10, lidY - 0.8], [cx, lidY + 0.6], [cx - s * 10, lidY + 0.2]]); g.fill();
  if (st.expr === 'happy') { // smiling eyes: lower lid pushes up
    g.fillStyle = NASR_SKIN;
    smooth(g, [[cx - s * 10, cy + 8], [cx - s * 10, cy + 2.5], [cx, cy + 1.2], [cx + s * 10, cy + 2.5], [cx + s * 10, cy + 8]]); g.fill();
  }
  g.restore();
  // lash line along the lid, flicking past the outer corner
  g.strokeStyle = LASH; g.lineWidth = 5.5; g.lineCap = 'round';
  const ly = shocked ? cy - ry + 0.3 : lidY;
  smooth(g, [[cx - s * (rx - 0.5), ly + 1.2], [cx, ly + 0.2], [cx + s * rx, ly + 0.4], [cx + s * (rx + 2), ly - 0.8]], false); g.stroke();
  // lower lid
  g.strokeStyle = 'rgba(110,60,45,0.5)'; g.lineWidth = 2;
  smooth(g, [[cx - s * 6, cy + ry - 0.6], [cx, cy + ry + 0.3], [cx + s * 7, cy + ry - 0.8]], false); g.stroke();
}

function brows(g: Ctx, st: FaceState, r: () => number) {
  const lift = { neutral: 0, happy: -1.6, annoyed: 0, shocked: -4.2 }[st.expr] ?? 0;
  const knit = st.expr === 'annoyed' ? 2.6 : 0;
  for (const s of [1, -1]) {
    const pts: [number, number][] = [
      [s * 7.5, -12.2 + lift + knit], [s * 18, -15.4 + lift + knit * 0.4], [s * 27, -16.3 + lift], [s * 34, -14.2 + lift],
      [s * 33, -12.4 + lift], [s * 26, -13.2 + lift], [s * 17, -11.6 + lift + knit * 0.4], [s * 8, -8.4 + lift + knit],
    ];
    g.save(); smooth(g, pts); g.fillStyle = BROW; g.fill(); g.clip();
    strokes(g, r, 160, [s > 0 ? 6 : -35, -18 + lift, s > 0 ? 35 : -6, -7 + lift + knit], ['#2c1f16', '#0c0806'], 2.2, 1.8, -0.15 * s);
    g.restore();
  }
}

function mouth(g: Ctx, st: FaceState) {
  const UP = '#8d4c45', LOW = '#a6635b', LINE = '#3c1a16', DARK = '#2e100d';
  if (st.expr === 'shocked' || (st.mouthOpen && st.expr !== 'happy')) {
    const w = st.expr === 'shocked' ? 5.5 : 8.5, h = st.expr === 'shocked' ? 6.5 : 3.6;
    ellipse(g, 0, 31, w + 1.6, h + 1.6); g.fillStyle = LOW; g.fill();
    ellipse(g, 0, 31, w, h); g.fillStyle = DARK; g.fill();
    g.save(); ellipse(g, 0, 31, w, h); g.clip();
    g.fillStyle = '#f3ede4'; poly(g, [[-w, 31 - h - 1], [w, 31 - h - 1], [w, 31 - h + 1.6], [-w, 31 - h + 1.6]]); g.fill();
    g.restore();
    return;
  }
  if (st.expr === 'happy') {
    g.fillStyle = LOW;
    smooth(g, [[-13, 27.5], [0, 30], [13, 27.5], [8, 34], [0, 35.5], [-8, 34]]); g.fill();
    g.fillStyle = DARK;
    smooth(g, [[-11.5, 28.2], [0, 30.2], [11.5, 28.2], [7, 32.6], [0, 33.6], [-7, 32.6]]); g.fill();
    g.fillStyle = '#f3ede4';
    smooth(g, [[-10.5, 28.6], [0, 30.4], [10.5, 28.6], [6, 30.8], [-6, 30.8]]); g.fill();
    return;
  }
  const tilt = st.expr === 'annoyed' ? 1.2 : 0, w = st.expr === 'annoyed' ? 9 : 11;
  // upper lip: thin, gentle cupid's bow
  g.fillStyle = UP;
  smooth(g, [[-w, 29.6 + tilt], [-4, 27.7], [0, 28.4], [4, 27.7], [w, 29.6 - tilt], [4, 30], [-4, 30]]); g.fill();
  // lower lip: full
  g.fillStyle = LOW;
  smooth(g, [[-w + 0.5, 29.9 + tilt], [0, 30.2], [w - 0.5, 29.9 - tilt], [6, 33.5], [0, 34.8], [-6, 33.5]]); g.fill();
  g.fillStyle = 'rgba(255,220,210,0.35)'; ellipse(g, 1.5, 32.2, 3, 0.9); g.fill();
  g.strokeStyle = LINE; g.lineWidth = 2.6; g.lineCap = 'round';
  smooth(g, [[-w, 29.7 + tilt], [-3, 30.3], [3, 30.3], [w, 29.7 - tilt]], false); g.stroke();
}

export function paintNasrDynamic(g: Ctx, st: FaceState) {
  const r = rng(77);
  eye(g, 1, st); eye(g, -1, st);
  brows(g, st, r);
  mouth(g, st);
}
