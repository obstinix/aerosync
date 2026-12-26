import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { clock, count, type Airport, type Scenario } from '../data.ts';
import type { Tale } from '../film/story.ts';
import { Panel } from './Panel.tsx';

export const MOST = 5;
/** Every Indian airport with flights that day, the busiest first and largest. */
export function Airports({ tale, scenario, onPick, onOpen, onClose }: { tale: Tale; scenario: Scenario; onPick: (a: Airport, also: boolean) => void; onOpen: (index: number) => void; onClose: () => void }) {
  const [words, type] = useState(''), [at, go] = useState(scenario.closures.some(c => c.airport === 'DEL') ? 1 : 0), list = useRef<HTMLUListElement>(null);
  const all = useMemo(() => { const n = tale.airports.map(() => 0); for (const p of tale.day.planes) for (const f of p.flights) { n[f.from]!++; n[f.to]!++; } return tale.airports.map((a, i) => ({ a, n: n[i]! })).filter(x => x.a.country === 'IN' && x.n).sort((p, q) => q.n - p.n); }, [tale.day]);
  const w = words.trim().toLowerCase(), found = all.filter(({ a }) => !w || a.city.toLowerCase().includes(w) || a.code.toLowerCase().startsWith(w)), shut = new Set(scenario.closures.map(c => c.airport)), full = scenario.closures.length >= MOST;
  const pick = (a: Airport, also: boolean) => { if (!shut.has(a.code)) onPick(a, also); };
  const keys = (e: KeyboardEvent) => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); const next = Math.min(found.length - 1, Math.max(0, at + d)); go(next); list.current?.children[next]?.scrollIntoView({ block: 'nearest' }); } if (e.key === 'Enter' && found[at]) { e.preventDefault(); pick(found[at]!.a, false); } };
  return <Panel title="Close an airport" onClose={onClose}>
    {scenario.closures.length > 0 && <ul className="shut">{scenario.closures.map((c, i) => <li key={c.airport}><span>{tale.airports.find(a => a.code === c.airport)?.city ?? c.airport}<small>closed {clock(c.start)} to {clock(c.end)}</small></span><button type="button" className="plain" onClick={() => onOpen(i)}>Reopen<span className="sr"> {c.airport}</span></button></li>)}</ul>}
    <label className="find"><span className="sr">Find an airport</span><input value={words} placeholder="City or code" autoComplete="off" spellCheck={false} aria-controls="airports" onChange={e => { type(e.target.value); go(0); }} onKeyDown={keys} /></label>
    {found.length ? <ul className="airports" id="airports" aria-label="Airports" ref={list}>{found.map(({ a, n }, i) => <li key={a.code} className={`${i === at ? 'at' : ''}${shut.has(a.code) ? ' is-shut' : ''}`} style={{ fontSize: `${Math.max(19, Math.min(44, 14 + Math.sqrt(n) * 1.15))}px` }} onPointerMove={() => go(i)} onFocus={() => go(i)}>
      <button type="button" className="city" disabled={shut.has(a.code)} onClick={() => pick(a, false)}><span>{a.city}</span> <small>{shut.has(a.code) ? 'closed' : count(n, 'flight')}</small></button>
      {!shut.has(a.code) && scenario.closures.length > 0 && !full && <button type="button" className="plain" onClick={() => pick(a, true)}>close <span className="sr">{a.city} </span>too</button>}</li>)}</ul>
      : <p className="none">No airport matches “{words.trim()}”. Try a city such as Pune, or a code such as PNQ.</p>}
    {full && <p className="note">Five airports can be closed at once. Reopen one to choose another.</p>}
  </Panel>;
}
