import type { KeyboardEvent, PointerEvent } from 'react';
import { clock, span, type Airport } from '../data.ts';
import { LATE, type Day, type Hold, type Result } from '../engine.ts';
import { clamp } from '../film/motion.ts';
import { END, type Leg } from '../film/story.ts';

export const REASONS = { closed: 'airport closed', queue: 'waits for a free slot', aircraft: 'its aircraft came in late', held: 'held by you' };
export const STEP = 15, LONGEST = 720;
export const kindOf = (r: Result, x: Leg) => { const o = r.outcomes[x.plane]![x.flight]!; return o.late < LATE ? 'own' : o.root === x.plane * 100 + x.flight ? 'direct' : 'knock'; };
export const heldFor = (holds: Hold[], x: Leg) => holds.find(h => h.plane === x.plane && h.flight === x.flight)?.minutes ?? 0;

/** One aircraft's day on a time line. Pale lines show when it really flew; the thick ones when it would. A flight can be dragged later to hold it. */
export function Strip({ day, result, airports, legs, holds, x, y, names = false, onHold }: { day: Day; result: Result; airports: Airport[]; legs: Leg[]; holds: Hold[]; x: (minute: number) => number; y: number; names?: boolean; onHold?: (leg: Leg, minutes: number, done: boolean) => void }) {
  const perPixel = 1 / (x(1) - x(0)), spots: { X: number; code: string }[] = []; let last = -99, said = '';
  if (names) legs.forEach((leg, j) => { const f = day.planes[leg.plane]!.flights[leg.flight]!, o = result.outcomes[leg.plane]![leg.flight]!, before = legs[j - 1], b = before && result.outcomes[before.plane]![before.flight]!, g = before && day.planes[before.plane]!.flights[before.flight]!; const X = before ? (x(b!.off + g!.on - g!.off) + x(o.off)) / 2 : x(o.off) - 4; const code = airports[f.from]!.code; if (X - last > 34 && code !== said) { spots.push({ X, code }); last = X; said = code; } if (j === legs.length - 1) { const E = Math.min(x(END), x(o.off + f.on - f.off) + 6); if (E - last > 34 && airports[f.to]!.code !== said) spots.push({ X: E, code: airports[f.to]!.code }); } });
  return <g className="strip">
    {spots.map((s, i) => <text key={i} className="stop" x={s.X} y={y - 13}>{s.code}</text>)}
    {legs.map(leg => {
      const f = day.planes[leg.plane]!.flights[leg.flight]!, o = result.outcomes[leg.plane]![leg.flight]!, long = f.on - f.off, a = x(Math.min(o.off, END)), b = Math.max(a + 2, x(Math.min(END, o.off + long))), held = heldFor(holds, leg), label = `${f.number}, ${airports[f.from]!.city} to ${airports[f.to]!.city}`;
      const pull = onHold && { role: 'slider', tabIndex: 0, 'aria-label': `Hold ${label}`, 'aria-valuemin': 0, 'aria-valuemax': LONGEST, 'aria-valuenow': held, 'aria-valuetext': held ? `held ${span(held)}, leaves ${clock(o.off)}` : `not held, leaves ${clock(o.off)}`,
        onPointerDown: (e: PointerEvent<SVGGElement>) => { e.stopPropagation(); const el = e.currentTarget, from = e.clientX; let now = held; el.setPointerCapture(e.pointerId); el.classList.add('held'); const move = (m: globalThis.PointerEvent) => { const next = clamp(Math.round((held + (m.clientX - from) * perPixel) / STEP) * STEP, 0, LONGEST); if (next !== now) { now = next; onHold(leg, next, false); } }, up = () => { el.classList.remove('held'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (now !== held) onHold(leg, now, true); }; el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); },
        onPointerMove: (e: PointerEvent) => e.stopPropagation(),
        onKeyDown: (e: KeyboardEvent) => { const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 })[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const next = clamp(held + d * STEP, 0, LONGEST); if (next !== held) onHold(leg, next, true); } };
      return <g key={`${leg.plane}.${leg.flight}`} className={`leg ${kindOf(result, leg)}${onHold ? ' pull' : ''}`} {...pull}>
        {onHold && <rect className="grab" x={a - 5} width={b - a + 10} y={y - 14} height={28} />}
        {o.late > 0 && <line className="flown" x1={x(f.off)} x2={Math.min(x(f.off + long), x(END))} y1={y + 8} y2={y + 8} />}<line x1={a} x2={b} y1={y} y2={y} />
        {onHold && <title>{`${label}. ${o.late ? `Leaves ${clock(o.off)}, ${span(o.late)} late. ` : `Leaves ${clock(o.off)}. `}Drag later to hold it.`}</title>}</g>;
    })}
  </g>;
}
