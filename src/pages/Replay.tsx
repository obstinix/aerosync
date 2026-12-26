import { useEffect, useMemo, useRef, useState } from 'react';
import { clock, count, longDate, span, toChange, type Airport } from '../data.ts';
import { LATE, rotations, type Swap } from '../engine.ts';
import type { Shared } from '../main.tsx';
import { Strips } from '../Strips.tsx';

const HALF_HOURS = Array.from({ length: 49 }, (_, i) => i * 30);

function Controls({ base, day, scenario, change }: Shared) {
  const airports = base.index.airports, busy = useMemo(() => {
    const n = airports.map(() => 0);
    for (const p of day.planes) for (const f of p.flights) { n[f.from]!++; n[f.to]!++; }
    return airports.map((a, i) => ({ ...a, n: n[i]! })).filter(a => a.country === 'IN' && a.n).sort((a, b) => b.n - a.n);
  }, [day]);
  const update = (i: number, next: Partial<{ airport: string; start: number; end: number }>) => change({ closures: scenario.closures.map((c, j) => j === i ? { ...c, ...next } : c) });
  const free = busy.find(a => !scenario.closures.some(c => c.airport === a.code));
  return <section className="controls" aria-label="What goes wrong">
    <p className="sentence"><label>On <select value={scenario.date} onChange={e => change({ date: e.target.value, holds: [] })}>{base.index.days.map(d => <option key={d} value={d}>{longDate(d)}</option>)}</select></label></p>
    {scenario.closures.map((c, i) => <p className="sentence" key={i}>
      <label>close <select value={c.airport} onChange={e => update(i, { airport: e.target.value })}>{busy.map(a => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}</select></label>{' '}
      <label>from <select value={c.start} onChange={e => update(i, { start: Number(e.target.value), end: Math.max(c.end, Number(e.target.value) + 30) })}>{HALF_HOURS.slice(0, -1).map(m => <option key={m} value={m}>{clock(m)}</option>)}</select></label>{' '}
      <label>until <select value={c.end} onChange={e => update(i, { end: Number(e.target.value) })}>{HALF_HOURS.filter(m => m > c.start).map(m => <option key={m} value={m}>{m === 1440 ? '04:00 next day' : clock(m)}</option>)}</select></label>
      <button className="quiet" aria-label={`Remove the closure of ${busy.find(a => a.code === c.airport)?.city ?? c.airport}`} onClick={() => change({ closures: scenario.closures.filter((_, j) => j !== i) })}>Remove</button>
    </p>)}
    {scenario.holds.map((h, i) => { const p = day.planes.find(x => x.tail === h.tail), f = p?.flights[h.flight]; return f && <p className="sentence" key={`h${i}`}>hold {f.number} in {airports[f.from]!.city} for {span(h.minutes)} <button className="quiet" aria-label={`Remove the hold on ${f.number}`} onClick={() => change({ holds: scenario.holds.filter((_, j) => j !== i) })}>Remove</button></p>; })}
    <p className="more">{free && scenario.closures.length < 5 && <button onClick={() => change({ closures: [...scenario.closures, { airport: free.code, start: 120, end: 300 }] })}>{scenario.closures.length ? 'Close another airport' : 'Close an airport'}</button>} <a href={`#/aircraft?${location.hash.split('?')[1] ?? ''}`}>Hold a single flight</a></p>
  </section>;
}

function Verdict({ day, result, scenario }: Shared) {
  const flights = day.planes.reduce((n, p) => n + p.flights.length, 0);
  if (!result.late) return <div role="status"><h1>{count(flights, 'flight')}, all as they were flown.</h1><p className="lead">{scenario.closures.length || scenario.holds.length ? `Nothing leaves ${LATE} minutes late or more. The gaps between flights absorb it.` : 'This is the real day. Close an airport to see what would have followed.'}</p></div>;
  return <div role="status">
    <h1>{count(result.late, 'flight')} would leave late.</h1>
    <p className="lead"><b className="knock-text">{result.knockOn.toLocaleString('en-GB')}</b> of them only because their aircraft was still stuck on an earlier flight. <b className="direct-text">{result.direct.toLocaleString('en-GB')}</b> {result.direct === 1 ? 'is' : 'are'} held up directly. Together they lose {span(result.minutes)}, and the unluckiest waits {span(result.worst)}.</p>
  </div>;
}

const W = 640, H = 700, scale = Math.cos(22 * Math.PI / 180);
const project = (a: { lat: number; lon: number }): [number, number] => [(a.lon - 67.2) * scale * 21.6 + 18, (36 - a.lat) * 22.9 + 10];
const NAMED = new Set(['DEL', 'BOM', 'BLR', 'MAA', 'CCU', 'HYD', 'GAU', 'COK', 'AMD', 'SXR', 'LKO', 'NAG', 'IXZ']), TO_THE_LEFT = new Set(['BOM', 'BLR', 'AMD', 'COK']);

/** India drawn by its flights. No borders: every line is a route flown that day. */
function Map({ base, day, result, scenario, change, time }: Shared & { time: number }) {
  const airports = base.index.airports;
  const { routes, places } = useMemo(() => {
    const lines = new globalThis.Map<string, number>(), stats = airports.map(() => ({ n: 0, late: 0 }));
    day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
      const key = f.from < f.to ? `${f.from}.${f.to}` : `${f.to}.${f.from}`;
      lines.set(key, (lines.get(key) ?? 0) + 1);
      stats[f.from]!.n++; stats[f.to]!.n++;
      if (result.outcomes[i]![j]!.late >= LATE) stats[f.from]!.late++;
    }));
    return { routes: [...lines].map(([key, n]) => { const [a, b] = key.split('.').map(Number) as [number, number]; return { key, n, a: project(airports[a]!), b: project(airports[b]!) }; }), places: airports.map((a, i) => ({ ...a, ...stats[i]!, at: project(a) })).filter(a => a.country === 'IN' && a.n).sort((a, b) => a.n - b.n) }; // Busy airports come last, so that they lie on top.
  }, [day, result]);
  const reach = useMemo(() => new globalThis.Map(places.map(a => [a.code, Math.min(11, Math.min(...places.filter(b => b !== a).map(b => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]))) / 2)])), [day]);
  const flying: { key: string; x: number; y: number; kind: string }[] = [];
  day.planes.forEach((p, i) => p.flights.forEach((f, j) => {
    const o = result.outcomes[i]![j]!, share = (time - o.off) / (f.on - f.off);
    if (share < 0 || share > 1) return;
    const a = project(airports[f.from]!), b = project(airports[f.to]!);
    flying.push({ key: `${i}.${j}`, x: a[0] + (b[0] - a[0]) * share, y: a[1] + (b[1] - a[1]) * share, kind: o.late < LATE ? '' : o.root === i * 100 + j ? 'direct' : 'knock' });
  }));
  const closedNow = new Set(scenario.closures.filter(c => time >= c.start && time < c.end).map(c => c.airport)), chosen = new Set(scenario.closures.map(c => c.airport));
  const toggle = (a: Airport) => change({ closures: chosen.has(a.code) ? scenario.closures.filter(c => c.airport !== a.code) : [...scenario.closures.slice(-4), { airport: a.code, start: scenario.closures.at(-1)?.start ?? 120, end: scenario.closures.at(-1)?.end ?? 300 }] });
  return <svg className="map" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Map of flights at ${clock(time)}. ${flying.length} aircraft in the air.`}>
    <g aria-hidden="true">{routes.map(r => <line key={r.key} x1={r.a[0]} y1={r.a[1]} x2={r.b[0]} y2={r.b[1]} strokeWidth={0.4 + Math.sqrt(r.n) * 0.28} />)}</g>
    {places.map(a => { const r = 2.5 + Math.sqrt(a.n) * 0.55; return <g key={a.code} className={`place${a.late > a.n * 0.1 ? ' hurt' : ''}${chosen.has(a.code) ? ' chosen' : ''}`} role="button" tabIndex={0} aria-pressed={chosen.has(a.code)} aria-label={`${chosen.has(a.code) ? 'Reopen' : 'Close'} ${a.city}. ${count(a.late, 'late departure')}.`}
      onClick={() => toggle(a)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(a); } }}>
      <title>{`${a.city}: ${count(a.late, 'late departure')}`}</title>
      <circle className="reach" cx={a.at[0]} cy={a.at[1]} r={Math.max(r, reach.get(a.code) ?? 0)} /><circle className="dot" cx={a.at[0]} cy={a.at[1]} r={r} />
      {closedNow.has(a.code) && <path className="cross" d={`M${a.at[0] - r} ${a.at[1] - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} />}
    </g>; })}
    <g className="planes" aria-hidden="true">{flying.map(f => <circle key={f.key} className={f.kind} cx={f.x} cy={f.y} r={f.kind ? 3.4 : 2.4} />)}</g>
    <g className="names" aria-hidden="true">{places.filter(a => NAMED.has(a.code)).map(a => { const left = TO_THE_LEFT.has(a.code), gap = 6 + Math.sqrt(a.n) * 0.55; return <text key={a.code} className={left ? 'left' : undefined} x={a.at[0] + (left ? -gap : gap)} y={a.at[1] + 4}>{a.city}</text>; })}</g>
  </svg>;
}

