import { clock, span, type Airport } from '../data.ts';
import { LATE, rotations, type Change, type Day, type Result } from '../engine.ts';

/** The film runs from 04:00 until 05:00 the next morning. */
export const END = 1500;
/** What the relief covers. Flights that never enter it are counted, but cannot be drawn. */
export const MAP = { west: 60, east: 101, south: 2, north: 40 };
export const onMap = (a: Airport) => a.lon > MAP.west + 2 && a.lon < MAP.east - 1 && a.lat > MAP.south + 1 && a.lat < MAP.north - 1;

export interface Late { off: number; direct: boolean }
export interface Wait { airport: number; from: number; to: number; direct: boolean }
export interface Leg { plane: number; flight: number }
export interface Chain { line: number; tail: string; legs: Leg[] }
/** Time lost by flights leaving one airport, in minutes. `direct` is the part that began there. */
export interface Hurt { airport: number; flights: number; late: number; knockOn: number; minutes: number; direct: number }
export interface Tale {
  day: Day; airports: Airport[]; change: Change; result: Result; flights: number;
  /** Every late departure in order of time, and every aircraft standing still that should have left. */
  lates: Late[]; waits: Wait[]; lateFrom: number[];
  /** The aircraft the film follows. Someone may choose it, and then all its flights count. Otherwise it is the one with the most late flights. */
  hero: { line: number; tail: string; legs: Leg[]; chosen: boolean } | null;
  /** Late flights that share one beginning, longest first, and what every airport lost. */
  chains: Chain[]; hurts: Hurt[];
}

export function tellOf(day: Day, airports: Airport[], change: Change, result: Result, follow: string | null = null): Tale {
  const lates: Late[] = [], waits: Wait[] = [], lateFrom = airports.map(() => 0), hurt = airports.map((_, airport): Hurt => ({ airport, flights: 0, late: 0, knockOn: 0, minutes: 0, direct: 0 })), roots = new Map<number, Leg[]>();
  result.outcomes.forEach((list, plane) => list.forEach((o, flight) => {
    const f = day.planes[plane]!.flights[flight]!, direct = o.root === plane * 100 + flight;
    const h = hurt[f.from]!; h.flights++; h.minutes += o.late; if (direct) h.direct += o.late;
    if (o.late >= LATE) { lates.push({ off: o.off, direct }); lateFrom[f.from]!++; h.late++; if (!direct) h.knockOn++; (roots.get(o.root) ?? roots.set(o.root, []).get(o.root)!).push({ plane, flight }); }
    if (o.late >= 5) waits.push({ airport: f.from, from: f.off, to: o.off, direct });
  }));
  lates.sort((a, b) => a.off - b.off); waits.sort((a, b) => a.from - b.from);
  let hero: Tale['hero'] = null, most = 1;
  const lines = rotations(day, change.swaps), when = (x: Leg) => result.outcomes[x.plane]![x.flight]!.off, wanted = follow ? day.planes.findIndex(p => p.tail === follow) : -1;
  if (wanted >= 0 && lines[wanted]!.length) hero = { line: wanted, tail: follow!, legs: lines[wanted]!, chosen: true };
  else lines.forEach((legs, line) => {
    const late = legs.filter(x => result.outcomes[x.plane]![x.flight]!.late >= LATE);
    if (late.length > most && legs.every(x => { const f = day.planes[x.plane]!.flights[x.flight]!; return onMap(airports[f.from]!) && onMap(airports[f.to]!); })) { most = late.length; hero = { line, tail: day.planes[line]!.tail, legs: late, chosen: false }; }
  });
  const chains = [...roots.values()].filter(l => l.length > 1).sort((a, b) => b.length - a.length || result.outcomes[b[0]!.plane]![b[0]!.flight]!.late - result.outcomes[a[0]!.plane]![a[0]!.flight]!.late).slice(0, 5).map(l => { const legs = l.sort((a, b) => when(a) - when(b)), line = result.outcomes[legs[0]!.plane]![legs[0]!.flight]!.flownBy; return { line, tail: day.planes[line]!.tail, legs }; });
  return { day, airports, change, result, lates, waits, lateFrom, hero, chains, hurts: hurt.filter(h => h.late).sort((a, b) => b.minutes - a.minutes), flights: day.planes.reduce((n, p) => n + p.flights.length, 0) };
}

