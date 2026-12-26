import { LEVEL, place, poseAt, projector, upright, type Orbit, type Pose, type Vec } from './camera.ts';
import { approach, clamp, ease } from './motion.ts';
import { ready, step, type Quality } from './quality.ts';
import type { Screen } from './screen.ts';
import { curtain, END, legAt, opening, pace, reopening, type Tale } from './story.ts';

/** What the film shows besides time passing: the time lost at each airport, or one or two aircraft in the light of the whole day. */
export interface Show { kind: 'hurt' | 'lines'; lit: [number, number] }
export interface Sight { minute: number; near: number; project: (lon: number, lat: number, up?: number) => Vec; w: number; h: number; phone: boolean; rise: number }

/** Runs the film: time, camera and light. It knows nothing about the page, which it calls once for every frame it draws. */
export class Player {
  minute = 60; playing = false; tale: Tale | null = null; screen: Screen | null = null;
  private near = 0; private hero = 0; private whole = 0; private rise = 0; private aside = 0; private shown: Show | null = null; private kept: number | null = null; private lit: [number, number] = [-1, -1]; private swing = 0; private after = false; private dark: number[] = []; private focus = { x: 0, z: 0, spread: 0 }; private orbit: Orbit = { ...LEVEL }; private goal: Orbit = { ...LEVEL };
  private w = 1; private h = 1; private last = 0; private frame = 0; private drawn = ''; private meter = ready('full'); private odd = false;
  private paint: (s: Sight) => void; private changed: (playing: boolean) => void; private slower: (q: Quality) => void; private calm: boolean;
  constructor(paint: (s: Sight) => void, changed: (playing: boolean) => void, slower: (q: Quality) => void, calm: boolean) { this.paint = paint; this.changed = changed; this.slower = slower; this.calm = calm; this.frame = requestAnimationFrame(this.tick); }

  show(screen: Screen, quality: Quality, chosen: boolean) { this.screen = screen; if (this.meter.quality !== quality || chosen) this.meter = ready(quality); if (chosen) this.meter.done = true; screen.size(this.w, this.h); if (this.tale) screen.tell(this.tale); this.drawn = ''; }
  /** A new story. The film goes back to just before the first thing goes wrong, unless someone is still shaping it. */
  tell(tale: Tale, restart: boolean) {
    this.swing = 0; this.after = false;
    this.tale = tale; const spots = tale.change.closures.map(c => tale.airports[c.airport]!).map(a => place(a.lon, a.lat));
    if (spots.length) { const x = spots.reduce((s, p) => s + p[0], 0) / spots.length, z = spots.reduce((s, p) => s + p[1], 0) / spots.length; this.focus = { x, z, spread: Math.max(...spots.map(p => Math.hypot(p[0] - x, p[1] - z))) }; }
    this.dark = tale.change.closures.map((_, i) => this.dark[i] ?? 0); this.screen?.tell(tale); this.drawn = '';
    if (restart) { this.whole = 0; this.goal = { ...LEVEL }; const last = reopening(tale); const start = this.calm ? tale.hero?.chosen ? curtain(tale) + 60 : last > 0 ? last - 8 : 480 : curtain(tale); if (this.shown) this.kept = start; else { this.minute = start; this.play(!this.calm); } }
  }
  /** Opens a view on the finished day, or goes back to the minute where the film was left. */
  view(next: Show | null) {
    if (next && !this.shown) { this.kept = this.minute; this.play(false); this.minute = END; } else if (!next && this.shown && this.kept !== null) { this.minute = this.kept; this.kept = null; }
    this.shown = next; this.drawn = '';
  }
  size(w: number, h: number) { if (w < 1 || h < 1) return; this.w = w; this.h = h; this.screen?.size(w, h); this.drawn = ''; }
  play(on: boolean) { if (on && this.minute >= END) { this.minute = this.tale ? curtain(this.tale) : 0; this.whole = 0; } if (on !== this.playing) { this.playing = on; this.changed(on); } }
  seek(minute: number) { this.swing = 0; this.after = false; this.play(false); this.minute = clamp(minute, 0, END); }
  /** Winds the day by hand. When the hand is let go it may run on for a moment, and a film that was playing goes on. */
  wind(by: number) { this.swing = 0; if (this.playing) { this.play(false); this.after = true; } this.minute = clamp(this.minute + by, 0, END); }
  loose(speed: number) { this.swing = this.calm || Math.abs(speed) < 12 ? 0 : clamp(speed, -900, 900); if (!this.swing) this.settle(); }
  private settle() { this.swing = 0; if (this.after) { this.after = false; if (this.minute < END) this.play(true); } }
  turn(dx: number, dy: number) { this.goal.turn = clamp(this.goal.turn - dx * 0.0042, -1.15, 1.15); this.goal.tilt = clamp(this.goal.tilt + dy * 0.003, -0.22, 0.75); }
  zoom(by: number) { this.goal.zoom = clamp(this.goal.zoom * by, 0.42, 1.12); }
  level() { this.goal = { ...LEVEL }; }
  sight(): Sight {
    const phone = upright(this.w, this.h), pose = this.pose(phone), p = projector(pose, this.w, this.h), lift = this.screen?.lift;
    return { minute: this.minute, near: this.near, w: this.w, h: this.h, phone, rise: this.rise, project: (lon, lat, up = 0) => { const [x, z] = place(lon, lat); return p(x, (lift?.(lon, lat) ?? 0) + up, z); } };
  }
  dispose() { cancelAnimationFrame(this.frame); this.screen?.dispose(); this.screen = null; }