function Timeline({ day, result, time, setTime, playing, setPlaying }: Pick<Shared, 'day' | 'result'> & { time: number; setTime: (t: number) => void; playing: boolean; setPlaying: (on: boolean) => void }) {
  const bins = useMemo(() => {
    const out = Array.from({ length: 52 }, () => [0, 0, 0] as [number, number, number]);
    result.outcomes.forEach((list, i) => list.forEach((o, j) => { const bin = out[Math.min(51, Math.max(0, Math.floor(o.off / 30)))]!; bin[o.late < LATE ? 0 : o.root === i * 100 + j ? 1 : 2]++; }));
    return out;
  }, [day, result]);
  const top = Math.max(...bins.map(b => b[0] + b[1] + b[2]));
  return <section className="timeline" aria-label="Departures through the day">
    <p className="key"><span><i className="ok" />On time</span><span><i className="direct" />Held up directly</span><span><i className="knock" />Late through its aircraft</span></p>
    <svg viewBox="0 0 520 90" preserveAspectRatio="none" role="img" aria-label={`Departures every half hour. The busiest half hour has ${top}.`}>
      {bins.map((b, i) => { let y = 90; return <g key={i}><title>{`${clock(i * 30)}: ${b[0]} on time, ${b[1]} held up, ${b[2]} late through their aircraft`}</title>{(['ok', 'direct', 'knock'] as const).map((kind, k) => { const h = b[k]! / top * 88; y -= h; return h ? <rect key={kind} className={kind} x={i * 10 + 0.8} width={8.4} y={y} height={h} /> : null; })}</g>; })}
      <line x1={time / 3} x2={time / 3} y1="0" y2="90" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="scrub"><button onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play the day'}</button><input type="range" min="0" max="1560" step="5" value={time} aria-label="Time of day" aria-valuetext={clock(time)} onChange={e => { setPlaying(false); setTime(Number(e.target.value)); }} /><output>{clock(time)}</output></div>
  </section>;
}

