import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { clock, count } from '../data.ts';
import { Player, type Show, type Sight } from '../film/player.ts';
import { choose, chosen, guess, type Quality } from '../film/quality.ts';
import { tall, type Screen } from '../film/screen.ts';
import { curtain, END, flightOf, lateBy, legAt, onMap, opening, outcomeOf, summary, words, type Late, type Leg, type Tale } from '../film/story.ts';
import { bow, climb } from '../film/screen.ts';
import { place } from '../film/camera.ts';
import { DayLine, moveSun, type Needle } from './DayLine.tsx';
import { Opening } from './Opening.tsx';
import { setWatch, Watch, type Hands } from './Watch.tsx';

const NAMED = ['DEL', 'BOM', 'BLR', 'CCU', 'HYD', 'MAA', 'GAU', 'SXR'];
export interface Picture { quality: Quality; automatic: boolean; set: (q: Quality | null) => void }

export interface Stop { airport: number; text: string }
export function Stage({ paused, tale, busy, calm, view, stops, before, caption, onClose, onOpen, onHours, onHold, onFollow, onLeave, menu }: { paused: boolean; /** A view on the finished day instead of the running film. */ view: Show | null; stops: Stop[]; before: Late[] | null; caption: ReactNode; onHold: (leg: Leg, minutes: number) => void; onFollow: (tail: string) => void; /** Goes from a view on the finished day back to the film. */ onLeave: () => void; tale: Tale; busy: number[]; calm: boolean; onClose: (airport: number) => void; onOpen: (index: number) => void; onHours: (index: number, start: number, end: number) => void; menu: (p: Picture) => ReactNode }) {
  const [pick, setPick] = useState<Quality | null>(chosen), [quality, setQuality] = useState<Quality>(() => pick ?? guess()), [showing, show] = useState(false), [title, setTitle] = useState(!calm), [playing, setPlaying] = useState(false), [pointed, point] = useState(-1), [flying, fly] = useState<{ x: number; y: number; line: number; text: string } | null>(null), [failed, fail] = useState(false);
  const host = useRef<HTMLDivElement>(null), holder = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), hour = useRef<HTMLTimeElement>(null), late = useRef<HTMLParagraphElement>(null), line = useRef<HTMLParagraphElement>(null), needle = useRef<Needle | null>(null), watch = useRef<Hands | null>(null), player = useRef<Player | null>(null);
  const leave = useRef(onLeave), views = useRef({ view, stops }), picked = useRef(pick), story = useRef(tale), shaping = useRef(false), titled = useRef(title), hover = useRef(-1); views.current = { view, stops }; leave.current = onLeave; picked.current = pick; story.current = tale; titled.current = title; hover.current = pointed;
  const home = useMemo(() => tale.airports.map((_, i) => i).filter(i => tale.airports[i]!.country === 'IN' && (busy[i] ?? 0) > 0 && onMap(tale.airports[i]!)), [tale.day, busy]);
  const named = useMemo(() => NAMED.map(c => tale.airports.findIndex(a => a.code === c)).filter(i => i >= 0), [tale.airports]);

  const paint = useCallback((s: Sight) => {
    const t = story.current, m = s.minute, text = (el: HTMLElement | null, v: string) => { if (el && el.textContent !== v) el.textContent = v; };
    text(hour.current, clock(m)); const k = lateBy(t, m); text(late.current, k ? `${k.toLocaleString('en-GB')} ${k === 1 ? 'flight' : 'flights'} late` : ''); text(line.current, words(t, m)); moveSun(needle.current, m); setWatch(watch.current, m, t.change.closures);
    if (titled.current && m > Math.min(opening(t) - 3, curtain(t) + 45)) setTitle(false);
    const shutSpots = t.change.closures.map(c => { const a = t.airports[c.airport]!; return s.project(a.lon, a.lat); });
    const { view: shown, stops: halts } = views.current, aside = shown ? host.current?.querySelector<HTMLElement>('.after') : null, beside = aside && aside.offsetWidth < s.w * 0.9 ? aside.offsetWidth - 12 : 0, below = aside && !beside ? aside.offsetTop + 30 : s.h, roof = s.h < 320 ? 50 : 18, clear = (x: number, y: number) => x > beside && y < below && y > roof, cities: [number, number, number][] = [], taken: [number, number, number][] = [], free = (x: number, y: number, wide: number) => { if (taken.some(([a, b, c]) => x < a + c + 8 && x + wide + 8 > a && Math.abs(y - b) < 44)) return false; taken.push([x, y, wide]); return true; };
    for (const el of labels.current?.children ?? []) {
      const node = el as HTMLElement, put = (x: number, y: number, on: boolean, how = '') => { node.style.visibility = on && x > -20 && x < s.w + 20 && y > 8 && y < s.h - 14 ? 'visible' : 'hidden'; node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) ${how}`; };
      if (node.dataset.hurt) {
        const h = t.hurts[Number(node.dataset.hurt)]; if (!h || s.rise < 0.05) { put(0, 0, false); continue; } const a = t.airports[h.airport]!, [x, y, d] = s.project(a.lon, a.lat, tall(h.minutes, t.hurts[0]!.minutes) * s.rise); put(x, y, d > 0 && clear(x, y) && free(x, y, node.offsetWidth), 'translate(9px,-50%)'); node.style.opacity = String(Math.min(1, s.rise * 1.4)); continue;
      }
      if (node.dataset.stop) { const h = halts[Number(node.dataset.stop)]; if (!h || shown?.kind !== 'lines') { put(0, 0, false); continue; } const a = t.airports[h.airport]!, [x, y, d] = s.project(a.lon, a.lat); put(x, y, d > 0 && clear(x, y) && free(x, y, node.offsetWidth), 'translate(9px,-50%)'); continue; }
      if (shown) { put(0, 0, false); if (node.dataset.a !== undefined) { const i = Number(node.dataset.a); if (hover.current === i) { const a = t.airports[i]!, [x, y] = s.project(a.lon, a.lat); put(x, y, true, 'translate(9px,-50%)'); node.style.opacity = '1'; } } continue; }
      if (node.dataset.shut) {
        const c = t.change.closures[Number(node.dataset.shut)]; if (!c) { put(0, 0, false); continue; } const [x, y, d] = shutSpots[Number(node.dataset.shut)]!, on = m >= c.start && m < c.end + 60, closed = m >= c.start && m < c.end, flip = x > s.w - 190;
        put(x, y - 92, on && d > 0, flip ? 'translateX(-100%)' : ''); node.classList.toggle('flip', flip); const n = closed ? t.waits.filter(w => w.airport === c.airport && m >= w.from && m < w.to).length : 0; text(node.firstElementChild as HTMLElement, closed ? `${t.airports[c.airport]!.city}, closed` : `${t.airports[c.airport]!.city}, open again`); text(node.lastElementChild as HTMLElement, n ? `${n} waiting` : '');
      } else if (node.dataset.plane) {
        const j = legAt(t, m); if (j < 0) { put(0, 0, false); continue; } const x = t.hero!.legs[j]!, f = flightOf(t, x), o = outcomeOf(t, x), u = Math.min(1, (m - o.off) / (f.on - f.off)), a = t.airports[f.from]!, b = t.airports[f.to]!, [ax, az] = place(a.lon, a.lat), [bx, bz] = place(b.lon, b.lat), e = Math.sin(Math.PI * u), side = bow(x.plane, x.flight);
        const [X, Y] = s.project(a.lon + (b.lon - a.lon) * u - (bz - az) * side * e / 0.927, a.lat + (b.lat - a.lat) * u - (bx - ax) * side * e, climb(Math.hypot(ax - bx, az - bz)) * Math.pow(e, 0.55)); text(node, t.hero!.tail); const blocked = shutSpots.some((p, q) => { const c = t.change.closures[q]!; return m >= c.start && m < c.end + 60 && X > p[0] - 60 && X < p[0] + 270 && Math.abs(Y - 32 - p[1] + 66) < 50; }); const half = node.offsetWidth / 2 + 6, crowded = cities.some(([a, b, c]) => X + half > a && X - half < a + c && Math.abs(Y - 20 - b) < 22); put(X, Y - 32, !blocked && !crowded, 'translateX(-50%)');
      } else {
        const i = Number(node.dataset.a), a = t.airports[i]!, [x, y, d] = s.project(a.lon, a.lat), left = x > s.w - 110, own = t.change.closures.some(c => c.airport === i && m >= c.start && m < c.end + 60), under = shutSpots.some((p, q) => { const c = t.change.closures[q]!; return m >= c.start && m < c.end + 60 && x > p[0] - 130 && x < p[0] + 230 && Math.abs(y - p[1] + 68) < 40; });
        const visible = d > 0 && !own && !under; if (visible) cities.push([left ? x - 9 - node.offsetWidth : x + 9, y, node.offsetWidth]);
        put(x, y, d > 0 && !own && !under && !((s.phone || s.h < 320) && a.code === 'MAA' && hover.current !== i), `translate(${left ? 'calc(-100% - 9px)' : '9px'},-50%)`); node.style.opacity = hover.current === i ? '1' : String(1 - 0.4 * s.near);
      }
    }
  }, []);

  useLayoutEffect(() => {
    const p = player.current = new Player(paint, setPlaying, q => { setQuality(q); }, calm), el = host.current!, seen = new ResizeObserver(() => p.size(el.clientWidth, el.clientHeight)); p.size(el.clientWidth, el.clientHeight); seen.observe(el);
    if (import.meta.env.DEV) Object.assign(window, { __player: p });
    return () => { seen.disconnect(); p.dispose(); player.current = null; };
  }, [calm]);
  // The picture is opened on a fresh canvas for every quality, because a canvas keeps its first kind of context for life.
  useEffect(() => {
    let on = true, made: Screen | null = null; const canvas = document.createElement('canvas'), began = performance.now();
    const open = async (q: Quality): Promise<Screen> => { if (q === 'still') return (await import('../film/still.ts')).openStill(canvas); try { return await (await import('../film/film.ts')).openFilm(canvas, q === 'light'); } catch (e) { if (canvas.getContext('webgl2')) throw e; setQuality('still'); throw new Error('no WebGL'); } };
    open(quality).then(async screen => { made = screen; await document.fonts.ready; if (!calm && !showing) await new Promise(r => setTimeout(r, Math.max(0, 1500 - (performance.now() - began)))); if (!on) { screen.dispose(); return; } const old = holder.current!.firstElementChild; holder.current!.append(canvas); const p = player.current!; p.screen?.dispose(); p.show(screen, quality, picked.current !== null); old?.remove(); fail(false); show(true); },
      e => { if (on && (e as Error).message !== 'no WebGL') { if (quality === 'still') fail(true); else setQuality('still'); } });
    const lost = (e: Event) => { e.preventDefault(); if (on) setQuality('still'); }; canvas.addEventListener('webglcontextlost', lost);
    return () => { on = false; canvas.removeEventListener('webglcontextlost', lost); void made; };
  }, [quality]);
  useEffect(() => { player.current?.tell(tale, !shaping.current); shaping.current = false; }, [tale]);
  const onwards = useRef(false), press = () => { const p = player.current!; if (views.current.view) { onwards.current = true; leave.current(); } else p.play(!p.playing); };
  useEffect(() => { player.current?.view(view); if (!view && onwards.current) { onwards.current = false; player.current?.play(true); } }, [view]);
  const resume = useRef(false); useEffect(() => { const p = player.current; if (!p) return; if (paused) { resume.current = p.playing; p.play(false); } else if (resume.current) { resume.current = false; p.play(true); } }, [paused]);
  useEffect(() => { if (!showing) return; const p = player.current!; if (paused) resume.current = !calm; else p.play(!calm); }, [showing]);

  useEffect(() => { const key = (e: globalThis.KeyboardEvent) => { if (e.key !== ' ' || (e.target as HTMLElement).closest('button,a,input,dialog')) return; e.preventDefault(); press(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, []);

  /* Press an airport to close it, drag to turn the land, pinch or roll to come closer. */
  const hands = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(0);
  const under = (e: PointerEvent) => { const name = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (name) return Number(name.dataset.a); const p = player.current!, s = p.sight(), r = host.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, d = e.pointerType === 'mouse' ? 17 : 30; for (const i of home) { const a = tale.airports[i]!, [X, Y, z] = s.project(a.lon, a.lat), q = Math.hypot(X - x, Y - y); if (z > 0 && q < d) { d = q; best = i; } } return best; };
  /** The aircraft in the air under the pointer. */
  const airborne = (e: PointerEvent) => {
    const p = player.current!, s = p.sight(), m = p.minute, r = host.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (view) return null; let best: typeof flying = null, d = e.pointerType === 'mouse' ? 13 : 24;
    tale.day.planes.forEach((plane, i) => plane.flights.forEach((f, j) => { const o = tale.result.outcomes[i]![j]!, u = (m - o.off) / (f.on - f.off); if (u < 0.02 || u > 0.98) return; const a = tale.airports[f.from]!, b = tale.airports[f.to]!; if (!onMap(a) && !onMap(b)) return; const [ax, az] = place(a.lon, a.lat), [bx, bz] = place(b.lon, b.lat), k = Math.sin(Math.PI * u), side = bow(i, j), [X, Y, z] = s.project(a.lon + (b.lon - a.lon) * u - (bz - az) * side * k / 0.927, a.lat + (b.lat - a.lat) * u - (bx - ax) * side * k, climb(Math.hypot(ax - bx, az - bz)) * Math.pow(k, 0.55)), q = Math.hypot(X - x, Y - y); if (z > 0 && q < d) { d = q; best = { x: X, y: Y, line: o.flownBy, text: `${a.city} to ${b.city}${o.late >= 15 ? `, ${o.late} min late` : ''}` }; } })); return best as typeof flying;
  };
  const down = (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button,aside,.watch')) return; e.currentTarget.setPointerCapture(e.pointerId); hands.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (hands.current.size === 1) moved.current = 0; };
  const move = (e: PointerEvent) => {
    const h = hands.current, was = h.get(e.pointerId), p = player.current!; if (!was) { if (e.pointerType === 'mouse' && !(e.target as HTMLElement).closest('aside,.watch')) { const i = under(e); point(i); fly(i < 0 ? airborne(e) : null); } return; }
    const dx = e.clientX - was.x, dy = e.clientY - was.y; if (h.size === 2) { const other = [...h].find(([id]) => id !== e.pointerId)![1], a = Math.hypot(was.x - other.x, was.y - other.y), b = Math.hypot(e.clientX - other.x, e.clientY - other.y); if (a > 0 && b > 0) p.zoom(a / b); moved.current = 99; } else { moved.current += Math.abs(dx) + Math.abs(dy); if (moved.current > 6) p.turn(dx, dy); }
    h.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const up = (e: PointerEvent) => { const known = hands.current.delete(e.pointerId); if (!known || hands.current.size || moved.current > 6) return; const i = under(e); if (i < 0) { const a = airborne(e); if (a) { fly(null); onFollow(tale.day.planes[a.line]!.tail); } return; } const c = tale.change.closures.findIndex(x => x.airport === i); if (c >= 0) onOpen(c); else onClose(i); };
  useEffect(() => { const el = host.current!, roll = (e: WheelEvent) => { e.preventDefault(); player.current?.zoom(Math.exp(e.deltaY * 0.0011)); }; el.addEventListener('wheel', roll, { passive: false }); return () => el.removeEventListener('wheel', roll); }, []);

  const spots = [...new Set([...named, ...(pointed >= 0 ? [pointed] : [])])], set = (q: Quality | null) => { choose(q); setPick(q); setQuality(q ?? guess()); };
  return <>
    <main id="film" className={showing ? 'ready' : ''}>
      <div className={`stage${pointed >= 0 || flying ? ' over' : ''}${view ? ' viewing' : ''}`} ref={host} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={e => hands.current.delete(e.pointerId)} onPointerLeave={() => { point(-1); fly(null); }} onDoubleClick={() => player.current?.level()}>
        <div className="picture" ref={holder} aria-hidden="true" />
        <Opening airports={tale.airports} busy={busy} minute={curtain(tale)} gone={showing} calm={calm} />
        <div className={`labels${title || !showing ? " waiting" : ""}`} ref={labels}>
          {spots.map(i => { const a = tale.airports[i]!, c = tale.change.closures.findIndex(x => x.airport === i), n = tale.lateFrom[i]!; return <button key={i} type="button" data-a={i} className={pointed === i ? 'pointed' : ''} aria-label={c >= 0 ? `Reopen ${a.city}` : `Close ${a.city}`} onFocus={() => point(i)} onBlur={() => point(-1)} onClick={() => c >= 0 ? onOpen(c) : onClose(i)}>{a.city}{pointed === i && <small>{c >= 0 ? 'press to reopen' : n ? `${count(n, 'late departure')}, press to close` : 'press to close'}</small>}</button>; })}
          {tale.change.closures.map((_, i) => <div key={`s${i}`} className="closed" data-shut={i}><span /><small /></div>)}<div className="plane" data-plane="1" />{tale.hurts.slice(0, 8).map((h, i) => <div key={`h${i}`} className="lost" data-hurt={i}>{tale.airports[h.airport]!.city}<small>{h.minutes >= 60 ? `${Math.round(h.minutes / 60)} h` : `${h.minutes} min`}</small></div>)}{stops.map((h, i) => <div key={`p${i}`} className="halt" data-stop={i}>{tale.airports[h.airport]!.city}<small>{h.text}</small></div>)}
        </div>
        {flying && <div className="flying" style={{ transform: `translate(${flying.x + 14}px,${flying.y - 14}px)` }}>{tale.day.planes[flying.line]!.tail}<small>{flying.text}. Press to follow</small></div>}
        {caption}
        <h1 className={title ? '' : 'gone'}>What does one closed runway do to a whole day of flying?</h1>
        {failed && <p className="broken" role="alert">The picture could not be loaded. The day line below still works. Reload the page to try again.</p>}
        <div className="clock"><div><time ref={hour} /><p ref={late} /></div><Watch hands={watch} onTurn={by => { setTitle(false); player.current?.wind(by); }} onLoose={speed => player.current?.loose(speed)} onStep={by => { setTitle(false); const p = player.current!; p.seek(p.minute + by); }} /></div>
      </div>
      <section className={`band${tale.hero?.chosen ? ' following' : ''}`} aria-label="The day">
        <p className={`line${view ? ' aside' : ''}`} ref={line} aria-hidden="true" data-quiet={title || !showing} /><p className="sr" role="status">{summary(tale)}</p>
        <DayLine tale={tale} before={before} onHold={(l, m, done) => { shaping.current = !done; if (!done) { const p = player.current!; p.seek(Math.min(END, flightOf(tale, l).off + m)); setTitle(false); } onHold(l, m); }} needle={needle} from={curtain(tale)} onSeek={m => { setTitle(false); player.current?.seek(m); }} onHours={(i, a, b, done) => { shaping.current = !done; const p = player.current!; if (!done) { p.seek(Math.max(a, b - 8)); setTitle(false); } onHours(i, a, b); }} />
        <nav aria-label="Film"><button type="button" className="play" onClick={press}>{playing ? 'Pause' : view ? 'Play' : (player.current?.minute ?? 0) >= END ? 'Play again' : 'Play'}</button>{menu({ quality, automatic: !pick, set })}</nav>
      </section>
    </main>
  </>;
}