  private pose(phone: boolean): Pose { return this.screen?.fixed ? poseAt(540, 0, this.focus, phone) : poseAt(this.minute, this.calm ? 0 : ease(this.near), this.focus, phone, this.orbit, ease(this.aside)); }
  private tick = (ms: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const gap = this.last ? ms - this.last : 16, dt = Math.min(0.05, gap / 1000); this.last = ms;
    const t = this.tale; if (!t || !this.screen) return;
    if (this.playing && gap < 400 && !document.hidden) { const m = step(this.meter, gap); if (m.quality !== this.meter.quality) { this.meter = m; this.slower(m.quality); return; } this.meter = m; }
    if (this.swing) { this.minute = clamp(this.minute + this.swing * dt, 0, END); this.swing *= Math.exp(-2.1 * dt); if (Math.abs(this.swing) < 7 || this.minute <= 0 || this.minute >= END) this.settle(); }
    if (this.playing) { this.minute = Math.min(END, this.minute + pace(t, this.minute) * dt); if (this.minute >= END) this.play(false); }
    const rate = this.calm ? 1e3 : 1, m = this.minute, s_ = this.shown, shut = !s_ && !t.hero?.chosen && t.change.closures.length > 0 && m > opening(t) - 20 && m < reopening(t) + 15;
    this.near = approach(this.near, shut ? 1 : 0, 1.1 * rate, dt); if (s_ ? s_.lit[0] >= 0 : legAt(t, m) >= 0) this.lit = s_ ? s_.lit : [t.hero!.line, -1];
    this.hero = approach(this.hero, (s_ ? s_.lit[0] >= 0 : legAt(t, m) >= 0) ? 1 : 0, 3 * rate, dt); this.whole = approach(this.whole, s_ ? s_.kind === 'hurt' ? 0.5 : 1 : m > END - 50 ? 1 : 0, 1.8 * rate, dt);
    this.rise = approach(this.rise, s_?.kind === 'hurt' ? 1 : 0, 2.2 * rate, dt); this.aside = approach(this.aside, s_ ? 1 : 0, 1.8 * rate, dt);
    this.dark = t.change.closures.map((c, i) => approach(this.dark[i] ?? 0, m >= c.start && m < c.end ? 1 : 0, 3.2 * rate, dt));
    for (const k of ['turn', 'tilt', 'zoom'] as const) this.orbit[k] = approach(this.orbit[k], this.goal[k], 7 * rate, dt);
    // Nothing is drawn while nothing moves, so a paused film costs nothing.
    const now = [m, this.near, this.hero, this.whole, this.rise, this.aside, ...this.lit, this.orbit.turn, this.orbit.tilt, this.orbit.zoom, ...this.dark].map(x => x.toFixed(4)).join();
    if (now === this.drawn) return; if (this.screen.fixed && (this.odd = !this.odd)) return; this.drawn = now;
    const s = this.sight(); this.screen.draw({ minute: m, pose: this.pose(s.phone), dark: this.dark, hero: this.hero, whole: this.whole, rise: this.rise, lit: this.lit }); this.paint(s);
  };
}