/** How many flights have left late by this minute. */
export function lateBy(t: Tale, minute: number): number { let a = 0, b = t.lates.length; while (a < b) { const m = (a + b) >> 1; if (t.lates[m]!.off <= minute) a = m + 1; else b = m; } return a; }
export const flightOf = (t: Tale, x: Leg) => t.day.planes[x.plane]!.flights[x.flight]!;
export const outcomeOf = (t: Tale, x: Leg) => t.result.outcomes[x.plane]![x.flight]!;

/** Which late flight the followed aircraft is on, from its first late departure until shortly after it last lands. */
export function legAt(t: Tale, minute: number): number {
  if (!t.hero) return -1;
  const { legs } = t.hero; let k = -1; legs.forEach((x, j) => { if (outcomeOf(t, x).off <= minute) k = j; });
  if (k !== legs.length - 1 || k < 0) return k;
  const f = flightOf(t, legs[k]!); return minute > outcomeOf(t, legs[k]!).off + f.on - f.off + 25 ? -1 : k;
}

const list = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const n = (x: number) => x.toLocaleString('en-GB');
export const opening = (t: Tale) => Math.min(...t.change.closures.map(c => c.start), ...t.change.holds.map(h => t.day.planes[h.plane]!.flights[h.flight]!.off), END);
export const reopening = (t: Tale) => Math.max(...t.change.closures.map(c => c.end), -1);

