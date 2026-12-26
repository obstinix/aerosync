import '@fontsource/spectral/latin-200.css';
import '@fontsource/spectral/latin-300.css';
import '@fontsource/spectral/latin-400.css';
import './style.css';
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { longDate, readScenario, toChange, useBase, useDay, writeScenario, type Airport, type Base, type Scenario } from './data.ts';
import { simulate } from './engine.ts';
import { tellOf } from './film/story.ts';
import { About } from './ui/About.tsx';
import { Airports, MOST } from './ui/Airports.tsx';
import { Mark } from './ui/Mark.tsx';
import { Panel } from './ui/Panel.tsx';
import { Stage } from './ui/Stage.tsx';

const query = () => location.hash.split('?')[1] ?? '', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function Failed({ retry }: { retry: () => void }) { return <main className="notice" role="alert"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40H1000M0 60C90 50 190 8 330 8S640 100 780 100S940 80 1000 60" /></svg><h1>The flight data did not load.</h1><p>Check your connection, then try again.</p><button type="button" className="plain" onClick={retry}>Try again</button></main>; }

function Day({ base }: { base: Base }) {
  const [scenario, set] = useState(() => readScenario(query(), base.index.days)), day = useDay(scenario.date), [open, show] = useState<'airports' | 'day' | 'about' | null>(null), [copied, tellCopied] = useState(''), written = useRef(''), airports = base.index.airports;
  useEffect(() => { written.current = writeScenario(scenario); history.replaceState(null, '', `#/?${written.current}`); }, [scenario]);
  useEffect(() => { const go = () => { if (query() && query() !== written.current) set(readScenario(query(), base.index.days)); }; addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  const change = (next: Partial<Scenario>) => set(old => ({ ...old, swaps: [], ...next })), kept = useRef(day.value); if (day.value) kept.current = day.value;
  const loaded = day.value?.date === scenario.date ? day.value.day : null;
  const tale = useMemo(() => { if (!loaded) return null; const c = toChange({ ...scenario, closures: scenario.closures.slice(0, MOST) }, loaded, airports); return tellOf(loaded, airports, c, simulate(loaded, c, base.limits)); }, [loaded, scenario]), last = useRef(tale); if (tale) last.current = tale;
  const busy = useMemo(() => { const n = airports.map(() => 0); if (loaded) for (const p of loaded.planes) for (const f of p.flights) { n[f.from]!++; n[f.to]!++; } return n; }, [loaded]);
  const close = (a: Airport, also = false) => { const old = scenario.closures.at(-1), hours = { start: old?.start ?? 90, end: old?.end ?? 270 }; change({ closures: [...(also ? scenario.closures : []), { airport: a.code, ...hours }].slice(-MOST) }); show(null); };
  const share = async () => { try { await navigator.clipboard.writeText(location.href); tellCopied('Link copied'); } catch { tellCopied('Copy the address above'); } setTimeout(() => tellCopied(''), 2400); };
  if (day.failed) return <Failed retry={day.retry} />;
  const shown = tale ?? last.current; if (!shown) return <Waiting />;
  return <>
    <Stage paused={open !== null} tale={shown} busy={busy} calm={calm} onClose={i => close(airports[i]!)} onOpen={i => change({ closures: scenario.closures.filter((_, j) => j !== i) })} onHours={(i, start, end) => change({ closures: scenario.closures.map((c, j) => j === i ? { ...c, start, end } : c) })}
      menu={picture => <><button type="button" onClick={() => show('airports')}><span className="wide">Close an airport</span><span className="narrow">Airports</span></button><button type="button" onClick={() => show('day')}><span className="wide">{longDate(scenario.date)}</span><span className="narrow">{longDate(scenario.date).replace(/^\D+(\d+ \w{3}).*/, '$1')}</span></button><button type="button" className="right" onClick={share}><span className="wide">{copied || 'Copy link'}</span><span className="narrow">{copied ? 'Copied' : 'Link'}</span></button><button type="button" onClick={() => show('about')}>About</button>
        {open === 'about' && <About picture={picture} onClose={() => show(null)} />}</>} />
    <span className="sr" role="status">{copied}</span>
    {open === 'airports' && <Airports tale={shown} scenario={scenario} onPick={close} onOpen={i => change({ closures: scenario.closures.filter((_, j) => j !== i) })} onClose={() => show(null)} />}
    {open === 'day' && <Panel title="Choose a day" onClose={() => show(null)}><ul className="days">{base.index.days.map(d => <li key={d}><button type="button" aria-current={d === scenario.date ? 'date' : undefined} onClick={() => { change({ date: d, holds: [] }); show(null); }}><b>{Number(d.slice(8))}</b><span>{longDate(d).split(',')[0]}</span></button></li>)}</ul><p className="note">Six real days in December 2026, replayed from 04:00 until the last aircraft is down. Closed airports stay closed when you change the day.</p></Panel>}
  </>;
}
function Waiting() { return <main className="notice quiet"><p role="status">Loading the flights of the day</p></main>; }
function App() { const base = useBase(); return <><header><a className="brand" href="#/" aria-label="AeroSync, start again with the example" onClick={e => { e.preventDefault(); location.hash = '#/'; location.reload(); }}><Mark /><span>AeroSync</span></a></header>{base.failed ? <Failed retry={base.retry} /> : base.value ? <Day base={base.value} /> : <Waiting />}</>; }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
