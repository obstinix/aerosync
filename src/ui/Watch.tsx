import { useRef, type PointerEvent, type RefObject } from 'react';
import { clock } from '../data.ts';
import { END } from '../film/story.ts';

export interface Hands { dial: SVGSVGElement | null; hour: SVGGElement | null; minute: SVGGElement | null; cuts: SVGPathElement | null }
const HOUR = 60, HALF = 720, R = 50, turnOf = (minute: number) => (((minute + 240) % 1440) + 1440) % 1440;
const spot = (minutes: number, r: number) => { const a = minutes / HALF * Math.PI * 2; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };

/**
 * A watch. Spin the long hand and the day winds on or back: one turn is an hour. The short hand moves half a day a turn.
 * Let go in full swing, and it runs on until it comes to rest. The orange arc marks the hours an airport is closed.
 */
export function Watch({ hands, onTurn, onLoose, onStep }: { hands: RefObject<Hands | null>; onTurn: (minutes: number) => void; onLoose: (minutesPerSecond: number) => void; onStep: (minutes: number) => void }) {
  const held = useRef<{ angle: number; scale: number; at: number; speed: number } | null>(null), dial = useRef<SVGSVGElement>(null), hour = useRef<SVGGElement>(null), minute = useRef<SVGGElement>(null), cuts = useRef<SVGPathElement>(null);
  const read = (e: PointerEvent) => { const b = dial.current!.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return { angle: Math.atan2(x, -y), r: Math.hypot(x, y) / (b.width / 2) }; };
  const apart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  const down = (e: PointerEvent) => {
    e.stopPropagation(); const { angle, r } = read(e), h = Number(hour.current!.dataset.angle) * Math.PI / 180, m = Number(minute.current!.dataset.angle) * Math.PI / 180, short = r < 0.62 && Math.abs(apart(angle, h)) < 0.4 && Math.abs(apart(angle, h)) < Math.abs(apart(angle, m));
    e.currentTarget.setPointerCapture(e.pointerId); held.current = { angle, scale: short ? HALF : HOUR, at: performance.now(), speed: 0 }; dial.current!.classList.add(short ? 'short' : 'long'); onTurn(0);
  };
  const move = (e: PointerEvent) => {
    e.stopPropagation(); const h = held.current; if (!h) return; const { angle, r } = read(e); if (r < 0.12) return;
    const by = apart(angle, h.angle) / (Math.PI * 2) * h.scale, now = performance.now(), gone = Math.max(1, now - h.at); h.speed = h.speed * 0.6 + by / gone * 1000 * 0.4; h.angle = angle; h.at = now; if (by) onTurn(by);
  };
  const up = (e: PointerEvent) => { e.stopPropagation(); const h = held.current; if (!h) return; held.current = null; dial.current!.classList.remove('short', 'long'); onLoose(performance.now() - h.at > 90 ? 0 : h.speed); };
  return <svg ref={el => { dial.current = el; hands.current = { dial: el, hour: hour.current, minute: minute.current, cuts: cuts.current }; }} className="watch" viewBox="-54 -54 108 108" role="slider" tabIndex={0} aria-label="Watch. Turn the hand to change the time" aria-valuemin={0} aria-valuemax={END} aria-valuenow={0}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={e => e.stopPropagation()}
    onKeyDown={e => { const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 12, PageDown: -12 })[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); onStep(d * 5); } }}>
    <title>Spin the hand to change the time</title>
    <circle className="face" r={R + 3} /><path ref={cuts} className="cuts" />
    <g className="ticks">{Array.from({ length: 60 }, (_, i) => <line key={i} className={i % 5 ? '' : 'five'} y1={-R} y2={-R + (i % 15 ? i % 5 ? 2.5 : 5.5 : 8)} transform={`rotate(${i * 6})`} />)}</g>
    <g ref={hour} className="hour"><path d="M0 7V-26" /></g><g ref={minute} className="needle"><path d="M0 11V-41" /><circle cy={-33} r="3.6" /></g><circle className="pin" r="2.8" />
  </svg>;
}

/** Called for every frame, so it touches the page directly. */
export function setWatch(hands: Hands | null, minute: number, closed: { start: number; end: number }[]) {
  if (!hands?.dial || !hands.hour || !hands.minute || !hands.cuts) return; const t = turnOf(minute), h = t % HALF / HALF * 360, m = t % HOUR / HOUR * 360;
  hands.hour.setAttribute('transform', `rotate(${h.toFixed(2)})`); hands.hour.dataset.angle = String(h); hands.minute.setAttribute('transform', `rotate(${m.toFixed(2)})`); hands.minute.dataset.angle = String(m);
  const said = String(Math.round(minute)); if (hands.dial.getAttribute('aria-valuenow') !== said) { hands.dial.setAttribute('aria-valuenow', said); hands.dial.setAttribute('aria-valuetext', clock(minute)); }
  // The dial shows twelve hours, so only the closed hours of this half of the day belong on it.
  const from = minute - t % HALF, d = closed.map(c => [Math.max(c.start, from), Math.min(c.end, from + HALF)] as const).filter(([a, b]) => b > a).map(([a, b]) => b - a >= HALF ? `M${spot(0, R)}A${R} ${R} 0 1 1 ${spot(HALF / 2, R)}A${R} ${R} 0 1 1 ${spot(0, R)}` : `M${spot(a + 240, R)}A${R} ${R} 0 ${b - a > HALF / 2 ? 1 : 0} 1 ${spot(b + 240, R)}`).join(''); if (hands.cuts.getAttribute('d') !== d) hands.cuts.setAttribute('d', d);
}
