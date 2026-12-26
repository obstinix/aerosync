import { clock, span, type Airport } from './data.ts';
import { LATE, type Day, type Result } from './engine.ts';

export const REASONS = { closed: 'airport closed', queue: 'waits for a free slot', aircraft: 'its aircraft came in late', held: 'held by you' };

/** One aircraft's day as a rack of flight progress strips, the way a tower keeps them: one strip per flight, in order. */
export function Strips({ day, result, plane, airports, line, onHold }: { day: Day; result: Result; plane: number; airports: Airport[]; line?: { plane: number; flight: number }[]; onHold?: (flight: number, minutes: number) => void }) {
  const flights = line ?? day.planes[plane]!.flights.map((_, flight) => ({ plane, flight }));
  return <ol className="strips">{flights.map(x => {
    const f = day.planes[x.plane]!.flights[x.flight]!, o = result.outcomes[x.plane]![x.flight]!, from = airports[f.from]!, to = airports[f.to]!, late = o.late >= LATE;
    const own = o.root === x.plane * 100 + x.flight;
    return <li key={`${x.plane}.${x.flight}`} className={late ? own ? 'direct' : 'knock' : ''}>
      <b>{f.number}</b>
      <span className="leg">{from.city} to {to.city}</span>
      <span className="times">{o.late > 0 ? <><s>{clock(f.off)}</s> <strong>{clock(o.off)}</strong></> : clock(f.off)}<span className="dim"> lands {clock(f.on + o.late)}</span></span>
      <span className="why">{o.late > 0 ? `${span(o.late)} late${o.why ? `, ${REASONS[o.why]}` : ''}` : 'As flown'}</span>
      {onHold && <span className="hold"><label>Hold <select value="" aria-label={`Hold ${f.number}`} onChange={e => e.target.value && onHold(x.flight, Number(e.target.value))}><option value="">not held</option>{[30, 60, 120, 240].map(m => <option key={m} value={m}>{span(m)}</option>)}</select></label></span>}
    </li>;
  })}</ol>;
}
