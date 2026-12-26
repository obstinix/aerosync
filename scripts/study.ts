/**
 * Experiments on all six days with the engine of the site. The README quotes these results and draws its charts from them.
 *
 *     npm run study     writes assets/readme/study.json
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DEFAULT_TURN, findSwaps, LATE, nothing, readDay, simulate, type Change, type Closure, type Day, type Limits, type Result } from '../src/engine.ts';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));
const index = read('index'), limits: Limits = read('limits'), days: Day[] = index.days.map((d: string) => readDay(read(d))), codes: string[] = index.airports.map((a: string[]) => a[0]), city = (i: number) => index.airports[i][1] as string;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d, middle = (l: number[], q = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0;
const close = (code: string, start: number, end: number): Change => ({ ...nothing(), closures: [{ airport: codes.indexOf(code), start, end } satisfies Closure] });
const over = (change: Change, l = limits) => days.map(d => simulate(d, change, l));
const sum = (r: Result[]) => ({ late: round(mean(r.map(x => x.late))), direct: round(mean(r.map(x => x.direct))), knockOn: round(mean(r.map(x => x.knockOn))), hours: round(mean(r.map(x => x.minutes)) / 60), low: Math.min(...r.map(x => x.late)), high: Math.max(...r.map(x => x.late)) });

/** 1. How the damage grows with the length of a closure. */
const length = Array.from({ length: 12 }, (_, i) => (i + 1) * 30).map(minutes => ({ minutes, ...sum(over(close('DEL', 90, 90 + minutes))) }));
/** 2. The same three hours, at different times of the day. */
const hour = Array.from({ length: 19 }, (_, i) => i * 60).map(start => ({ start, ...sum(over(close('DEL', start, start + 180))) }));
/** 3. The same three hours, at different airports. */
const moves = codes.map(() => 0); for (const d of days) for (const p of d.planes) for (const f of p.flights) { moves[f.from]++; moves[f.to]++; }
const busiest = moves.map((n, i) => [n, i]).filter(([, i]) => index.airports[i][2] === 'IN').sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]);
const airports = busiest.map(i => ({ code: codes[i], city: city(i), flights: round(moves[i] / days.length, 0), ...sum(over(close(codes[i], 90, 270))) }));
/** 4. How a delay fades along its chain: what is left of it after each further flight, over all chains of the example on all days. */
const example = over(close('DEL', 90, 270)), hops: number[][] = [], reach: number[] = [];
example.forEach((r, d) => days[d].planes.forEach((p, i) => p.flights.forEach((_, j) => {
  const o = r.outcomes[i][j]; if (o.late < LATE || o.root !== i * 100 + j) return; let behind = 0;
  for (let k = j; k < p.flights.length; k++) { const x = r.outcomes[i][k]; if (k > j && x.root !== o.root) { (hops[k - j] ??= []).push(0); continue; } (hops[k - j] ??= []).push(x.late / o.late); if (k > j && x.late >= LATE) behind++; }
  reach.push(behind);
})));
const fade = hops.slice(0, 7).map((l, hop) => ({ hop, chains: l.length, left: round(mean(l) * 100, 0) })), chains = { count: reach.length, none: reach.filter(x => !x).length, mean: round(mean(reach), 2), most: Math.max(...reach), spread: Array.from({ length: Math.max(...reach) + 1 }, (_, k) => reach.filter(x => x === k).length) };
/** 5. The room that schedules leave: time on the ground beyond the shortest turnaround. */
const slack: number[] = []; for (const d of days) for (const p of d.planes) p.flights.forEach((f, i) => { const next = p.flights[i + 1]; if (next && next.from === f.to && f.seenTo && next.seenFrom && next.off - f.on < 180) slack.push(next.off - f.on - (limits.turn[p.type] ?? DEFAULT_TURN)); });
const room = { turnarounds: slack.length, median: middle(slack), quarter: middle(slack, 0.25), threeQuarters: middle(slack, 0.75), under15: round(slack.filter(x => x < 15).length / slack.length * 100) };
/** 6. How much the answer depends on what was assumed. */
const scale = (by: number): Limits => ({ ...limits, turn: Object.fromEntries(Object.entries(limits.turn).map(([k, v]) => [k, v + by])) }), change = close('DEL', 90, 270);
const assumptions = [['As published', limits], ['Turnarounds 10 minutes shorter', scale(-10)], ['Turnarounds 10 minutes longer', scale(10)], ['Slots without a limit', { ...limits, perSlot: limits.perSlot.map(() => 999) }], ['A quarter fewer slots', { ...limits, perSlot: limits.perSlot.map(n => Math.max(1, Math.ceil(n * 0.75))) }]].map(([name, l]) => ({ name, ...sum(over(change, l as Limits)) }));
/** 7. What swaps can win back. */
const swaps = days.map((d, i) => { const before = simulate(d, change, limits); let count = 0, after = before; for (const s of findSwaps(d, change, limits)) if ('swap' in s) { count++; after = s.result; } return { day: index.days[i], swaps: count, late: before.late, lateAfter: after.late, saved: round((before.minutes - after.minutes) / before.minutes * 100) }; });
/** 8. How long one replay takes. */
const t = performance.now(); for (let i = 0; i < 30; i++) over(change); const replay = round((performance.now() - t) / 30 / days.length, 1);

const report = { length, hour, airports, fade, chains, room, assumptions, swaps, replay };
mkdirSync('assets/readme', { recursive: true }); writeFileSync('assets/readme/study.json', `${JSON.stringify({ ...report, replay: undefined }, null, 1)}\n`);
for (const [k, v] of Object.entries(report)) { console.log(`\n${k}`); if (Array.isArray(v)) console.table(v); else console.log(v); }
