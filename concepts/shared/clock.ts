/** Animation time in seconds. With ?rec in the address, time only moves when the recorder calls __step, so recordings never drop a frame. */
const params = new URLSearchParams(location.search);
export const recording = params.has('rec');
export const still = params.has('still') || (!recording && matchMedia('(prefers-reduced-motion: reduce)').matches);
let t = 0, last = 0;
const loops: ((now: number, dt: number) => void)[] = [];
const run = (dt: number) => { t += dt; for (const f of loops) f(t, dt); };
declare global { interface Window { __step?: (ms: number) => void; __ready?: boolean } }
export function onFrame(f: (now: number, dt: number) => void) { loops.push(f); }
export function start() {
  if (recording) { window.__step = ms => run(ms / 1000); run(0); }
  else { const tick = (ms: number) => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms; run(dt); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  window.__ready = true;
}
export const now = () => t;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
