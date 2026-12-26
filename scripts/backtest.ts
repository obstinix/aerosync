/**
 * Tests the one assumption the model rests on: a late aircraft makes its next flight late by what its ground time cannot absorb.
 *
 * There is no public timetable with these flights, so "usual" is the middle takeoff time of the same flight on the other days
 * of the week. For each pair of flights by one aircraft, the arrival that really happened predicts the next departure.
 * The turnaround times are fitted on the first half of the week and tested on the second.
 *
 *     npm run backtest     writes public/data/backtest.json, and the limits for the site to public/data/limits.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { DEFAULT_TURN, LATE, limitsOf, readDay, type Day } from '../src/engine.ts';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));
const index = read('index'), days: Day[] = index.days.map((d: string) => readDay(read(d)));
const middle = (list: number[]) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const times = new Map<string, Map<number, number>>();
days.forEach((day, d) => day.planes.forEach(p => p.flights.forEach(f => {
  const key = `${f.number} ${f.from}`;
  (times.get(key) ?? times.set(key, new Map()).get(key)!).set(d, f.off);
})));
const usual = (number: string, from: number, day: number) => {
  const others = [...times.get(`${number} ${from}`)!].filter(([d]) => d !== day).map(([, off]) => off);
  // A flight number that moves by hours between days has no usual time.
  return others.length >= 3 && Math.max(...others) - Math.min(...others) < 180 ? middle(others) : null;
};

const half = Math.floor(days.length / 2), { turn } = limitsOf(days.slice(0, half), index.airports.length);
const pairs: { predicted: number; actual: number; before: number }[] = [];
days.forEach((day, d) => {
  if (d < half) return;
  for (const p of day.planes) p.flights.forEach((f, i) => {
    const next = p.flights[i + 1];
    if (!next || next.from !== f.to || !f.seenTo || !next.seenFrom) return;
    const a = usual(f.number, f.from, d), b = usual(next.number, next.from, d);
    if (a === null || b === null) return;
    pairs.push({ predicted: Math.max(0, f.on + (turn[p.type] ?? DEFAULT_TURN) - b), actual: next.off - b, before: f.off - a });
  });
});

const mean = (list: number[]) => list.reduce((s, x) => s + x, 0) / list.length, round = (x: number) => Math.round(x * 10) / 10;
const score = (list: typeof pairs, guess: (p: typeof pairs[0]) => number) => round(mean(list.map(p => Math.abs(p.actual - guess(p)))));
const late = pairs.filter(p => p.before >= LATE), flagged = pairs.filter(p => p.predicted >= LATE), hit = flagged.filter(p => p.actual >= LATE);
const report = {
  testedDays: index.days.slice(half), pairs: pairs.length, lateBefore: late.length,
  error: { model: score(late, p => p.predicted), onTime: score(late, () => 0), sameDelay: score(late, p => p.before) },
  allError: { model: score(pairs, p => p.predicted), onTime: score(pairs, () => 0) },
  flagged: flagged.length, flaggedRight: hit.length, reallyLate: pairs.filter(p => p.actual >= LATE).length,
};
writeFileSync('public/data/backtest.json', JSON.stringify(report));
writeFileSync('public/data/limits.json', JSON.stringify(limitsOf(days, index.airports.length)));
console.log(report);
