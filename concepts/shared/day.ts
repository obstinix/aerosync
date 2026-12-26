import { readDay, simulate, nothing, LATE, type Day, type Limits, type Result, type Closure } from '../../src/engine.ts';

export interface Airport { code: string; city: string; country: string; lat: number; lon: number }
export interface World { date: string; day: Day; airports: Airport[]; airlines: Record<string, string>; limits: Limits; plain: Result; flights: number; close: (closures: Closure[]) => Result; at: (code: string) => number }

const read = async (name: string) => { const r = await fetch(`/data/${name}.json`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); };

export async function load(date = '2026-12-16'): Promise<World> {
  const [index, limits, rows] = await Promise.all([read('index'), read('limits'), read(date)]);
  const day = readDay(rows), airports: Airport[] = index.airports.map(([code, city, country, lat, lon]: [string, string, string, number, number]) => ({ code, city, country, lat, lon }));
  return {
    date, day, airports, airlines: index.airlines, limits, plain: simulate(day, nothing(), limits),
    flights: day.planes.reduce((n, p) => n + p.flights.length, 0),
    close: closures => simulate(day, { ...nothing(), closures }, limits),
    at: code => airports.findIndex(a => a.code === code),
  };
}
export const EXAMPLE = { code: 'DEL', start: 90, end: 270 };
export { LATE };
/** Minutes after 04:00 as an Indian clock time. */
export const clock = (minute: number) => { const m = ((Math.round(minute) + 240) % 1440 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const n = (x: number) => x.toLocaleString('en-GB');