/** The line under the picture while someone follows an aircraft of their own choice. */
function following(t: Tale, minute: number): string {
  const { tail, legs } = t.hero!, city = (i: number) => t.airports[i]!.city; let k = -1; legs.forEach((x, j) => { if (outcomeOf(t, x).off <= minute) k = j; });
  if (k < 0) return `${tail} waits in ${city(flightOf(t, legs[0]!).from)} for its first flight.`;
  const f = flightOf(t, legs[k]!), o = outcomeOf(t, legs[k]!), next = legs[k + 1];
  if (minute <= o.off + f.on - f.off) return `${tail} leaves ${city(f.from)} for ${city(f.to)}, ${o.late ? `${n(o.late)} ${o.late === 1 ? 'minute' : 'minutes'} late` : 'on its own time'}.`;
  if (!next) return `${tail} has finished its day in ${city(f.to)}.`; const g = flightOf(t, next);
  return minute > g.off + 5 ? `${tail} is still in ${city(g.from)}. It should have left at ${clock(g.off)}.` : `${tail} is on the ground in ${city(g.from)}.`;
}
/** The one line under the picture. */
export function words(t: Tale, minute: number): string {
  const city = (i: number) => t.airports[i]!.city, { closures, holds } = t.change, first = opening(t), last = reopening(t);
  if (t.hero?.chosen) return following(t, minute);
  if (!closures.length && !holds.length) return minute >= END - 20 ? `${n(t.flights)} flights, all as they were flown.` : 'This is the day as it was flown. Press an airport to close it.';
  if (minute >= END - 60) return t.result.late ? `${n(t.result.late)} ${t.result.late === 1 ? 'flight' : 'flights'} left late. ${t.result.knockOn ? `${n(t.result.knockOn)} of them only because their own aircraft came in late.` : 'No delay travelled further.'}` : 'Nothing left 15 minutes late or more. The gaps between flights absorbed it.';
  if (minute < first) { if (minute < 170) return 'Before dawn, the first flights leave.'; const next = closures.filter(c => c.start === first).map(c => city(c.airport)); return next.length ? `${list(next)} ${next.length > 1 ? 'are' : 'is'} about to close.` : 'The day begins as it was flown.'; }
  const shut = closures.filter(c => minute >= c.start && minute < c.end);
  if (shut.length) {
    const fresh = shut.filter(c => minute < c.start + 40), waiting = t.waits.filter(w => minute >= w.from && minute < w.to && shut.some(c => c.airport === w.airport)).length;
    if (fresh.length) return `${list(fresh.map(c => city(c.airport)))} ${fresh.length > 1 ? 'close' : 'closes'} at ${clock(fresh.at(-1)!.start)}.`;
    if (waiting) return `${waiting === 1 ? 'One aircraft is' : `${n(waiting)} aircraft are`} waiting on the ground ${shut.length > 1 ? 'at the closed airports' : `in ${city(shut[0]!.airport)}`}.`;
    return `${list(shut.map(c => city(c.airport)))} ${shut.length > 1 ? 'are' : 'is'} closed.`;
  }
  const k = legAt(t, minute);
  if (k >= 0) { const x = t.hero!.legs[k]!, f = flightOf(t, x), late = outcomeOf(t, x).late; return `${t.hero!.tail} leaves ${city(f.from)} for ${city(f.to)}, ${n(late)} minutes late.`; }
  const lately = closures.filter(c => minute >= c.end && minute < c.end + 150);
  if (lately.length && minute < last + 150) return `${city(lately.at(-1)!.airport)} opens again at ${clock(lately.at(-1)!.end)}.${t.result.knockOn ? ' The delay is already in the air.' : ''}`;
  const hold = holds.find(h => { const off = t.day.planes[h.plane]!.flights[h.flight]!.off; return minute >= off && minute < off + h.minutes; });
  if (hold) { const f = t.day.planes[hold.plane]!.flights[hold.flight]!; return `${f.number} is held in ${city(f.from)} for ${span(hold.minutes)}.`; }
  const late = lateBy(t, minute); return late ? `${n(late)} ${late === 1 ? 'flight has' : 'flights have'} left late so far.` : 'Every flight is still on time.';
}

/** The whole result in one sentence, for people who cannot see the picture. */
export function summary(t: Tale): string {
  const { closures, holds } = t.change, what = [...closures.map(c => `${t.airports[c.airport]!.city} closed from ${clock(c.start)} to ${clock(c.end)}`), ...(holds.length ? [`${holds.length} ${holds.length === 1 ? 'flight' : 'flights'} held`] : [])];
  return what.length ? `${list(what)}. ${n(t.result.late)} flights leave late: ${n(t.result.direct)} held directly, ${n(t.result.knockOn)} because their aircraft came in late.` : `Nothing is closed. ${n(t.flights)} flights, all as they were flown.`;
}

/** Minutes of the day per second of film. Slow where something begins, quicker where nothing is being told. */
export function pace(t: Tale, minute: number): number {
  if (t.hero?.chosen) { const last = t.hero.legs.at(-1)!, f = flightOf(t, last); return minute > outcomeOf(t, t.hero.legs[0]!).off - 25 && minute < outcomeOf(t, last).off + f.on - f.off + 20 ? 60 : 120; }
  const first = opening(t), last = reopening(t);
  if (!t.change.closures.length && !t.change.holds.length) return 75;
  if (minute < first) return first - minute > 40 ? 90 : 13;
  if (minute < first + 7) return 9;
  if (minute < last) return Math.min(90, Math.max(18, (last - first) / 4.2));
  if (minute < last + 45) return 34;
  return legAt(t, minute) >= 0 ? 60 : 120;
}
/** Where the film starts for this story: a breath before the first thing goes wrong. */
export const curtain = (t: Tale) => { if (t.hero?.chosen) return Math.max(0, outcomeOf(t, t.hero.legs[0]!).off - 20); const first = opening(t); return first >= END ? 60 : Math.max(0, first - 30); };
