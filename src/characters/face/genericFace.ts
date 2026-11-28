import { TEX_H, TEX_W, ellipse, fx, rng, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';
import { paintBrows, paintEye, paintMouth } from './parts';

// Painted face for NPCs: same art style as the six friends, simpler, driven by a few options.

export interface GenericFaceOpts {
  skin: string; hair: string; seed: number;
  hairStyle: 'short' | 'curly' | 'bald' | 'long' | 'grey';
  mustache: boolean; beard: boolean;
}

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

export function genericFacePainters(o: GenericFaceOpts) {
  const paintStatic = (g: Ctx) => {
    const r = rng(o.seed);
    g.fillStyle = o.skin; g.fillRect(0, 0, TEX_W, TEX_H);
    const jaw = g.createLinearGradient(0, fx(0, 42).y, 0, TEX_H);
    jaw.addColorStop(0, 'rgba(120,72,52,0)'); jaw.addColorStop(1, 'rgba(120,72,52,0.38)');
    g.fillStyle = jaw; g.fillRect(0, fx(0, 42).y, TEX_W, TEX_H);
    if (o.hairStyle !== 'bald') {
      g.fillStyle = o.hair; g.fillRect(0, 0, TEX_W, fx(0, -32).y);
      // sides/back down to ear level, face window stays skin
      const sides = document.createElement('canvas'); sides.width = TEX_W; sides.height = TEX_H;
      const f = sides.getContext('2d')!;
      const low = o.hairStyle === 'long' ? 40 : 2;
      f.fillStyle = o.hair; f.fillRect(0, fx(0, -34).y, TEX_W, fx(0, low).y - fx(0, -34).y);
      f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000';
      smooth(f as Ctx, [[-46, -29], [0, -31], [46, -29], [o.hairStyle === 'long' ? 62 : 54, -12], [62, 50], [-62, 50], [o.hairStyle === 'long' ? -62 : -54, -12]]);
      f.fill();
      g.drawImage(sides, 0, 0);
    } else {
      g.fillStyle = 'rgba(255,255,255,0.12)'; ellipse(g, -12, -48, 18, 8); g.fill(); // shiny scalp
    }
    for (const s of [1, -1]) {
      const c = fx(s * 30, 12), rad = Math.abs(fx(s * 30 + 12, 12).x - c.x);
      const b = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, rad);
      b.addColorStop(0, 'rgba(210,115,95,0.2)'); b.addColorStop(1, 'rgba(210,115,95,0)');
      g.fillStyle = b; g.fillRect(c.x - 200, c.y - 200, 400, 400);
    }
    if (o.beard) {
      const pts: [number, number][] = [[50, 8], [56, 24], [44, 42], [22, 52], [0, 55], [-22, 52], [-44, 42], [-56, 24], [-50, 8], [-40, 18], [-24, 28], [-14, 30], [-10, 23], [0, 22.5], [10, 23], [14, 30], [24, 28], [40, 18]];
      g.save(); smooth(g, pts); g.fillStyle = shade(o.hair.startsWith('#') ? o.hair : '#222222', 0.95); g.globalAlpha = 0.85; g.fill(); g.clip();
      g.globalAlpha = 1; strokes(g, r, 900, [-56, 8, 56, 55], ['rgba(0,0,0,0.4)', 'rgba(120,100,90,0.3)'], 1.8, 1.6); g.restore();
    } else if (o.mustache) {
      g.fillStyle = o.hair;
      smooth(g, [[0, 23], [7, 22.6], [13, 24.5], [14.5, 28], [10, 26.3], [0, 26.6], [-10, 26.3], [-14.5, 28], [-13, 24.5], [-7, 22.6]]); g.fill();
    }
    g.fillStyle = 'rgba(150,90,65,0.28)'; ellipse(g, 0, 10, 6.5, 9.5); g.fill();
    g.fillStyle = 'rgba(80,40,28,0.65)';
    for (const s of [1, -1]) { ellipse(g, s * 3.9, 16.8, 1.6, 0.9, s * 0.4); g.fill(); }
  };
  const paintDynamic = (g: Ctx, st: FaceState) => {
    const r = rng(o.seed + 1);
    const eye = { x: 18.5, y: -2, rx: 7.6, ry: 5, iris: '#2d1c12', irisR: 4.2, lash: '#100a07', lidColor: shade(o.skin, 0.88), skin: o.skin,
      lid: { neutral: 0.3, happy: 0.45, annoyed: 0.58, shocked: 0.02 } };
    paintEye(g, 1, st, eye); paintEye(g, -1, st, eye);
    paintBrows(g, st, {
      top: [[7, -12.5], [16, -15], [25, -15.6], [32, -13.8]], bottom: [[31, -11.8], [24, -12.6], [15, -11.6], [7.5, -9]],
      color: o.hairStyle === 'grey' ? '#8a8580' : '#1a130e', hair: ['rgba(0,0,0,0.3)'],
    }, r);
    paintMouth(g, st, { y: 31, w: 9.5, upper: '#a35f58', lower: '#b8736b', line: '#45211d', inside: '#2e100d', lowerDepth: 4.6, bow: 0.3, smile: 0.6 });
  };
  return { paintStatic, paintDynamic };
}
