import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { clock } from '../data.ts';
import { sunHeight } from '../film/camera.ts';
import { clamp } from '../film/motion.ts';
import { END, type Late, type Leg, type Tale } from '../film/story.ts';
import { Strip } from './Strip.tsx';

const PAD = 22, HORIZON = 38, FLOOR = 106, HIGH = 132, STEP = 15;
export interface Needle { sun: SVGGElement | null; lit: SVGRectElement | null; x: (minute: number) => number }
const sunY = (m: number) => HORIZON - sunHeight(m) * 34;

/**
 * The day as one line. The sun travels along it and is the handle for time. Below, every late flight waits as an ember
 * at the minute it leaves, so the spread of the delay can be read at a glance. The closed hours are cut out by two handles.
 */
export function DayLine({ tale, before, needle, from, onSeek, onHours, onHold }: { tale: Tale; /** The late flights without swaps, to compare with. */ before: Late[] | null; onHold: (leg: Leg, minutes: number, done: boolean) => void; needle: RefObject<Needle | null>; from: number; onSeek: (minute: number) => void; onHours: (index: number, start: number, end: number, done: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), sun = useRef<SVGGElement>(null), lit = useRef<SVGRectElement>(null), [w, setW] = useState(1000), grabbed = useRef<{ i: number; part: 'start' | 'end' | 'both'; from: number; start: number; end: number } | null>(null), [held, hold] = useState(-1);
  useLayoutEffect(() => { const el = box.current!, seen = new ResizeObserver(() => setW(el.clientWidth)); setW(el.clientWidth); seen.observe(el); return () => seen.disconnect(); }, []);
  const x = (m: number) => PAD + m / END * (w - 2 * PAD), minuteAt = (e: PointerEvent) => clamp((e.clientX - box.current!.getBoundingClientRect().left - PAD) / (w - 2 * PAD) * END, 0, END);
  useLayoutEffect(() => { needle.current = { sun: sun.current, lit: lit.current, x }; });
  const path = (from: number, to: number) => { const n = Math.max(2, Math.ceil((to - from) / 12)); return `M${Array.from({ length: n + 1 }, (_, i) => { const m = from + (to - from) * i / n; return `${x(m).toFixed(1)} ${sunY(m).toFixed(1)}`; }).join('L')}`; };
  const [ghosts, embers] = useMemo(() => {
    const size = w < 700 ? 30 : 15, sort = (list: Late[]) => { const bins = new Map<number, Late[]>(); for (const l of list) { const b = Math.floor(Math.min(l.off, END - 1) / size); (bins.get(b) ?? bins.set(b, []).get(b)!).push(l); } return bins; }, now = sort(tale.lates), then = before ? sort(before) : now;
    const tallest = Math.max(1, ...[...now.values(), ...then.values()].map(b => b.length)), pitch = Math.min(5.4, 52 / tallest);
    const draw = (bins: Map<number, Late[]>) => [...bins].flatMap(([b, list]) => [...list].sort((p, q) => Number(q.direct) - Number(p.direct)).map((l, k) => <circle key={`${b}.${k}`} className={l.direct ? 'direct' : 'knock'} cx={x((b + 0.5) * size)} cy={FLOOR - 4 - k * pitch} r={Math.min(2.5, pitch * 0.5)} />)); return [draw(then), draw(now)];
  }, [tale, before, w]);
  const hero = tale.hero?.chosen ? tale.hero : null;
  const { closures } = tale.change, near = (m: number) => closures.some(c => Math.abs(x(c.start) - x(m)) < 46 || Math.abs(x(c.end) - x(m)) < 46);
  const marks = closures.flatMap((c, i) => [{ id: `${i}start`, X: x(c.start) }, { id: `${i}end`, X: x(c.end) }]).sort((a, b) => a.X - b.X), crowded = new Set<string>(); let lastX = -99; if (closures.length > 1) for (const k of marks) if (k.X - lastX < 42) crowded.add(k.id); else lastX = k.X;
  const take = (e: PointerEvent, i: number, part: 'start' | 'end' | 'both') => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const c = closures[i]!; grabbed.current = { i, part, from: minuteAt(e), start: c.start, end: c.end }; hold(i); };
  const pull = (e: PointerEvent) => {
    const g = grabbed.current; if (!g) return; e.stopPropagation(); const by = Math.round((minuteAt(e) - g.from) / STEP) * STEP, c = closures[g.i]!; let start = g.start, end = g.end;
    if (g.part === 'both') { const d = clamp(by, -g.start, 1440 - g.end); start += d; end += d; } else if (g.part === 'start') start = clamp(g.start + by, 0, g.end - STEP * 2); else end = clamp(g.end + by, g.start + STEP * 2, 1440);
    if (start !== c.start || end !== c.end) onHours(g.i, start, end, false);
  };
  const drop = (e: PointerEvent) => { const g = grabbed.current; if (!g) return; e.stopPropagation(); grabbed.current = null; hold(-1); const c = closures[g.i]!; if (c.start !== g.start || c.end !== g.end) onHours(g.i, c.start, c.end, true); };
  const arrows = (e: KeyboardEvent) => ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 })[e.key] ?? 0;
  return <div className="dayline" ref={box}><svg width={w} height={HIGH} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); onSeek(minuteAt(e)); }} onPointerMove={e => { if (e.buttons && !grabbed.current) onSeek(minuteAt(e)); }}>
    <defs><clipPath id="passed"><rect ref={lit} x="0" y="0" width="0" height={HIGH} /></clipPath></defs>
    <line className="horizon" x1={PAD} x2={w - PAD} y1={HORIZON} y2={HORIZON} /><path className="arc" d={path(0, END)} />
    <g className="hours" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => i * 180).filter(m => (w > 700 || m % 360 === 120 || m % 360 === 0) && !near(m)).map(m => <text key={m} x={x(m)} y={HIGH - 6}>{clock(m)}</text>)}</g>
    <g className={hero ? "hushed" : ""}><g className="embers">{ghosts}</g><g className="embers now" clipPath="url(#passed)">{embers}</g></g>
    {closures.map((c, i) => { const city = tale.airports[c.airport]!.city, tight = x(c.end) - x(c.start) < 44; return <g key={i} className={`cut${held === i ? ' held' : ''}`}>
      <rect className="hourspan" x={x(c.start)} width={x(c.end) - x(c.start)} y={4} height={FLOOR - 4} onPointerDown={e => take(e, i, 'both')} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}><title>{`Drag to move the hours ${city} is closed`}</title></rect>
      <path d={path(c.start, c.end)} />
      {(['start', 'end'] as const).map(part => <g key={part} className={`handle${crowded.has(`${i}${part}`) ? " crowded" : ""}`} role="slider" tabIndex={0} aria-label={`${city} ${part === 'start' ? 'closes' : 'opens again'}`} aria-valuemin={part === 'start' ? 0 : c.start + 30} aria-valuemax={part === 'start' ? c.end - 30 : 1440} aria-valuenow={c[part]} aria-valuetext={clock(c[part])}
        onPointerDown={e => take(e, i, part)} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}
        onKeyDown={e => { const d = arrows(e) * STEP; if (!d) return; e.preventDefault(); e.stopPropagation(); if (part === 'start') onHours(i, clamp(c.start + d, 0, c.end - 30), c.end, true); else onHours(i, c.start, clamp(c.end + d, c.start + 30, 1440), true); }}>
        <rect className="grab" x={x(c[part]) - (part === 'start' ? 22 : 8)} width={30} y={0} height={HIGH} /><line x1={x(c[part])} x2={x(c[part])} y1={6} y2={FLOOR} /><path className="grip" d={`M${x(c[part]) - 4} 52v10M${x(c[part]) + 4} 52v10`} />
        <text x={x(c[part]) + (tight ? part === 'start' ? -3 : 3 : 0)} y={HIGH - 6} textAnchor={tight ? part === 'start' ? 'end' : 'start' : 'middle'}>{clock(c[part])}</text></g>)}
    </g>; })}
    {hero && <Strip day={tale.day} result={tale.result} airports={tale.airports} legs={hero.legs} holds={tale.change.holds} x={x} y={FLOOR - 18} names onHold={onHold} />}
    <g ref={sun} className={`sun${sunHeight(from) < -0.02 ? " down" : ""}`} transform={`translate(${x(from)} ${sunY(from)})`} role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={END} onKeyDown={e => { const d = arrows(e) * 10; if (d) { e.preventDefault(); onSeek(Number(sun.current!.getAttribute('aria-valuenow')) + d); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); onSeek(e.key === 'Home' ? 0 : END); } }}><circle className="halo" r="21" /><circle className="disc" r="9" /></g>
  </svg></div>;
}
/** Called for every frame, so it touches the page directly. */
export function moveSun(needle: Needle | null, minute: number) {
  if (!needle?.sun) return; const X = needle.x(minute); needle.sun.setAttribute('transform', `translate(${X.toFixed(1)} ${sunY(minute).toFixed(1)})`); needle.sun.classList.toggle('down', sunHeight(minute) < -0.02); needle.lit?.setAttribute('width', X.toFixed(1));
  const m = Math.round(minute); if (needle.sun.getAttribute('aria-valuenow') !== String(m)) { needle.sun.setAttribute('aria-valuenow', String(m)); needle.sun.setAttribute('aria-valuetext', clock(m)); }
}
