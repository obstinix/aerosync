/** Three ways to draw the same film. `still` needs no WebGL: it draws the flights over pictures made with the full version. */
export type Quality = 'full' | 'light' | 'still';
export const QUALITIES: Quality[] = ['full', 'light', 'still'];
const WINDOW = 50, SETTLE = 25, SLOW = 23;
export interface Meter { quality: Quality; skip: number; times: number[]; /** The heavier picture this one replaced, and how slow that was. */ before?: { quality: Quality; middle: number }; done?: boolean }
export const ready = (quality: Quality, before?: Meter['before']): Meter => ({ quality, skip: SETTLE, times: [], before });
/**
 * Watches the time between frames. When half of them come later than 23 ms, below about 43 a second, the picture gets one step lighter.
 * Some devices hold every page at 30 frames a second to save power. Then a lighter picture changes nothing, so the better one comes back.
 */
export function step(m: Meter, ms: number): Meter {
  if (m.done) return m; if (m.skip > 0) return { ...m, skip: m.skip - 1 };
  const times = [...m.times, ms]; if (times.length < WINDOW) return { ...m, times };
  const middle = times.sort((a, b) => a - b)[WINDOW / 2]!;
  if (m.before && middle < 36 && middle > m.before.middle * 0.88) return { ...ready(m.before.quality), done: true };
  return middle > SLOW && m.quality !== 'still' ? ready(QUALITIES[QUALITIES.indexOf(m.quality) + 1]!, { quality: m.quality, middle }) : { ...m, times: [] };
}

const KEY = 'aerosync.picture';
export function chosen(): Quality | null { try { const q = localStorage.getItem(KEY); return QUALITIES.includes(q as Quality) ? q as Quality : null; } catch { return null; } }
export function choose(q: Quality | null) { try { if (q) localStorage.setItem(KEY, q); else localStorage.removeItem(KEY); } catch { /* Private windows may refuse. The choice then lasts for this visit. */ } }
/** A first guess before anything is measured. */
export function guess(): Quality {
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'still';
  const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'still';
  return matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 ? 'light' : 'full';
}
