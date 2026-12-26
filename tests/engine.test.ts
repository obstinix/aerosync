import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findSwaps, LATE, nothing, readDay, rotations, simulate, type Change, type Day, type Limits, type Row } from '../src/engine.ts';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));
const index = read('index'), limits: Limits = read('limits'), days: Day[] = index.days.map((d: string) => readDay(read(d)));
const airport = (code: string) => index.airports.findIndex((a: string[]) => a[0] === code);
const close = (code: string, start: number, end: number): Change => ({ ...nothing(), closures: [{ airport: airport(code), start, end }] });

// A made-up day: airport 0 is the hub. Plane A flies out and back twice, plane B once, late in the day.
const roomy: Limits = { turn: { X: 40 }, perSlot: [9, 9, 9] };
const small = (rows: Row[]) => readDay(rows);
const DAY = small([['A', 'X', [['AAA1', 0, 1, 100, 160, 3], ['AAA2', 1, 0, 200, 260, 3], ['AAA3', 0, 2, 330, 400, 3]]], ['B', 'X', [['AAA9', 2, 0, 60, 120, 3], ['AAA8', 0, 1, 500, 560, 3]]]]);
const lates = (day: Day, change: Partial<Change>, l = roomy) => simulate(day, { ...nothing(), ...change }, l).outcomes.map(p => p.map(o => o.late));

test('an undisturbed day replays exactly as it was flown', () => {
  for (const day of days) { const r = simulate(day, nothing(), limits); assert.equal(r.minutes, 0); }
});

test('a hold travels on until the gaps absorb it', () => {
  assert.deepEqual(lates(DAY, { holds: [{ plane: 0, flight: 0, minutes: 60 }] }), [[60, 60, 30], [0, 0]]);
  assert.deepEqual(lates(DAY, { holds: [{ plane: 0, flight: 0, minutes: 10 }] }), [[10, 10, 0], [0, 0]]);
});

test('a chain remembers where it began', () => {
  const r = simulate(DAY, { ...nothing(), holds: [{ plane: 0, flight: 0, minutes: 60 }] }, roomy);
  assert.deepEqual(r.outcomes[0].map(o => [o.why, o.root]), [['held', 0], ['aircraft', 0], ['aircraft', 0]]);
  assert.deepEqual([r.late, r.direct, r.knockOn], [3, 1, 2]);
});

test('a closed airport stops takeoffs, and landings that would fall into the closure', () => {
  const r = simulate(DAY, { ...nothing(), closures: [{ airport: 1, start: 90, end: 300 }] }, roomy);
  assert.equal(r.outcomes[0][0].off, 240, 'leaves so that it lands at 300');
  assert.equal(r.outcomes[0][1].off, 340);
  assert.equal(r.outcomes[0][0].why, 'closed');
});

test('after reopening, flights queue for the slots the airport has', () => {
  const day = small(['A', 'B', 'C'].map((t, i) => [t, 'X', [[`AAA${i}`, 0, 1, 100 + i, 160 + i, 3]]] as Row)), one = { ...roomy, perSlot: [1, 9, 9] };
  const off = simulate(day, { ...nothing(), closures: [{ airport: 0, start: 90, end: 150 }] }, one).outcomes.map(p => p[0].off);
  assert.deepEqual(off, [150, 165, 180]);
});

test('no flight ever leaves early, inside a closure, or before its aircraft is there', () => {
  for (const day of days.slice(0, 3)) for (const code of ['DEL', 'BOM', 'BLR', 'CCU', 'HYD', 'SXR']) {
    const change = close(code, 90, 330), r = simulate(day, change, limits), a = airport(code);
    day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
      const o = r.outcomes[i][j], on = o.off + f.on - f.off;
      assert.ok(o.late >= 0);
      if (f.from === a) assert.ok(o.off < 90 || o.off >= 330, `${f.number} takes off while closed`);
      if (f.to === a) assert.ok(on < 90 || on >= 330, `${f.number} lands while closed`);
      if (j) { const before = p.flights[j - 1]; assert.ok(o.off - (r.outcomes[i][j - 1].off + before.on - before.off) >= Math.min(f.off - before.on, limits.turn[p.type] ?? 35)); }
    }));
    assert.equal(r.late, r.direct + r.knockOn);
    assert.equal(r.late, r.outcomes.flat().filter(o => o.late >= LATE).length);
  }
});

test('a longer closure never helps', () => {
  const minutes = [120, 180, 240, 300, 360].map(end => simulate(days[1], close('DEL', 90, end), limits).minutes);
  assert.deepEqual(minutes, [...minutes].sort((a, b) => a - b));
});

test('a swap trades the rest of the day and loses no flight', () => {
  const lines = rotations(DAY, [{ planeA: 0, flightA: 2, planeB: 1, flightB: 1 }]);
  assert.deepEqual(lines.map(l => l.map(x => `${x.plane}.${x.flight}`)), [['0.0', '0.1', '1.1'], ['1.0', '0.2']]);
});

test('suggested swaps really save time, step by step, between equal aircraft of one airline', () => {
  const day = days[1], change = close('DEL', 90, 270);
  let before = simulate(day, change, limits).minutes, found = 0;
  const swaps = [];
  for (const step of findSwaps(day, change, limits)) if ('swap' in step) {
    const { planeA, flightA, planeB, flightB } = step.swap;
    assert.equal(day.planes[planeA].flights[flightA].from, day.planes[planeB].flights[flightB].from);
    assert.equal(day.planes[planeA].airline, day.planes[planeB].airline);
    swaps.push(step.swap);
    const now = simulate(day, { ...change, swaps }, limits);
    assert.equal(now.minutes, step.result.minutes);
    assert.ok(now.minutes <= before - 30);
    before = now.minutes; found++;
    const all: number[] = rotations(day, swaps).flat().map(x => x.plane * 100 + x.flight);
    assert.equal(new Set(all).size, day.planes.reduce((n, p) => n + p.flights.length, 0));
  }
  assert.ok(found > 0);
});

test('the flight files are sound', () => {
  assert.equal(readdirSync('public/data').filter(f => f.startsWith('20')).length, index.days.length);
  for (const day of days) {
    assert.ok(day.planes.length > 500);
    for (const p of day.planes) p.flights.forEach((f, i) => {
      assert.ok(f.from !== f.to && index.airports[f.from] && index.airports[f.to] && f.on > f.off && f.off >= 0 && f.off < 1440, `${p.tail} ${f.number}`);
      if (i) assert.ok(f.off >= p.flights[i - 1].on - 16, `${p.tail} flies two flights at once`);
    });
  }
});