function Swaps(shared: Shared) {
  const { base, day, scenario, result, change } = shared, airports = base.index.airports;
  const [found, setFound] = useState<{ swap: Swap; minutes: number; late: number }[]>([]), [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle'), [before, setBefore] = useState(0), worker = useRef<Worker | null>(null);
  const key = JSON.stringify([scenario.date, scenario.closures, scenario.holds]);
  useEffect(() => { setFound([]); setState('idle'); return () => worker.current?.terminate(); }, [key]);
  const search = () => {
    worker.current?.terminate();
    const w = worker.current = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' }), list: typeof found = [];
    setFound([]); setState('busy'); setBefore(result.minutes);
    w.onerror = () => setState('failed');
    w.onmessage = e => { if (e.data === 'done') { setState('done'); w.terminate(); if (list.length) change({ swaps: list.map(x => x.swap) }); } else { list.push(e.data); setFound([...list]); } };
    w.postMessage({ day, change: { ...toChange(scenario, day, airports), swaps: [] }, limits: base.limits });
  };
  if (!result.late && !found.length) return null;
  const on = scenario.swaps.length > 0, last = found.at(-1);
  return <section aria-labelledby="swaps"><h2 id="swaps">What an airline could do about it</h2>
    <p>Two aircraft of the same airline and type can trade the rest of their day at an airport where both stand. AeroSync looks for the trades that save the most time.</p>
    {state !== 'done' && <button className="primary" disabled={state === 'busy'} onClick={search}>{state === 'busy' ? 'Looking…' : 'Find aircraft swaps'}</button>}
    <div role="status">{state === 'failed' && <p className="error">The search stopped unexpectedly. Try again.</p>}
      {state === 'done' && (last ? <p className="lead">{count(found.length, 'swap')} would save {span(before - last.minutes)} of {span(before)}. <label className="check"><input type="checkbox" checked={on} onChange={() => change({ swaps: on ? [] : found.map(x => x.swap) })} /> Show the day with them</label></p> : <p>No swap saves half an hour or more here.</p>)}</div>
    {found.length > 0 && <ol className="swaps">{found.map((x, i) => {
      const a = day.planes[x.swap.planeA]!, b = day.planes[x.swap.planeB]!, fa = a.flights[x.swap.flightA]!, fb = b.flights[x.swap.flightB]!;
      return <li key={i}><b>{airports[fa.from]!.city}</b> <span>{fa.number} to {airports[fa.to]!.city} and {fb.number} to {airports[fb.to]!.city} trade aircraft ({base.index.airlines[a.airline]}, {a.type})</span> <span className="n">saves {span((i ? found[i - 1]!.minutes : before) - x.minutes)}</span></li>;
    })}</ol>}
  </section>;
}

function Chains({ base, day, result, scenario }: Shared) {
  const worst = useMemo(() => {
    const behind = new globalThis.Map<number, number>();
    result.outcomes.forEach((list, i) => list.forEach((o, j) => { if (o.late >= LATE && o.root !== i * 100 + j) behind.set(o.root, (behind.get(o.root) ?? 0) + 1); }));
    return [...behind].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [result]);
  const lines = useMemo(() => rotations(day, scenario.swaps), [day, scenario.swaps]);
  if (!worst.length) return null;
  return <section aria-labelledby="chains"><h2 id="chains">The longest chains</h2><p>One late flight, and everything the same aircraft still had to do.</p>
    <div className="racks">{worst.map(([root]) => { const l = lines.findIndex(x => x.some(y => y.plane * 100 + y.flight === root)), p = day.planes[l]!; return <article key={root}><h3>{p.tail} <span className="dim">{base.index.airlines[p.airline]}{p.type && `, ${p.type}`}</span></h3><Strips day={day} result={result} plane={l} airports={base.index.airports} line={lines[l]!} /></article>; })}</div>
  </section>;
}

function Worst({ base, day, result }: Shared) {
  const rows = useMemo(() => {
    const m = base.index.airports.map((a, i) => ({ a, i, n: 0, late: 0, knock: 0, minutes: 0 }));
    day.planes.forEach((p, i) => p.flights.forEach((f, j) => { const o = result.outcomes[i]![j]!, r = m[f.from]!; r.n++; r.minutes += o.late; if (o.late >= LATE) { r.late++; if (o.root !== i * 100 + j) r.knock++; } }));
    return m.filter(r => r.late).sort((a, b) => b.minutes - a.minutes).slice(0, 10);
  }, [result]);
  if (!rows.length) return null;
  return <section aria-labelledby="where"><h2 id="where">Where it hurts</h2><div className="scroll" tabIndex={0} role="region" aria-label="Table of airports"><table>
    <thead><tr><th scope="col">Departing from</th><th scope="col" className="n">Late</th><th scope="col" className="n">Of</th><th scope="col" className="n">Through their aircraft</th><th scope="col" className="n">Time lost</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.i}><th scope="row">{r.a.city}</th><td className="n">{r.late}</td><td className="n">{r.n}</td><td className="n">{r.knock}</td><td className="n">{span(r.minutes)}</td></tr>)}</tbody>
  </table></div></section>;
}

export function Replay(shared: Shared) {
  const [time, setTime] = useState(300), [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), frame = 0;
    const step = (now: number) => { const gone = Math.min(100, now - last); last = now; setTime(t => { if (t >= 1560) { setPlaying(false); return 1560; } return Math.min(1560, t + gone * 0.06); }); frame = requestAnimationFrame(step); };
    setTime(t => t >= 1555 ? 0 : t);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return <>
    <div className="stage">
      <div><Controls {...shared} /><Verdict {...shared} /><Timeline {...shared} time={time} setTime={setTime} playing={playing} setPlaying={setPlaying} /></div>
      <figure><Map {...shared} time={time} /><figcaption>Aircraft in the air at {clock(time)}. Select an airport to close it.</figcaption></figure>
    </div>
    <Swaps {...shared} /><Chains {...shared} /><Worst {...shared} />
  </>;
}
