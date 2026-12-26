import { useMemo, useState } from 'react';
import { count, longDate, span, type Base } from '../data.ts';
import { LATE, simulate } from '../engine.ts';
import { END, type Tale } from '../film/story.ts';
import { About } from './About.tsx';
import { Panel } from './Panel.tsx';
import type { Picture } from './Stage.tsx';
import { Strip } from './Strip.tsx';

const share = (a: number, b: number) => `${(100 * a / b).toFixed(1)}%`, n = (x: number) => x.toLocaleString('en-GB');

/** A real aircraft on a real day. Hold its first flight, and see how far the delay gets before the gaps on the ground have eaten it. */
function Try({ tale, base, date }: { tale: Tale; base: Base; date: string }) {
  const plane = useMemo(() => { const { planes } = tale.day, fits = (p: typeof planes[0]) => p.flights.length > 5 && p.flights.length < 9 && p.flights.every((f, i) => !i || f.from === p.flights[i - 1]!.to); const known = planes.findIndex(p => p.tail === 'VT-ICB' && fits(p)); return known >= 0 ? known : Math.max(0, planes.findIndex(fits)); }, [tale.day]);
  const [W] = useState(() => innerWidth < 700 ? 390 : 860), x = (m: number) => 26 + m / END * (W - 52);
  const [minutes, hold] = useState(60), p = tale.day.planes[plane]!, legs = p.flights.map((_, flight) => ({ plane, flight })), holds = minutes ? [{ plane, flight: 0, minutes }] : [], result = useMemo(() => simulate(tale.day, { closures: [], holds, swaps: [] }, base.limits), [tale.day, minutes]), late = result.outcomes[plane]!.filter(o => o.late >= LATE).length, end = result.outcomes[plane]!.at(-1)!.late;
  return <figure className="try"><svg viewBox={`0 0 ${W} 74`}><Strip day={tale.day} result={result} airports={tale.airports} legs={legs} holds={holds} x={x} y={42} names onHold={(l, m) => { if (l.flight === 0) hold(m); }} /></svg>
    <figcaption>{p.tail} on {longDate(date)}. <b>Drag its first flight.</b> {minutes ? `Held for ${span(minutes)}, ${late ? `${late} of its ${legs.length} flights leave late` : 'no flight counts as late'}${end ? `, and it ends the day ${span(end)} behind` : ', and the gaps absorb it before the day ends'}.` : 'Nothing is held, so it flies as it did.'}</figcaption></figure>;
}

export function How({ base, tale, date, picture, onClose }: { base: Base; tale: Tale; date: string; picture: Picture; onClose: () => void }) {
  const { index, backtest: b, limits } = base, q = index.quality, a = q.airports, bars = [['AeroSync', b.error.model, 'own'], ['Assuming the same delay again', b.error.sameDelay, ''], ['Assuming it leaves on time', b.error.onTime, '']] as const, most = Math.max(...bars.map(r => r[1]));
  return <Panel title="How it works" wide onClose={onClose}>
    <p className="lead">Aircraft broadcast where they are, and volunteers publish it. From one week of those reports, AeroSync rebuilt {n(q.flights)} flights by Indian airlines. The film can replay {index.days.length} complete days of it.</p>
    <h3>What carries a delay</h3>
    <p>An aircraft cannot leave before it has landed and been turned around. So a late arrival makes the next departure late, unless the gap on the ground is long enough.</p>
    <Try tale={tale} base={base} date={date} />
    <ul><li>A closed airport has no takeoffs or landings. Flights going there wait on the ground until they can land after it reopens.</li><li>After reopening, each airport handles at most as many flights in a quarter of an hour as in its busiest quarter hour of the week.</li><li>The shortest turnaround is what the quickest tenth managed that week, from landing to takeoff: {limits.turn.A20N} minutes for an A320neo, {limits.turn.AT76} for an ATR 72.</li><li>With nothing changed, the replay returns the day exactly as it was flown.</li></ul>
    <h3>Does it match reality?</h3>
    <p>Aircraft are late every day, so the rule can be tested. Turnaround times came from the first half of the week. The second half gave {n(b.lateBefore)} flights whose aircraft had left at least 15 minutes late on the flight before. This is how far off each guess was for the next departure, on average.</p>
    <dl className="errors">{bars.map(([name, v, kind]) => <div key={name} className={kind}><dt>{name}</dt><dd><i style={{ width: `${v / most * 100}%` }} />{v} min</dd></div>)}</dl>
    <p>“Late” is measured against the usual time of the same flight on other days, because no open timetable covers these flights. Out of {n(b.pairs)} flights, the rule expected {b.flagged} to be 15 minutes late or more, and {b.flaggedRight} were ({share(b.flaggedRight, b.flagged)}). In all, {b.reallyLate} were that late. The rest had other causes, which this model does not know.</p>
    <h3>How complete are the flights?</h3>
    <ul><li>{share(q.flights, q.stretches)} of the {n(q.stretches)} stretches flown under a flight number could be placed between two airports. The others are left out.</li><li>Receivers cannot see the ground everywhere. An unseen end is worked out from published routes, the same flight on other days and the aircraft’s next appearance. When {n(a.hidden)} known ends were hidden as a test, {n(a.answered)} got an answer and {share(a.right, a.answered)} of those were right.</li><li>Unseen takeoff times are {q.timing.takeoff.median_error} minutes off in the middle case and landings {q.timing.landing.median_error}. One in ten is off by more than {q.timing.takeoff.p90_error} and {q.timing.landing.p90_error} minutes.</li></ul>
    <h3>What it leaves out</h3>
    <p>Crew hours, connecting passengers, spare aircraft, cancellations, diversions and foreign airlines are not in the data. Real airlines cancel and re-route on a bad day, so the true numbers would differ. The replay shows how far a delay can travel through the aircraft alone. {count(limits.perSlot.length, 'airport')} appear in the week, and trails are drawn as gentle arcs between them, not as the exact paths that were flown.</p>
    <About picture={picture} />
  </Panel>;
}
