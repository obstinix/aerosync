import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nothing, readDay, simulate, type Change } from '../src/engine.ts';
import { place, poseAt, projector, sunHeight } from '../src/film/camera.ts';
import { END, legAt, lateBy, outcomeOf, pace, summary, tellOf, words } from '../src/film/story.ts';
import { ready, type Quality, step } from '../src/film/quality.ts';

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));
const airports = read('index').airports.map(([code, city, country, lat, lon]: [string, string, string, number, number]) => ({ code, city, country, lat, lon }));
const day = readDay(read('2026-12-16')), limits = read('limits'), at = (code: string) => airports.findIndex((a: { code: string }) => a.code === code);
const tale = (change: Partial<Change>) => { const c = { ...nothing(), ...change }; return tellOf(day, airports, c, simulate(day, c, limits)); };
const delhi = tale({ closures: [{ airport: at('DEL'), start: 90, end: 270 }] });

test('the example tells of 269 late flights, 95 held directly and 174 because of their aircraft', () => {
  assert.deepEqual([delhi.result.late, delhi.result.direct, delhi.result.knockOn], [269, 95, 174]);
  assert.equal(lateBy(delhi, 1e6), 269); assert.equal(delhi.lates.filter(l => l.direct).length, 95);
  assert.equal(delhi.lateFrom.reduce((a, b) => a + b), 269);
  assert.match(words(delhi, END), /^269 flights left late\. 174 of them/); assert.match(summary(delhi), /269 flights leave late: 95 held directly, 174/);
});

test('the followed aircraft is late on every leg the film names, in order', () => {
  assert.equal(delhi.hero?.tail, 'VT-ICB'); assert.equal(delhi.hero?.legs.length, 8);
  const offs = delhi.hero!.legs.map(x => outcomeOf(delhi, x).off); assert.deepEqual(offs, [...offs].sort((a, b) => a - b));
  assert.equal(words(delhi, offs[0]!), 'VT-ICB leaves Delhi for Jaipur, 111 minutes late.'); assert.equal(legAt(delhi, offs[0]! - 1), -1); assert.equal(legAt(delhi, END), -1);
});

test('any aircraft can be followed, and every minute of its day has a true line', () => {
  const change = { ...nothing(), closures: [{ airport: at('DEL'), start: 90, end: 270 }] }, result = simulate(day, change, limits);
  for (const p of day.planes.filter((_, i) => i % 40 === 0)) { const t = tellOf(day, airports, change, result, p.tail); assert.ok(t.hero?.chosen); assert.equal(t.hero.legs.length, p.flights.length); for (let m = 0; m <= END; m += 10) { const w = words(t, m); assert.ok(w.startsWith(p.tail) && !/undefined|NaN/.test(w), w); } }
  assert.equal(tellOf(day, airports, change, result, 'nobody').hero?.tail, 'VT-ICB');
});

test('chains and lost time add up to the result', () => {
  assert.equal(delhi.chains.length, 5); assert.equal(delhi.chains[0]!.tail, 'VT-ICB'); assert.deepEqual(delhi.chains.map(c => c.legs.length), [8, 7, 7, 7, 6]);
  assert.equal(delhi.hurts.reduce((a, h) => a + h.late, 0), 269); assert.equal(delhi.hurts.reduce((a, h) => a + h.knockOn, 0), 174); assert.equal(delhi.hurts[0]!.airport, at('DEL')); assert.ok(delhi.hurts.every(h => h.direct <= h.minutes));
});

test('there is always something true to say, and time always moves on', () => {
  const tales = [delhi, tale({}), tale({ closures: [{ airport: at('AGX'), start: 0, end: 30 }] }), tale({ holds: [{ plane: 5, flight: 1, minutes: 120 }] }), tale({ closures: ['DEL', 'BOM', 'BLR', 'CCU', 'HYD'].map((c, i) => ({ airport: at(c), start: i * 200, end: i * 200 + 300 })) })];
  for (const t of tales) for (let m = 0; m <= END; m += 5) { const w = words(t, m); assert.ok(w.length > 10 && !/undefined|NaN|Infinity/.test(w), w); assert.ok(pace(t, m) >= 9 && pace(t, m) <= 120); }
  assert.match(words(tale({}), END), /2,934 flights, all as they were flown/);
});

test('north is up, east is right, and the sun is up at noon only', () => {
  for (const phone of [false, true]) {
    const p = projector(poseAt(540, 0, { x: 0, z: 0, spread: 0 }, phone), 1000, 700), spot = (lon: number, lat: number) => { const [x, z] = place(lon, lat); return p(x, 0, z); };
    assert.ok(spot(77, 32)[1] < spot(77, 10)[1]); assert.ok(spot(90, 22)[0] > spot(72, 22)[0]); assert.ok(spot(77, 20)[2] > 0);
  }
  assert.ok(sunHeight(480) > 0.6); assert.ok(sunHeight(0) < 0); assert.ok(sunHeight(1200) < 0);
});

test('the picture gets lighter only when a machine really is too slow', () => {
  const run = (from: Quality, ms: number) => { let s = ready(from); for (let i = 0; i < 400; i++) s = step(s, ms); return s.quality; };
  assert.equal(run('full', 16.7), 'full'); assert.equal(run('full', 4), 'full'); assert.equal(run('full', 60), 'still'); assert.equal(run('full', 33.3), 'full', 'a device that holds every page at 30 frames a second keeps its picture'); assert.equal(run('light', 16.7), 'light');
  let u = ready('full'); for (let i = 0; i < 400; i++) u = step(u, { full: 44, light: 28, still: 9 }[u.quality]); assert.equal(u.quality, 'still');
  let w = ready('full'); for (let i = 0; i < 400; i++) w = step(w, { full: 44, light: 17, still: 9 }[w.quality]); assert.equal(w.quality, 'light');
  let s = ready('full'); for (let i = 0; i < 400; i++) s = step(s, i % 40 ? 16.7 : 120); assert.equal(s.quality, 'full', 'single hitches are forgiven');
});
