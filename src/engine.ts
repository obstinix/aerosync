/**
 * Replays one real day of flying with something changed, and works out what happens to every later flight.
 *
 * An aircraft cannot leave before it has arrived and been turned around. That is all that carries a delay from one
 * flight to the next here. Crews, passengers and spare aircraft are not in the data, so they are not in the model.
 */

export interface Flight { number: string; from: number; to: number; off: number; on: number; seenFrom: boolean; seenTo: boolean }
export interface Plane { tail: string; type: string; airline: string; flights: Flight[] }
export interface Day { planes: Plane[] }
/** Minutes after 04:00. A closed airport has no takeoffs or landings from `start` until `end`. */
export interface Closure { airport: number; start: number; end: number }
export interface Hold { plane: number; flight: number; minutes: number }
/** Two aircraft of one airline and type trade everything they had left to do from this airport. */
export interface Swap { planeA: number; flightA: number; planeB: number; flightB: number }
export interface Change { closures: Closure[]; holds: Hold[]; swaps: Swap[] }
export interface Limits { turn: Record<string, number>; perSlot: number[] }

export type Why = 'closed' | 'queue' | 'aircraft' | 'held';
export interface Outcome { plane: number; flight: number; flownBy: number; off: number; late: number; why: Why | null; root: number }
export interface Result { outcomes: Outcome[][]; late: number; minutes: number; direct: number; knockOn: number; worst: number }

export const SLOT = 15, LATE = 15, DEFAULT_TURN = 35;
export const nothing = (): Change => ({ closures: [], holds: [], swaps: [] });

export type Row = [string, string, [string, number, number, number, number, number][]];
export const readDay = (rows: Row[]): Day => ({
  planes: rows.map(([tail, type, flights]) => ({
    tail, type, airline: flights[0][0].slice(0, 3),
    flights: flights.map(([number, from, to, off, on, seen]) => ({ number, from, to, off, on, seenFrom: (seen & 1) > 0, seenTo: (seen & 2) > 0 })),
  })),
});

const slotOf = (minute: number) => Math.floor(minute / SLOT);

/** What the week itself shows to be possible: quick turnarounds by type, and the busiest quarter hour of every airport. */
export function limitsOf(days: Day[], airports: number): Limits {
  const turns = new Map<string, number[]>(), perSlot = new Array<number>(airports).fill(1);
  for (const day of days) {
    const slots = new Map<number, number>();
    for (const plane of day.planes) plane.flights.forEach((f, i) => {
      for (const key of [f.from * 1e4 + slotOf(f.off) + 100, f.to * 1e4 + slotOf(f.on) + 100]) slots.set(key, (slots.get(key) ?? 0) + 1);
      const next = plane.flights[i + 1];
      if (next && next.from === f.to && f.seenTo && next.seenFrom && next.off - f.on < 180) (turns.get(plane.type) ?? turns.set(plane.type, []).get(plane.type)!).push(next.off - f.on);
    });
    for (const [key, n] of slots) { const a = Math.floor(key / 1e4); perSlot[a] = Math.max(perSlot[a], n); }
  }
  const turn: Record<string, number> = {};
  for (const [type, list] of turns) if (type && list.length >= 30) turn[type] = list.sort((a, b) => a - b)[Math.floor(list.length * 0.1)];
  return { turn, perSlot };
}

/** Who flies what after the swaps: for each aircraft, the flights in order, each named by its original plane and position. */
export function rotations(day: Day, swaps: Swap[]): { plane: number; flight: number }[][] {
  const lines = day.planes.map((p, plane) => p.flights.map((_, flight) => ({ plane, flight })));
  for (const s of swaps) {
    const find = (plane: number, flight: number) => { for (let l = 0; l < lines.length; l++) { const i = lines[l].findIndex(x => x.plane === plane && x.flight === flight); if (i >= 0) return [l, i]; } return null; };
    const a = find(s.planeA, s.flightA), b = find(s.planeB, s.flightB);
    if (!a || !b || a[0] === b[0]) continue;
    const restA = lines[a[0]].splice(a[1]), restB = lines[b[0]].splice(b[1]);
    lines[a[0]].push(...restB); lines[b[0]].push(...restA);
  }
  return lines;
}

/** A small binary heap ordered by time, then by insertion, so that runs are repeatable. */
class Queue {
  private items: [number, number, number, number][] = []; private n = 0;
  push(time: number, line: number, index: number) {
    const a = this.items; let i = a.push([time, this.n++, line, index]) - 1;
    while (i) { const p = (i - 1) >> 1; if (this.before(a[p], a[i])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.items, top = a[0], end = a.pop()!;
    if (a.length) { a[0] = end; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && this.before(a[c + 1], a[c])) c++; if (this.before(a[i], a[c])) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } }
    return top;
  }
  get size() { return this.items.length; }
  private before(a: [number, number, number, number], b: [number, number, number, number]) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
}

