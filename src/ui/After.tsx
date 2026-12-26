import { useEffect, useRef, useState } from 'react';
import { clock, count, span, type Index } from '../data.ts';
import type { Swap } from '../engine.ts';
import { flightOf, outcomeOf, type Tale } from '../film/story.ts';

export type Chapter = 'hurt' | 'chains' | 'swaps';
export const CHAPTERS: [Chapter, string][] = [['hurt', 'Worst hit'], ['chains', 'Longest chains'], ['swaps', 'Swaps that help']];
export interface Found { swap: Swap; minutes: number; late: number }
export interface Search { state: 'idle' | 'busy' | 'done' | 'failed'; found: Found[]; before: { minutes: number; late: number } | null }
const NONE: Search = { state: 'idle', found: [], before: null };

/** Looks for swaps away from the page, so that the film never stutters. Forgets the answer when the story changes. */
export function useSwaps(key: string, tale: Tale | null, limits: unknown, wanted: boolean): [Search, () => void] {
  const [search, set] = useState<Search & { key: string }>({ ...NONE, key }), worker = useRef<Worker | null>(null), now = search.key === key ? search : { ...NONE, key };
  const go = () => {
    if (!tale) return; worker.current?.terminate(); const w = worker.current = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' }), found: Found[] = [], before = { minutes: tale.result.minutes, late: tale.result.late };
    set({ key, state: 'busy', found: [], before }); w.onerror = () => set({ key, state: 'failed', found: [], before });
    w.onmessage = e => { if (e.data === 'done') { w.terminate(); set({ key, state: 'done', found: [...found], before }); } else { found.push(e.data); set({ key, state: 'busy', found: [...found], before }); } };
    w.postMessage({ day: tale.day, change: { ...tale.change, swaps: [] }, limits });
  };
  useEffect(() => () => worker.current?.terminate(), [key]); useEffect(() => { if (wanted && now.state === 'idle' && tale?.result.late) go(); }, [wanted, key]);
  return [now, go];
}

export function After({ tale, index, chapter, onChapter, chain, onChain, search, onSearch, swap, onSwap, on, onToggle, onFollow, onClose }: { tale: Tale; index: Index; chapter: Chapter; onChapter: (c: Chapter) => void; chain: number; onChain: (i: number) => void; search: Search; onSearch: () => void; swap: number; onSwap: (i: number) => void; on: boolean; onToggle: (on: boolean) => void; onFollow: (tail: string) => void; onClose: () => void }) {
  const { airports, day, result } = tale, city = (i: number) => airports[i]!.city, last = search.found.at(-1), box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }); }, []);
  return <aside className="after" ref={box} aria-label="What it did" onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <nav aria-label="What it did">{CHAPTERS.map(([c, name]) => <button key={c} type="button" aria-pressed={chapter === c} onClick={() => onChapter(c)}>{name}</button>)}<button type="button" className="plain" onClick={onClose}>Back to the film</button></nav>
    <div className="told" tabIndex={0} role="group" aria-label={CHAPTERS.find(c => c[0] === chapter)![1]}>
      {!result.late && !on ? <p>No flight leaves 15 minutes late or more, so there is nothing to show. Close an airport, or hold a flight.</p> : chapter === 'hurt' ? <>
        <p>Time lost by the flights that left each airport. <b className="direct">Began here</b>, or <b className="knock">came in with a late aircraft</b>.</p>
        <ol className="hurts">{tale.hurts.slice(0, 10).map(h => <li key={h.airport}><span>{city(h.airport)}</span><b>{span(h.minutes)}</b><small>{h.late} of {count(h.flights, 'departure')} late, {h.knockOn} because of their aircraft</small></li>)}</ol>
      </> : chapter === 'chains' ? tale.chains.length ? <>
        <p>One late flight, and every flight it made late.</p>
        <ol className="chains">{tale.chains.map((c, i) => { const a = c.legs[0]!, f = flightOf(tale, a), o = outcomeOf(tale, a), p = day.planes[c.line]!; return <li key={`${a.plane}.${a.flight}`}><button type="button" aria-pressed={chain === i} onClick={() => onChain(i)}><span>{c.tail}</span><b>{c.legs.length} late</b><small>{index.airlines[p.airline]}. Begins with {f.number} in {city(f.from)}, {span(o.late)} late.</small></button>{chain === i && <p className="way">{c.legs.map((l, j) => <span key={j}>{city(flightOf(tale, l).from)} {clock(outcomeOf(tale, l).off)}</span>)}<button type="button" className="plain" onClick={() => onFollow(c.tail)}>Follow it through the day</button></p>}</li>; })}</ol>
      </> : <p>No delay travelled from one flight to the next.</p> : <>
        <p>Two aircraft of one airline and type can trade the rest of their day where both stand. These trades would save the most time.</p>
        {search.state === 'failed' ? <p role="alert">The search stopped unexpectedly. <button type="button" className="plain" onClick={onSearch}>Search again</button></p> : search.state !== 'done' ? <p role="status" className="busy">Trying trades{last ? `. ${count(search.found.length, 'swap')} so far, ${span(search.before!.minutes - last.minutes)} saved` : ''}</p> : !last ? <p role="status">No swap saves half an hour or more here.</p> : <>
          <div className="switch" role="group" aria-label="Compare"><button type="button" aria-pressed={!on} onClick={() => onToggle(false)}><b>{search.before!.late}</b> late without swaps</button><button type="button" aria-pressed={on} onClick={() => onToggle(true)}><b>{last.late}</b> late with {count(search.found.length, 'swap')}</button></div>
          <p role="status">{count(search.found.length, 'swap')} would save {span(search.before!.minutes - last.minutes)} of {span(search.before!.minutes)}.</p>
          <ol className="swaps">{search.found.map((s, i) => { const { planeA, flightA, planeB, flightB } = s.swap, a = day.planes[planeA]!, b = day.planes[planeB]!, fa = a.flights[flightA]!, fb = b.flights[flightB]!; return <li key={i}><button type="button" aria-pressed={swap === i} onClick={() => onSwap(swap === i ? -1 : i)}><span>{city(fa.from)}</span><b>saves {span((i ? search.found[i - 1]!.minutes : search.before!.minutes) - s.minutes)}</b><small>{fa.number} to {city(fa.to)} and {fb.number} to {city(fb.to)} trade aircraft. {index.airlines[a.airline]}, {a.type}.</small></button></li>; })}</ol></>}
      </>}
    </div>
  </aside>;
}
