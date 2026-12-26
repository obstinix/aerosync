import { useEffect, useRef } from 'react';
import type { Airport } from '../data.ts';
import { place, poseAt, projector, upright } from '../film/camera.ts';
import { smooth } from '../film/motion.ts';
import { onMap } from '../film/story.ts';

/** While the land loads, India appears as its own airports, lit one after the other, exactly where the film will show them. */
export function Opening({ airports, busy, minute, gone, calm }: { airports: Airport[]; busy: number[]; minute: number; gone: boolean; calm: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!, c = el.getContext('2d')!, began = performance.now(), list = airports.map((a, i) => ({ a, n: busy[i] ?? 1 })).filter(x => x.a.country === 'IN' && onMap(x.a)).sort((p, q) => q.n - p.n); let frame = 0;
    const draw = (now: number) => {
      const w = el.clientWidth, h = el.clientHeight, r = Math.min(2, devicePixelRatio), t = calm ? 9 : (now - began) / 1000; if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
      c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; const p = projector(poseAt(minute, 0, { x: 0, z: 0, spread: 0 }, upright(w, h)), w, h);
      list.forEach(({ a, n }, i) => {
        const born = 0.15 + 1.5 * Math.sqrt(i / list.length), on = smooth(born, born + 0.5, t); if (!on) return; const [x, z] = place(a.lon, a.lat), [X, Y] = p(x, 0, z), s = Math.min(5.2, 1.1 + Math.sqrt(n) * 0.13), R = s * 5.5 * (1 + 1.6 * (1 - smooth(born, born + 0.9, t)));
        const g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,214,150,${0.85 * on})`); g.addColorStop(0.16, `rgba(255,168,84,${0.42 * on})`); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2);
      });
      if (t < 4) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw); return () => cancelAnimationFrame(frame);
  }, [airports, minute]);
  return <canvas ref={canvas} className={`opening${gone ? ' gone' : ''}`} aria-hidden="true" />;
}
