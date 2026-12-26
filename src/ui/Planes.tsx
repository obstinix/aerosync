import { useMemo, useState } from 'react';
import { clock, count, span, type Index } from '../data.ts';
import { LATE } from '../engine.ts';
import { clamp } from '../film/motion.ts';
import { END, type Leg, type Tale } from '../film/story.ts';
import { rotations } from '../engine.ts';
import { Panel } from './Panel.tsx';
import { heldFor, kindOf, LONGEST, REASONS, STEP, Strip } from './Strip.tsx';

export const HELD = 8;
const PAGE = 30, W = 300, x = (m: number) => m / END * W;
/** Every aircraft of the day, each as one line. Open one to read its flights, hold any of them, or follow it through the film. */
export function Planes({ tale, index, first, onHold, onFollow, onClose }: { tale: Tale; index: Index; first: string | null; onHold: (leg: Leg, minutes: number) => void; onFollow: (tail: string) => void; onClose: () => void }) {
  const [open, show] = useState(first), [words, type] = useState(''), [late, onlyLate] = useState(false), [shown, more] = useState(PAGE), { day, result, airports, change } = tale;
  const lines = useMemo(() => rotations(day, change.swaps), [day, change.swaps]), at = open ? day.planes.findIndex(p => p.tail === open) : -1;
  const rows = useMemo(() => { const w = words.trim().toLowerCase(); return day.planes.map((p, i) => ({ p, i, late: lines[i]!.filter(l => result.outcomes[l.plane]![l.flight]!.late >= LATE).length })).filter(r => (!late || r.late) && (!w || [r.p.tail, r.p.type, index.airlines[r.p.airline] ?? '', ...r.p.flights.flatMap(f => [f.number, airports[f.from]!.city, airports[f.to]!.city])].some(s => s.toLowerCase().includes(w)))).sort((a, b) => b.late - a.late || b.p.flights.length - a.p.flights.length || a.p.tail.localeCompare(b.p.tail)); }, [tale, words, late]);
  if (at >= 0) {
    const p = day.planes[at]!, legs = lines[at]!, n = legs.filter(l => result.outcomes[l.plane]![l.flight]!.late >= LATE).length, full = change.holds.length >= HELD;
    return <Panel title={p.tail} onClose={onClose}>
      <p className="who">{index.airlines[p.airline] ?? p.airline}{p.type && `, ${p.type}`}. {count(legs.length, 'flight')}{n ? `, ${n} late` : ', none late'}.</p>
      <p className="acts"><button type="button" className="plain" onClick={() => onFollow(p.tail)}>Follow it in the film</button><button type="button" className="plain" onClick={() => show(null)}>All aircraft</button></p>
      <ol className="legs">{legs.map(l => { const f = day.planes[l.plane]!.flights[l.flight]!, o = result.outcomes[l.plane]![l.flight]!, held = heldFor(change.holds, l), set = (d: number) => onHold(l, clamp(held + d, 0, LONGEST)); return <li key={`${l.plane}.${l.flight}`} className={kindOf(result, l)}>
        <time>{clock(o.off)}{o.late > 0 && <s>{clock(f.off)}</s>}</time>
        <span className="way">{airports[f.from]!.city} to {airports[f.to]!.city}<small>{f.number}, {o.late ? `${span(o.late)} late${o.why ? `, ${REASONS[o.why]}` : ''}` : 'as it was flown'}</small></span>
        <span className="hold" role="group" aria-label={`Hold ${f.number}`}><button type="button" aria-label={`Hold ${f.number} ${STEP} minutes less`} disabled={!held} onClick={() => set(-STEP)}><i /></button><output>{held ? span(held) : 'Hold'}</output><button type="button" aria-label={`Hold ${f.number} ${STEP} minutes longer`} disabled={held >= LONGEST || (!held && full)} onClick={() => set(STEP)}><i className="plus" /></button></span></li>; })}</ol>
      <p className="note">{full ? 'Eight flights can be held at once. Release one to hold another.' : change.swaps.length ? 'With swaps on, this aircraft may fly what another one flew that day. Holding a flight clears the swaps.' : 'A held flight leaves later by the time you set. Everything this aircraft still had to do follows from it.'}</p>
    </Panel>;
  }
  return <Panel title="Every aircraft" onClose={onClose}>
    <label className="find"><span className="sr">Find an aircraft</span><input value={words} placeholder="Tail, flight, airline or city" autoComplete="off" spellCheck={false} onChange={e => { type(e.target.value); more(PAGE); }} /></label>
    <p className="filter"><span role="status">{count(rows.length, 'aircraft', 'aircraft')}</span><button type="button" className="plain" aria-pressed={late} onClick={() => { onlyLate(!late); more(PAGE); }}>{late ? 'Show all' : 'Only late ones'}</button></p>
    {rows.length ? <><ul className="planes" aria-label="Aircraft">{rows.slice(0, shown).map(({ p, i, late: n }) => <li key={p.tail}><button type="button" onClick={() => show(p.tail)}><b>{p.tail}</b><small>{index.airlines[p.airline] ?? p.airline}, {count(p.flights.length, 'flight')}{n > 0 && <em>{n} late</em>}</small><svg viewBox={`0 0 ${W} 22`} preserveAspectRatio="none" aria-hidden="true"><Strip day={day} result={result} airports={airports} legs={lines[i]!} holds={[]} x={x} y={8} /></svg></button></li>)}</ul>{rows.length > shown && <button type="button" className="plain" onClick={() => more(shown + 90)}>Show more</button>}</> : <p className="none">No aircraft matches this. Try a city such as Pune, or an airline.</p>}
    <p className="note">Each line runs from 04:00 to 05:00 the next morning. Where a registration is not known, the transponder code stands in, such as 801983.</p>
  </Panel>;
}
