import '@fontsource/spectral/latin-200.css';
import '@fontsource/spectral/latin-300.css';
import '@fontsource/spectral/latin-400.css';
import './style.css';
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { clock, count, longDate, readScenario, toChange, useBase, useDay, writeScenario, type Airport, type Base, type Scenario } from './data.ts';
import { simulate } from './engine.ts';
import type { Show } from './film/player.ts';
import { flightOf, outcomeOf, tellOf, type Late, type Leg } from './film/story.ts';
import { After, useSwaps, type Chapter } from './ui/After.tsx';
import { Airports, MOST } from './ui/Airports.tsx';
import { How } from './ui/How.tsx';
import { Mark } from './ui/Mark.tsx';
import { Panel } from './ui/Panel.tsx';
import { HELD, Planes } from './ui/Planes.tsx';
import { Stage, type Stop } from './ui/Stage.tsx';

const query = () => location.hash.split('?')[1] ?? '', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function Failed({ retry }: { retry: () => void }) { return <main className="notice" role="alert"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H1000M0 60C90 50 190 8 330 8S640 100 780 100S940 80 1000 60" /></svg><h1>The flight data did not load.</h1><p>Check your connection, then try again.</p><button type="button" className="plain" onClick={retry}>Try again</button></main>; }

type Open = 'airports' | 'day' | 'planes' | 'how' | 'more' | null;
const NOTHING: Stop[] = [], tailIn = () => new URLSearchParams(query()).get('follow');
/** Links to the pages of earlier versions open the part of the film that took their place. */
const first = (): Open => /^#\/aircraft/.test(location.hash) ? 'planes' : /^#\/about/.test(location.hash) ? 'how' : null;

function Day({ base }: { base: Base }) {
  const [scenario, set] = useState(() => readScenario(query(), base.index.days)), [follow, setFollow] = useState(tailIn), day = useDay(scenario.date), [open, show] = useState<Open>(first), [detail, look] = useState<string | null>(null), [copied, tellCopied] = useState(''), written = useRef(''), airports = base.index.airports;
  const [chapter, turnTo] = useState<Chapter | null>(null), [chain, setChain] = useState(0), [swap, setSwap] = useState(-1);
  useEffect(() => { written.current = writeScenario(scenario) + (follow ? `&follow=${encodeURIComponent(follow)}` : ''); history.replaceState(null, '', `#/?${written.current}`); }, [scenario, follow]);
  useEffect(() => { const go = () => { const page = first(); if (page) show(page); if (query() && query() !== written.current) { set(readScenario(query(), base.index.days)); setFollow(tailIn()); } }; addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  const change = (next: Partial<Scenario>) => { set(old => ({ ...old, swaps: [], ...next })); setSwap(-1); };
  const loaded = day.value?.date === scenario.date ? day.value.day : null;
  const tale = useMemo(() => { if (!loaded) return null; const c = toChange({ ...scenario, closures: scenario.closures.slice(0, MOST) }, loaded, airports); return tellOf(loaded, airports, c, simulate(loaded, c, base.limits), follow); }, [loaded, scenario, follow]), last = useRef(tale); if (tale) last.current = tale;
  const busy = useMemo(() => { const n = airports.map(() => 0); if (loaded) for (const p of loaded.planes) for (const f of p.flights) { n[f.from]!++; n[f.to]!++; } return n; }, [loaded]);
  const key = JSON.stringify([scenario.date, scenario.closures, scenario.holds]), [search, again] = useSwaps(key, tale, base.limits, chapter === 'swaps'), swapped = scenario.swaps.length > 0, plain = useRef<{ key: string; lates: Late[] } | null>(null); if (tale && !swapped) plain.current = { key, lates: tale.lates };
  const shown = tale ?? last.current;
  const [view, stops] = useMemo((): [Show | null, Stop[]] => {
    if (!chapter || !shown) return [null, NOTHING]; if (chapter === 'hurt') return [{ kind: 'hurt', lit: [-1, -1] }, NOTHING];
    if (chapter === 'chains') { const c = shown.chains[chain] ?? shown.chains[0]; if (!c) return [{ kind: 'lines', lit: [-1, -1] }, NOTHING]; const at = new Map<number, string[]>(); for (const l of c.legs) { const a = flightOf(shown, l).from; (at.get(a) ?? at.set(a, []).get(a)!).push(clock(outcomeOf(shown, l).off)); } return [{ kind: 'lines', lit: [c.line, -1] }, [...at].map(([airport, times]) => ({ airport, text: times.join(', ') }))]; }
    const s = search.found[swap]?.swap; if (!s) return [{ kind: 'lines', lit: [-1, -1] }, NOTHING]; const line = (plane: number, flight: number) => shown.result.outcomes[plane]![flight]!.flownBy, f = shown.day.planes[s.planeA]!.flights[s.flightA]!;
    return [{ kind: 'lines', lit: [line(s.planeA, s.flightA), line(s.planeB, s.flightB)] }, [{ airport: f.from, text: 'they trade here' }]];
  }, [chapter, chain, swap, shown, search.found]);
  if (day.failed) return <Failed retry={day.retry} />;
  if (!shown) return <Waiting />;
  const close = (a: Airport, also = false) => { const old = scenario.closures.at(-1), hours = { start: old?.start ?? 90, end: old?.end ?? 270 }; change({ closures: [...(also ? scenario.closures : []), { airport: a.code, ...hours }].slice(-MOST) }); show(null); };
  const reopen = (i: number) => change({ closures: scenario.closures.filter((_, j) => j !== i) });
  const hold = (l: Leg, minutes: number) => { const tail = shown.day.planes[l.plane]!.tail, rest = scenario.holds.filter(h => h.tail !== tail || h.flight !== l.flight); change({ holds: minutes >= 5 ? [...rest, { tail, flight: l.flight, minutes }].slice(-HELD) : rest }); };
  const track = (tail: string | null) => { setFollow(tail); show(null); turnTo(null); look(null); };
  const share = async () => { try { await navigator.clipboard.writeText(location.href); tellCopied('Link copied'); } catch { tellCopied('Copy the address above'); } setTimeout(() => tellCopied(''), 2400); };
  const back = () => { show(null); look(null); }, days = <ul className="days">{base.index.days.map(d => <li key={d}><button type="button" aria-current={d === scenario.date ? 'date' : undefined} onClick={() => { change({ date: d, holds: [] }); setFollow(null); show(null); }}><b>{Number(d.slice(8))}</b><span>{longDate(d).split(',')[0]}</span></button></li>)}</ul>;
  const note = <p className="note">Six real days in December 2026, replayed from 04:00 until the last aircraft is down. Closed airports stay closed when you change the day.</p>, plane = shown.hero?.chosen ? shown.day.planes[shown.hero.line]! : null, lateLegs = plane ? shown.hero!.legs.filter(l => outcomeOf(shown, l).late >= 15).length : 0;
  const caption = chapter ? <After tale={shown} index={base.index} chapter={chapter} onChapter={turnTo} chain={chain} onChain={setChain} search={search} onSearch={again} swap={swap} onSwap={setSwap} on={swapped} onToggle={on => { const swaps = on ? search.found.map(f => f.swap) : []; set(old => ({ ...old, swaps })); }} onFollow={track} onClose={() => turnTo(null)} />
    : plane ? <div className="tracked"><b>{plane.tail}</b><p>{base.index.airlines[plane.airline] ?? plane.airline}{plane.type && `, ${plane.type}`}. {count(shown.hero!.legs.length, 'flight')}, {lateLegs || 'none'} late.</p><button type="button" className="plain" onClick={() => { look(plane.tail); show('planes'); }}>Its flights</button><button type="button" className="plain" onClick={() => track(null)}>Stop following</button></div> : null;
  return <>
    <Stage paused={open !== null} tale={shown} busy={busy} calm={calm} view={view} stops={stops} before={swapped && plain.current?.key === key ? plain.current.lates : null} caption={caption} onHold={hold} onFollow={track} onLeave={() => turnTo(null)} onClose={i => close(airports[i]!)} onOpen={reopen} onHours={(i, start, end) => change({ closures: scenario.closures.map((c, j) => j === i ? { ...c, start, end } : c) })}
      menu={picture => <>
        <button type="button" onClick={() => show('airports')}><span className="wide">Close an airport</span><span className="narrow">Airports</span></button>
        <button type="button" onClick={() => show('planes')}>Aircraft</button>
        <button type="button" aria-pressed={chapter !== null} onClick={() => turnTo(chapter ? null : 'hurt')}><span className="wide">What it did</span><span className="narrow">Result</span></button>
        <button type="button" className="roomy" onClick={() => show('day')}><span className="wide">{longDate(scenario.date)}</span><span className="narrow">{longDate(scenario.date).replace(/^\D+(\d+ \w{3}).*/, '$1')}</span></button>
        <button type="button" className="right roomy" onClick={share}>{copied || 'Copy link'}</button><button type="button" className="roomy" onClick={() => show('how')}>How it works</button>
        <button type="button" className="tight" onClick={() => show('more')}>More</button>
        {open === 'how' && <How base={base} tale={shown} date={scenario.date} picture={picture} onClose={back} />}</>} />
    <span className="sr" role="status">{copied}</span>
    {open === 'airports' && <Airports tale={shown} scenario={scenario} onPick={close} onOpen={reopen} onClose={back} />}
    {open === 'planes' && <Planes key={detail ?? ''} tale={shown} index={base.index} first={detail} onHold={hold} onFollow={track} onClose={back} />}
    {open === 'day' && <Panel title="Choose a day" onClose={back}>{days}{note}</Panel>}
    {open === 'more' && <Panel title={longDate(scenario.date).replace(/ \d{4}$/, '')} onClose={back}><p className="acts"><button type="button" className="plain" onClick={share}>{copied || 'Copy link'}</button><button type="button" className="plain" onClick={() => show('how')}>How it works</button></p>{days}{note}</Panel>}
  </>;
}
function Waiting() { return <main className="notice quiet"><p role="status">Loading the flights of the day</p></main>; }
function App() { const base = useBase(); return <><header><a className="brand" href="#/" aria-label="AeroSync, start again with the example" onClick={e => { e.preventDefault(); location.hash = '#/'; location.reload(); }}><Mark /><span>AeroSync</span></a></header>{base.failed ? <Failed retry={base.retry} /> : base.value ? <Day base={base.value} /> : <Waiting />}</>; }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