export function simulate(day: Day, change: Change, limits: Limits): Result {
  const lines = change.swaps.length ? rotations(day, change.swaps) : day.planes.map((p, plane) => p.flights.map((_, flight) => ({ plane, flight })));
  const outcomes: Outcome[][] = day.planes.map(p => new Array(p.flights.length));
  const used = new Map<number, number>(), held = new Map(change.holds.map(h => [h.plane * 100 + h.flight, h.minutes]));
  const key = (airport: number, minute: number) => airport * 1e4 + slotOf(minute) + 100;
  const opens = (airport: number, minute: number) => { let t = minute; for (const c of change.closures) if (c.airport === airport && t >= c.start && t < c.end) t = c.end; return t; };
  const queue = new Queue();
  // For the next flight on each line: when it could first go, and why it is not going at its own time.
  const ready = lines.map(() => ({ time: 0, why: null as Why | null, root: -1 }));

  const line = (l: number, i: number, previousOn: number | null, previous: Outcome | null) => {
    const { plane, flight } = lines[l][i], f = day.planes[plane].flights[flight], extra = held.get(plane * 100 + flight) ?? 0;
    let time = f.off + extra, why: Why | null = extra ? 'held' : null, root = plane * 100 + flight;
    if (previousOn !== null) {
      const before = lines[l][i - 1], p = day.planes[before.plane].flights[before.flight];
      // If the crew really turned it around faster that day, the model may too. So an undisturbed day replays exactly.
      const usual = limits.turn[day.planes[l].type] ?? DEFAULT_TURN;
      // Where the aircraft next leaves from somewhere else, a flight in between went unseen. Allow for it.
      const needed = p.to === f.from ? usual : 2 * usual + 60;
      const turn = before.plane === plane && before.flight === flight - 1 ? Math.min(needed, f.off - p.on) : needed;
      if (previousOn + turn > time) { time = previousOn + turn; why = 'aircraft'; root = previous!.root; }
    }
    ready[l] = { time, why, root };
    queue.push(time, l, i);
  };
  lines.forEach((flights, l) => { if (flights.length) line(l, 0, null, null); });

  while (queue.size) {
    const [time, , l, i] = queue.pop(), { plane, flight } = lines[l][i], f = day.planes[plane].flights[flight], duration = f.on - f.off, state = ready[l];
    // A flight waits on the ground until both ends are open and have room.
    let go = Math.max(opens(f.from, time), opens(f.to, time + duration) - duration), why = state.why;
    if (go > time) { why = 'closed'; state.root = plane * 100 + flight; }
    const untouched = go === f.off;
    if (!untouched && ((used.get(key(f.from, go)) ?? 0) >= limits.perSlot[f.from] || (used.get(key(f.to, go + duration)) ?? 0) >= limits.perSlot[f.to])) {
      if (go === time && why !== 'closed') { why = 'queue'; }
      go += 5;
    } else if (go === time) {
      for (const k of [key(f.from, go), key(f.to, go + duration)]) used.set(k, (used.get(k) ?? 0) + 1);
      const late = go - f.off, outcome: Outcome = { plane, flight, flownBy: l, off: go, late, why: late > 0 ? why : null, root: late > 0 ? state.root : plane * 100 + flight };
      outcomes[plane][flight] = outcome;
      if (i + 1 < lines[l].length) line(l, i + 1, go + duration, outcome);
      continue;
    }
    state.why = why;
    queue.push(go, l, i);
  }

  const result: Result = { outcomes, late: 0, minutes: 0, direct: 0, knockOn: 0, worst: 0 };
  for (const list of outcomes) for (const o of list) {
    result.minutes += o.late;
    result.worst = Math.max(result.worst, o.late);
    if (o.late < LATE) continue;
    result.late++;
    if (o.root === o.plane * 100 + o.flight) result.direct++; else result.knockOn++;
  }
  return result;
}

/**
 * Looks for swaps that save the most delay. Tries pairs that stand at one airport at the same time, keeps the best one,
 * and starts again until nothing saves at least `worth` minutes. Every candidate is judged by a full replay.
 */
export function* findSwaps(day: Day, change: Change, limits: Limits, most = 8, worth = 30): Generator<{ swap: Swap; result: Result } | { tried: number }> {
  let current = change, best = simulate(day, current, limits), tried = 0;
  for (let round = 0; round < most; round++) {
    const waiting: { plane: number; flight: number; line: number; free: number; due: number; loss: number; at: number }[] = [];
    rotations(day, current.swaps).forEach((flights, l) => flights.forEach((x, i) => {
      if (!i) return;
      const before = flights[i - 1], b = best.outcomes[before.plane][before.flight], p = day.planes[before.plane].flights[before.flight], f = day.planes[x.plane].flights[x.flight];
      if (p.to !== f.from) return;
      waiting.push({ ...x, line: l, free: b.off + p.on - p.off + (limits.turn[day.planes[l].type] ?? DEFAULT_TURN), due: f.off, loss: best.outcomes[x.plane][x.flight].why === 'aircraft' ? best.outcomes[x.plane][x.flight].late : 0, at: f.from });
    }));
    const pairs: { a: typeof waiting[0]; b: typeof waiting[0]; gain: number }[] = [];
    for (const a of waiting) if (a.loss >= LATE) for (const b of waiting) {
      const A = day.planes[a.line], B = day.planes[b.line];
      if (a.line === b.line || a.at !== b.at || !A.type || A.type !== B.type || A.airline !== B.airline) continue;
      const before = Math.max(0, a.free - a.due) + Math.max(0, b.free - b.due), after = Math.max(0, b.free - a.due) + Math.max(0, a.free - b.due);
      if (before - after >= worth) pairs.push({ a, b, gain: before - after });
    }
    pairs.sort((x, y) => y.gain - x.gain);
    let found: { swap: Swap; result: Result } | null = null;
    for (const { a, b } of pairs.slice(0, 40)) {
      const swap = { planeA: a.plane, flightA: a.flight, planeB: b.plane, flightB: b.flight }, result = simulate(day, { ...current, swaps: [...current.swaps, swap] }, limits);
      if (++tried % 8 === 0) yield { tried };
      if (result.minutes <= (found?.result ?? best).minutes - (found ? 1 : worth)) found = { swap, result };
    }
    if (!found) return;
    current = { ...current, swaps: [...current.swaps, found.swap] };
    best = found.result;
    yield found;
  }
}
