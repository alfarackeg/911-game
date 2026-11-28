import { ellipse, poly, smooth, strokes, type Ctx, type FaceState } from './FaceCanvas';

// Configurable face parts shared by the chibi faces. Coordinates are face degrees
// (see FaceCanvas). Each character passes its own shapes and colours.

export interface EyeOpts {
  x: number; y: number; rx: number; ry: number;
  iris: string; irisR: number; lash: string; lidColor: string; skin: string;
  /** Upper-lid coverage (0 open .. 1 shut) per expression. */
  lid: Record<string, number>;
  lashWidth?: number;
}

export function paintEye(g: Ctx, s: number, st: FaceState, o: EyeOpts) {
  const cx = s * o.x, cy = o.y;
  const shocked = st.expr === 'shocked';
  const rx = shocked ? o.rx * 1.05 : o.rx, ry = shocked ? o.ry * 1.2 : o.ry;
  g.strokeStyle = 'rgba(120,70,50,0.5)'; g.lineWidth = 3; g.lineCap = 'round';
  smooth(g, [[cx - s * (rx - 1.5), cy - ry - 1.4], [cx, cy - ry - 3], [cx + s * (rx - 0.5), cy - ry - 1.6]], false); g.stroke();

  if (st.blink) {
    g.strokeStyle = o.lash; g.lineWidth = 6;
    smooth(g, [[cx - s * (rx - 0.5), cy + 0.5], [cx, cy + 2.2], [cx + s * (rx + 1), cy + 0.2]], false); g.stroke();
    return;
  }
  g.save();
  ellipse(g, cx, cy, rx, ry); g.fillStyle = '#fbf7f0'; g.fill(); g.clip();
  const ir = shocked ? o.irisR * 0.82 : o.irisR;
  ellipse(g, cx - s * 0.5, cy + 0.8, ir, ir * 1.05); g.fillStyle = o.iris; g.fill();
  ellipse(g, cx - s * 0.5, cy + 0.8, ir * 0.62, ir * 0.66); g.fillStyle = '#1f120b'; g.fill();
  ellipse(g, cx - s * 0.5, cy + 0.8, ir * 0.38, ir * 0.4); g.fillStyle = '#050302'; g.fill();
  ellipse(g, cx + s * 1.2, cy - 1.2, 1.2, 1.2); g.fillStyle = '#ffffff'; g.fill();
  ellipse(g, cx - s * 1.7, cy + 2.4, 0.55, 0.55); g.fill();
  const lid = o.lid[st.expr] ?? o.lid.neutral;
  const lidY = cy - ry + lid * ry * 2;
  g.fillStyle = o.lidColor;
  smooth(g, [[cx - s * (rx + 2), cy - ry - 3], [cx + s * (rx + 2), cy - ry - 3], [cx + s * (rx + 2), lidY - 0.8], [cx, lidY + 0.6], [cx - s * (rx + 2), lidY + 0.2]]); g.fill();
  if (st.expr === 'happy') {
    g.fillStyle = o.skin;
    smooth(g, [[cx - s * (rx + 2), cy + ry + 3], [cx - s * (rx + 2), cy + 2.4], [cx, cy + 1.1], [cx + s * (rx + 2), cy + 2.4], [cx + s * (rx + 2), cy + ry + 3]]); g.fill();
  }
  g.restore();
  g.strokeStyle = o.lash; g.lineWidth = o.lashWidth ?? 5.5; g.lineCap = 'round';
  const ly = shocked ? cy - ry + 0.3 : lidY;
  smooth(g, [[cx - s * (rx - 0.5), ly + 1.1], [cx, ly + 0.2], [cx + s * rx, ly + 0.4], [cx + s * (rx + 1.8), ly - 0.7]], false); g.stroke();
  g.strokeStyle = 'rgba(110,60,45,0.45)'; g.lineWidth = 2;
  smooth(g, [[cx - s * (rx - 2.5), cy + ry - 0.6], [cx, cy + ry + 0.3], [cx + s * (rx - 1.5), cy + ry - 0.8]], false); g.stroke();
}

export interface BrowOpts {
  /** Upper edge then lower edge, for the character's left brow (+x); mirrored for the right. */
  top: [number, number][]; bottom: [number, number][];
  color: string; hair: string[];
  /** Raises the inner ends at rest: a built-in worried / "really?" look. */
  innerLift?: number;
}

