import { clamp, mix } from './motion.ts';

/** The relief lies flat in x and z, one unit to a degree of latitude, with 80° E 21° N in the middle. Height is y. */
export const KX = 0.927, LON0 = 80, LAT0 = 21, PEAK = 1.75;
export const place = (lon: number, lat: number): [number, number] => [(lon - LON0) * KX, LAT0 - lat];

export type Vec = [number, number, number];
export interface Pose { eye: Vec; aim: Vec; fov: number }
export interface Orbit { turn: number; tilt: number; zoom: number }
export const LEVEL: Orbit = { turn: 0, tilt: 0, zoom: 1 };

/** Wide by day, leaning in on what is closed. It turns slowly with the sun, and a visitor can turn it further. */
export function poseAt(minute: number, near: number, focus: { x: number; z: number; spread: number }, phone: boolean, orbit: Orbit = LEVEL, aside = 0): Pose {
  const wide = phone ? { x: 1.4, z: -1, d: 40, e: 0.66 } : { x: 0.6, z: 0.5, d: 31, e: 0.5 }, tight = phone ? { d: 21, e: 0.5 } : { d: 17.5, e: 0.36 };
  const x = mix(wide.x, focus.x + 0.7, near), z = mix(wide.z, focus.z + 0.9, near), d = mix(wide.d, Math.min(wide.d, tight.d + focus.spread * 1.5), near) * orbit.zoom;
  const e = clamp(mix(wide.e, tight.e, near) + orbit.tilt, 0.16, 1.35), a = mix(-0.62, 0.42, clamp(minute / 1080)) * mix(1, 0.75, near) + orbit.turn;
  // Makes room for words: the land moves to the right on a wide picture, and up on a phone.
  const back = d * (1 + (phone ? 0.12 : 0.06) * aside), sx = phone ? 0 : -5.2 * aside, sz = phone ? 9 * aside : 0.6 * aside;
  const aim: Vec = [x + sx * Math.cos(a) + sz * Math.sin(a), mix(0.2, 0.5, near), z - sx * Math.sin(a) + sz * Math.cos(a)];
  return { eye: [aim[0] + Math.sin(a) * Math.cos(e) * back, aim[1] + Math.sin(e) * back, aim[2] + Math.cos(a) * Math.cos(e) * back], aim, fov: phone ? 46 : 33 };
}

/** Pictures taller than wide get a camera of their own. */
export const upright = (w: number, h: number) => w < h;

/** Where a point of the relief falls on a picture of w by h. The third value is its distance; negative is behind the camera. */
export function projector({ eye, aim, fov }: Pose, w: number, h: number) {
  const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: Vec): Vec => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = unit(sub(aim, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), k = h / 2 / Math.tan(fov * Math.PI / 360);
  return (x: number, y: number, z: number): Vec => { const p = sub([x, y, z], eye), d = dot(p, f); return [w / 2 + dot(p, r) * k / d, h / 2 - dot(p, u) * k / d, d]; };
}

const DEC = -0.4065, RAD = Math.PI / 180;
/** Sine of the sun's height over the middle of India on a day in mid December. */
export function sunHeight(minute: number, lon = 79, lat = 21): number { const h = ((minute + 240) / 60 - 5.5 + 0.075 - 12) * 15 + lon; return Math.sin(lat * RAD) * Math.sin(DEC) + Math.cos(lat * RAD) * Math.cos(DEC) * Math.cos(h * RAD); }
