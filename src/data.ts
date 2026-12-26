import { useEffect, useState } from 'react';
import { readDay, type Change, type Day, type Limits, type Swap } from './engine.ts';

export interface Airport { code: string; city: string; country: string; lat: number; lon: number }
interface Test { tested: number; median_error: number; p90_error: number }
export interface Index {
  days: string[]; airports: Airport[]; airlines: Record<string, string>;
  quality: { stretches: number; flights: number; dropped: Record<string, number>; airports: { hidden: number; answered: number; right: number }; timing: { takeoff: Test; landing: Test } };
}
export interface Backtest {
  testedDays: string[]; pairs: number; lateBefore: number; error: { model: number; onTime: number; sameDelay: number };
  flagged: number; flaggedRight: number; reallyLate: number;
}
export interface Base { index: Index; limits: Limits; backtest: Backtest }

const cache = new Map<string, Promise<unknown>>();
async function fetchJson(name: string) {
  const response = await fetch(`./data/${name}.json`);
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}
function get<T>(name: string): Promise<T> {
  if (!cache.has(name)) { const p = fetchJson(name); p.catch(() => cache.delete(name)); cache.set(name, p); }
  return cache.get(name) as Promise<T>;
}

type Loaded<T> = { value?: T; failed: boolean; retry: () => void };
function useLoaded<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [state, set] = useState<{ key: string; value?: T; failed: boolean }>({ key, failed: false }), [turn, again] = useState(0);
  useEffect(() => { let on = true; load().then(value => on && set({ key, value, failed: false }), () => on && set({ key, failed: true })); return () => { on = false; }; }, [key, turn]);
  return { value: state.value, failed: state.failed, retry: () => { set(s => ({ ...s, failed: false })); again(n => n + 1); } };
}

export const useBase = () => useLoaded<Base>('base', async () => {
  const [raw, limits, backtest] = await Promise.all([get<Omit<Index, 'airports'> & { airports: [string, string, string, number, number][] }>('index'), get<Limits>('limits'), get<Backtest>('backtest')]);
  return { limits, backtest, index: { ...raw, airports: raw.airports.map(([code, city, country, lat, lon]) => ({ code, city, country, lat, lon })) } };
});
export const useDay = (date: string) => useLoaded<{ date: string; day: Day }>(date, async () => ({ date, day: readDay(await get(date)) }));

export interface Scenario { date: string; closures: { airport: string; start: number; end: number }[]; holds: { tail: string; flight: number; minutes: number }[]; swaps: Swap[] }
export const EXAMPLE = { airport: 'DEL', start: 90, end: 270 };

export function toChange(s: Scenario, day: Day, airports: Airport[]): Change {
  return {
    closures: s.closures.map(c => ({ ...c, airport: airports.findIndex(a => a.code === c.airport) })).filter(c => c.airport >= 0),
    holds: s.holds.map(h => ({ ...h, plane: day.planes.findIndex(p => p.tail === h.tail) })).filter(h => h.plane >= 0 && day.planes[h.plane]!.flights[h.flight]),
    swaps: s.swaps,
  };
}

/** The scenario lives in the address, so a link shows someone else the same thing. */
export function readScenario(query: string, days: string[]): Scenario {
  const q = new URLSearchParams(query), number = (x: string | undefined, low: number, high: number) => Math.min(high, Math.max(low, Math.round(Number(x)) || 0));
  const split = (name: string) => (q.get(name) ?? '').split(',').filter(Boolean).slice(0, 8).map(x => x.split('.'));
  const closures = split('close').map(([airport = '', start, end]) => ({ airport, start: number(start, 0, 1410), end: number(end, 30, 1440) })).filter(c => c.end > c.start);
  const holds = split('hold').map(([tail = '', flight, minutes]) => ({ tail, flight: number(flight, 0, 30), minutes: number(minutes, 5, 720) }));
  const date = q.get('day') ?? '';
  return { date: days.includes(date) ? date : days[1] ?? days[0]!, closures: q.has('day') ? closures : [EXAMPLE], holds, swaps: [] };
}
export function writeScenario(s: Scenario): string {
  const parts = [`day=${s.date}`];
  if (s.closures.length) parts.push(`close=${s.closures.map(c => `${c.airport}.${c.start}.${c.end}`).join(',')}`);
  if (s.holds.length) parts.push(`hold=${s.holds.map(h => `${h.tail}.${h.flight}.${h.minutes}`).join(',')}`);
  return parts.join('&');
}

/** Minutes after 04:00 as a clock time in India. */
export function clock(minute: number): string {
  const m = ((Math.round(minute) + 240) % 1440 + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
export const longDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
export function span(minutes: number): string {
  const m = Math.round(minutes), h = Math.floor(m / 60);
  return h ? `${h.toLocaleString('en-GB')} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}
