import '@fontsource/b612/latin-400.css';
import '@fontsource/b612/latin-700.css';
import './style.css';
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { readScenario, toChange, useBase, useDay, writeScenario, type Base, type Scenario } from './data.ts';
import { nothing, simulate, type Day, type Result } from './engine.ts';
import { About } from './pages/About.tsx';
import { Aircraft } from './pages/Aircraft.tsx';
import { Replay } from './pages/Replay.tsx';

export interface Shared { base: Base; day: Day; scenario: Scenario; result: Result; plain: Result; change: (next: Partial<Scenario>) => void }

const PAGES = [['', 'The day'], ['aircraft', 'Aircraft'], ['about', 'How it works']] as const;
const here = () => { const [path = '', query = ''] = location.hash.replace(/^#\/?/, '').split('?'); return { page: PAGES.some(([p]) => p === path) ? path : '', query }; };

function Failed({ retry }: { retry: () => void }) {
  return <main id="main"><h1>The flight data did not load</h1><p>Check your connection, then try again.</p><button className="primary" onClick={retry}>Try again</button></main>;
}

function Workbench({ base, page, query }: { base: Base; page: string; query: string }) {
  const [scenario, set] = useState(() => readScenario(query, base.index.days)), day = useDay(scenario.date);
  const written = useRef('');
  const change = (next: Partial<Scenario>) => set(old => ({ ...old, swaps: [], ...next }));
  useEffect(() => {
    const address = writeScenario(scenario);
    if (address === written.current && here().query === address) return;
    written.current = address;
    history.replaceState(null, '', `#/${here().page}?${address}`);
  }, [scenario, page]);
  useEffect(() => { if (query && query !== written.current) { written.current = query; set(readScenario(query, base.index.days)); } }, [query]);

  const loaded = day.value?.date === scenario.date ? day.value.day : null;
  const plain = useMemo(() => loaded && simulate(loaded, nothing(), base.limits), [loaded]);
  const result = useMemo(() => loaded && simulate(loaded, toChange(scenario, loaded, base.index.airports), base.limits), [loaded, scenario]);
  if (day.failed) return <Failed retry={day.retry} />;
  if (!loaded || !plain || !result) return <main id="main"><p role="status">Loading the flights of this day…</p></main>;
  const shared = { base, day: loaded, scenario, result, plain, change };
  return <main id="main" tabIndex={-1}>{page === 'aircraft' ? <Aircraft {...shared} /> : <Replay {...shared} />}</main>;
}

function App() {
  const base = useBase(), [place, move] = useState(here);
  useEffect(() => {
    const go = () => { const next = here(); move(old => { if (old.page !== next.page) { scrollTo(0, 0); requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true })); } return next; }); };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  useEffect(() => { document.title = place.page ? `${PAGES.find(([p]) => p === place.page)![1]} · AeroSync` : 'AeroSync: what one closed runway does to a day of flying'; }, [place.page]);
  const query = () => here().query;
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="top">
      <a className="brand" href="#/"><img src="./icon.svg" width="30" height="30" alt="" />AeroSync</a>
      <nav aria-label="Pages">{PAGES.map(([path, label]) => <a key={path} href={`#/${path}`} aria-current={place.page === path ? 'page' : undefined} onClick={e => { e.preventDefault(); location.hash = `#/${path}${query() ? `?${query()}` : ''}`; }}>{label}</a>)}</nav>
    </header>
    {base.failed ? <Failed retry={base.retry} /> : !base.value ? <main id="main"><p role="status">Loading…</p></main>
      : place.page === 'about' ? <main id="main" tabIndex={-1}><About base={base.value} /></main> : <Workbench base={base.value} page={place.page} query={place.query} />}
    <footer>
      <p>Position reports from <a href="https://www.adsb.lol/">adsb.lol</a> and its contributors, under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>. AeroSync is not connected to any airline and is not for planning real flights.</p>
      <p><a href="https://github.com/obstinix/aerosync">Source on GitHub</a></p>
    </footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
