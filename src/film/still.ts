import { place, poseAt, projector, upright, type Vec } from './camera.ts';
import { clamp, smooth } from './motion.ts';
import { bow, climb, seed, tall as height, type Moment, type Screen } from './screen.ts';
import { onMap, type Tale } from './story.ts';
import wideNight from './stills/wide-night.webp'; import wideDawn from './stills/wide-dawn.webp'; import wideNoon from './stills/wide-noon.webp'; import wideDusk from './stills/wide-dusk.webp';
import tallNight from './stills/tall-night.webp'; import tallDawn from './stills/tall-dawn.webp'; import tallNoon from './stills/tall-noon.webp'; import tallDusk from './stills/tall-dusk.webp';

/** The minutes at which the finished pictures were taken. They melt into each other as the day passes. */
export const TAKEN = { night: 1300, dawn: 200, noon: 480, dusk: 800 };
const KEYS: [number, number][] = [[0, 0], [100, 0], [200, 1], [330, 2], [680, 2], [800, 3], [890, 0], [1500, 0]], POINTS = 14, tall_ = 5;
interface Line { from: number; to: number; at: [number, number][]; kind: 0 | 1 | 2; line: number }

/** The film without WebGL: flights drawn on an ordinary canvas, over four pictures of the same land. */
export async function openStill(canvas: HTMLCanvasElement): Promise<Screen> {
  const load = async (list: string[]) => Promise.all(list.map(async url => { const i = new Image(); i.src = url; await i.decode(); return i; }));
  let tall = upright(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight - 250), sets: Partial<Record<'tall' | 'wide', HTMLImageElement[]>> = {}; const want = async () => { const k = tall ? 'tall' : 'wide'; sets[k] ??= await load(tall ? [tallNight, tallDawn, tallNoon, tallDusk] : [wideNight, wideDawn, wideNoon, wideDusk]); }; await want();
  const c = canvas.getContext('2d')!; let w = 1, h = 1, r = 1, tale: Tale | null = null, lines: Line[] = [], p: (x: number, y: number, z: number) => Vec = () => [0, 0, 0];
  const lay = () => {
    p = projector(poseAt(540, 0, { x: 0, z: 0, spread: 0 }, tall), w, h); lines = []; const t = tale; if (!t) return;
    t.day.planes.forEach((plane, i) => plane.flights.forEach((f, j) => {
      const a = t.airports[f.from]!, b = t.airports[f.to]!, o = t.result.outcomes[i]![j]!; if (!onMap(a) && !onMap(b)) return;
      const [ax, az] = place(a.lon, a.lat), [bx, bz] = place(b.lon, b.lat), up = climb(Math.hypot(ax - bx, az - bz)), side = bow(i, j);
      const at = Array.from({ length: POINTS + 1 }, (_, k) => { const u = k / POINTS, e = Math.sin(Math.PI * u), q = p(ax + (bx - ax) * u - (bz - az) * side * e, 0.03 + up * Math.pow(e, 0.55), az + (bz - az) * u + (bx - ax) * side * e); return [q[0], q[1]] as [number, number]; });
      lines.push({ from: o.off, to: o.off + f.on - f.off, at, kind: o.late < 15 ? 0 : o.root === i * 100 + j ? 1 : 2, line: o.flownBy });
    })); lines.sort((a, b) => a.kind - b.kind);
  };
  const stroke = (l: Line, a: number, b: number) => { const s = clamp(a) * POINTS, e = clamp(b) * POINTS, spot = (u: number): [number, number] => { const i = Math.min(POINTS - 1, Math.floor(u)), k = u - i, [x, y] = l.at[i]!, [X, Y] = l.at[i + 1]!; return [x + (X - x) * k, y + (Y - y) * k]; }; c.beginPath(); c.moveTo(...spot(s)); for (let i = Math.floor(s) + 1; i < e; i++) c.lineTo(...l.at[i]!); c.lineTo(...spot(e)); c.stroke(); };
  return {
    fixed: true, lift: () => 0, dispose() { sets = {}; lines = []; },
    tell(t) { tale = t; lay(); },
    size(W, H) { w = W; h = H; r = Math.min(devicePixelRatio, 1.5); canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); const now = upright(w, h); if (now !== tall) { tall = now; void want(); } lay(); },
    draw({ minute: m, dark, hero, whole, lit, rise }: Moment) {
      const t = tale, set = sets[tall ? 'tall' : 'wide']; if (!t || !set) return; c.setTransform(r, 0, 0, r, 0, 0); c.globalAlpha = 1; c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h);
      const i = KEYS.findIndex(k => k[0] > m), [m0, a] = KEYS[Math.max(0, i - 1)] ?? KEYS[0]!, [m1, b] = KEYS[i < 0 ? KEYS.length - 1 : i]!, mixed = m1 > m0 ? clamp((m - m0) / (m1 - m0)) : 0;
      const lay2 = (image: HTMLImageElement, alpha: number) => { const W = h * image.width / image.height; c.globalAlpha = alpha; c.drawImage(image, (w - W) / 2, 0, W, h); }; lay2(set[a]!, 1); if (a !== b && mixed > 0) lay2(set[b]!, mixed); c.globalAlpha = 1;
      const night = m < 480 ? 1 - smooth(100, 200, m) : smooth(790, 890, m);
      t.change.closures.forEach((x, k) => { const d = (dark[k] ?? 0) * night; if (d < 0.02) return; const [X, Z] = place(t.airports[x.airport]!.lon, t.airports[x.airport]!.lat), [cx, cy] = p(X, 0, Z), rx = Math.abs(p(X + 2.1, 0, Z)[0] - cx), ry = Math.abs(p(X, 0, Z + 2.1)[1] - cy); c.save(); c.translate(cx, cy); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx * 1.15); g.addColorStop(0, `rgba(8,9,13,${0.95 * d})`); g.addColorStop(1, 'rgba(8,9,13,0)'); c.fillStyle = g; c.fillRect(-rx * 1.2, -rx * 1.2, rx * 2.4, rx * 2.4); c.restore(); });
      c.lineCap = 'round'; const INK = [night > 0.5 ? '#ffe0b0' : '#eceae4', '#ff4a26', '#ff9a34'];
      for (const l of lines) {
        if (l.from > m) continue; const me = hero > 0.05 && (l.line === lit[0] || l.line === lit[1]), age = m - l.to, long = l.kind ? 55 : 30, dim = me ? 1 : (1 - 0.6 * hero) * (1 - 0.85 * rise), still = l.kind ? 0.10 + 0.5 * whole : 0.05 * whole; c.strokeStyle = me && l.line === lit[1] ? '#fff4e2' : INK[l.kind]!;
        if (me || still > 0.01) { c.globalAlpha = me ? 1 : still * dim; c.lineWidth = me ? 2.8 : 1; stroke(l, 0, (m - l.from) / (l.to - l.from)); }
        if (age < long) { c.globalAlpha = clamp(1 - Math.max(0, age) / long) * dim * (l.kind ? 0.95 : 0.7); c.lineWidth = l.kind ? 1.7 : 1.1; const u = (m - l.from) / (l.to - l.from); stroke(l, u - long / (l.to - l.from), u); }
      }
      if (rise > 0.002) { c.lineCap = 'butt'; c.globalAlpha = Math.min(1, rise * 6); c.lineWidth = tall_; for (const x of [...t.hurts].reverse()) { const s = t.airports[x.airport]!; if (!onMap(s)) continue; const [X, Z] = place(s.lon, s.lat), H = height(x.minutes, t.hurts[0]!.minutes) * rise, cut = x.direct / Math.max(1, x.minutes); for (const [from, to, ink] of [[0, cut, INK[1]], [cut, 1, INK[2]]] as const) { if (to <= from) continue; const a = p(X, H * from, Z), b = p(X, H * to, Z); c.strokeStyle = ink!; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } } }
      const n = new Map<number, number>(); c.globalAlpha = 1;
      for (const x of t.waits) { if (x.from > m) break; if (m >= x.to || !onMap(t.airports[x.airport]!)) continue; const k = n.get(x.airport) ?? 0; n.set(x.airport, k + 1); const s = t.airports[x.airport]!, [X, Z] = place(s.lon, s.lat), [dx, dz] = seed(k), [cx, cy] = p(X + dx, 0.05, Z + dz); c.fillStyle = INK[x.direct ? 1 : 2]!; c.beginPath(); c.arc(cx, cy, 2.2, 0, 7); c.fill(); }
    },
  };
}