export function paintBrows(g: Ctx, st: FaceState, o: BrowOpts, r: () => number) {
  const lift = { neutral: 0, happy: -1.6, annoyed: 0, shocked: -4 }[st.expr] ?? 0;
  const knit = st.expr === 'annoyed' ? 2.6 : 0;
  for (const s of [1, -1]) {
    const inner = Math.min(...o.top.map(p => p[0])), outer = Math.max(...o.top.map(p => p[0]));
    const shift = ([a, b]: [number, number]): [number, number] => {
      const k = 1 - (a - inner) / (outer - inner); // 1 at the inner end
      const worry = st.expr === 'annoyed' ? 0 : (o.innerLift ?? 0) * k * k;
      return [s * a, b + lift + knit * k - worry];
    };
    const pts = [...o.top.map(shift), ...o.bottom.map(shift)];
    g.save(); smooth(g, pts); g.fillStyle = o.color; g.fill(); g.clip();
    const ys = pts.map(p => p[1]);
    strokes(g, r, 150, [s > 0 ? inner - 2 : -outer - 2, Math.min(...ys) - 1, s > 0 ? outer + 2 : -inner + 2, Math.max(...ys) + 1], o.hair, 2.2, 1.8, -0.15 * s);
    g.restore();
  }
}

export interface MouthOpts {
  y: number; w: number;
  upper: string; lower: string; line: string; inside: string;
  /** How far the lower lip hangs below the line (full lips = bigger). */
  lowerDepth: number; bow: number;
  /** Resting smirk: lifts the mouth corners (degrees). */
  smile?: number;
}

export function paintMouth(g: Ctx, st: FaceState, o: MouthOpts) {
  const y = o.y;
  if (st.expr === 'shocked' || (st.mouthOpen && st.expr !== 'happy')) {
    const w = st.expr === 'shocked' ? o.w * 0.5 : o.w * 0.78, h = st.expr === 'shocked' ? 6.5 : 3.6;
    ellipse(g, 0, y + 1, w + 1.6, h + 1.6); g.fillStyle = o.lower; g.fill();
    ellipse(g, 0, y + 1, w, h); g.fillStyle = o.inside; g.fill();
    g.save(); ellipse(g, 0, y + 1, w, h); g.clip();
    g.fillStyle = '#f3ede4'; poly(g, [[-w, y + 1 - h - 1], [w, y + 1 - h - 1], [w, y + 1 - h + 1.6], [-w, y + 1 - h + 1.6]]); g.fill();
    g.restore();
    return;
  }
  if (st.expr === 'happy') {
    const w = o.w + 2;
    g.fillStyle = o.lower;
    smooth(g, [[-w, y - 2.5], [0, y], [w, y - 2.5], [w * 0.62, y + 4], [0, y + 5.5], [-w * 0.62, y + 4]]); g.fill();
    g.fillStyle = o.inside;
    smooth(g, [[-w + 1.5, y - 1.8], [0, y + 0.2], [w - 1.5, y - 1.8], [w * 0.54, y + 2.6], [0, y + 3.6], [-w * 0.54, y + 2.6]]); g.fill();
    g.fillStyle = '#f3ede4';
    smooth(g, [[-w + 2.5, y - 1.4], [0, y + 0.4], [w - 2.5, y - 1.4], [w * 0.46, y + 0.8], [-w * 0.46, y + 0.8]]); g.fill();
    return;
  }
  const tilt = st.expr === 'annoyed' ? 1.2 : 0, w = st.expr === 'annoyed' ? o.w * 0.82 : o.w;
  const up = st.expr === 'annoyed' ? 0 : o.smile ?? 0; // corners lift for a resting smirk
  g.fillStyle = o.upper;
  smooth(g, [[-w, y - 0.4 + tilt - up], [-4, y - 2.3 - o.bow], [0, y - 1.6], [4, y - 2.3 - o.bow], [w, y - 0.4 - tilt - up], [4, y], [-4, y]]); g.fill();
  g.fillStyle = o.lower;
  smooth(g, [[-w + 0.5, y - 0.1 + tilt - up], [0, y + 0.2], [w - 0.5, y - 0.1 - tilt - up], [w * 0.55, y + o.lowerDepth * 0.7], [0, y + o.lowerDepth], [-w * 0.55, y + o.lowerDepth * 0.7]]); g.fill();
  g.fillStyle = 'rgba(255,220,210,0.35)'; ellipse(g, 1.5, y + o.lowerDepth * 0.5, 3, 0.9); g.fill();
  g.strokeStyle = o.line; g.lineWidth = 2.6; g.lineCap = 'round';
  smooth(g, [[-w - 0.5, y - 0.5 + tilt - up * 1.2], [-w + 2, y - up * 0.6], [-3, y + 0.3], [3, y + 0.3], [w - 2, y - up * 0.6], [w + 0.5, y - 0.5 - tilt - up * 1.2]], false); g.stroke();
}
