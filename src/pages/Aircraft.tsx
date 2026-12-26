import { useMemo, useState } from 'react';
import { clock, count } from '../data.ts';
import { LATE } from '../engine.ts';
import type { Shared } from '../main.tsx';
import { Strips } from '../Strips.tsx';

const PAGE = 40, SPAN = 1620;

export function Aircraft({ base, day, scenario, result, change }: Shared) {
  const [words, setWords] = useState(''), [onlyLate, setOnlyLate] = useState(false), [shown, setShown] = useState(PAGE), [open, setOpen] = useState<string>('');
  const airports = base.index.airports;
  const rows = useMemo(() => {
    const w = words.trim().toLowerCase();
    return day.planes.map((p, i) => ({ p, i, late: result.outcomes[i]!.filter(o => o.late >= LATE).length }))
      .filter(r => (!onlyLate || r.late) && (!w || [r.p.tail, r.p.type, base.index.airlines[r.p.airline] ?? '', ...r.p.flights.flatMap(f => [f.number, airports[f.from]!.city, airports[f.to]!.city])].some(x => x.toLowerCase().includes(w))))
      .sort((a, b) => b.late - a.late || b.p.flights.length - a.p.flights.length || a.p.tail.localeCompare(b.p.tail));
  }, [day, result, words, onlyLate]);
  const hold = (tail: string, flight: number, minutes: number) => change({ holds: [...scenario.holds.filter(h => h.tail !== tail || h.flight !== flight), { tail, flight, minutes }].slice(-8) });
  return <>
    <h1>Every aircraft, all day</h1>
    <p className="lead">Each row is one aircraft from 04:00 to the small hours. Open one to read its flights and hold any of them. Where a registration is not known, the row shows the transponder code, such as 801983.</p>
    <div className="filter"><label>Search<input type="search" value={words} placeholder="Tail, flight, airline or city" onChange={e => { setWords(e.target.value); setShown(PAGE); }} /></label><label className="check"><input type="checkbox" checked={onlyLate} onChange={e => { setOnlyLate(e.target.checked); setShown(PAGE); }} /> Only late ones</label><p role="status">{count(rows.length, 'aircraft', 'aircraft')}</p></div>
    {scenario.holds.length > 0 && <p>You are holding {count(scenario.holds.length, 'flight')}. <a href={`#/?${location.hash.split('?')[1] ?? ''}`}>See what it does to the day</a> or <button className="quiet" onClick={() => change({ holds: [] })}>release all</button></p>}
    {rows.length ? <><div className="hours" aria-hidden="true">{[0, 240, 480, 720, 960, 1200, 1440].map(m => <span key={m} style={{ left: `${m / SPAN * 100}%` }}>{clock(m)}</span>)}</div>
      <ul className="board">{rows.slice(0, shown).map(({ p, i, late }) => <li key={p.tail}>
        <button aria-expanded={open === p.tail} onClick={() => setOpen(open === p.tail ? '' : p.tail)}>
          <span className="tail"><b>{p.tail}</b> <span className="dim">{base.index.airlines[p.airline]}</span></span>
          <span className="bars" aria-hidden="true">{p.flights.map((f, j) => { const o = result.outcomes[i]![j]!, width = `${(f.on - f.off) / SPAN * 100}%`; return <span key={j}>{o.late > 0 && <i className="ghost" style={{ left: `${f.off / SPAN * 100}%`, width }} />}<i className={o.late < LATE ? '' : o.root === i * 100 + j ? 'direct' : 'knock'} style={{ left: `${o.off / SPAN * 100}%`, width }} /></span>; })}</span>
          <span className="n">{count(p.flights.length, 'flight')}{late ? `, ${late} late` : ''}</span>
        </button>
        {open === p.tail && <Strips day={day} result={result} plane={i} airports={airports} onHold={(flight, minutes) => hold(p.tail, flight, minutes)} />}
      </li>)}</ul>
      {rows.length > shown && <button onClick={() => setShown(shown + 100)}>Show more</button>}</> : <p>No aircraft matches this. Try a city such as Pune, or an airline.</p>}
  </>;
}
