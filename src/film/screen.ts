import type { Pose } from './camera.ts';
import type { Tale } from './story.ts';

export interface Moment { minute: number; pose: Pose; dark: number[]; hero: number; whole: number; rise: number; lit: [number, number] }
export interface Screen { fixed?: boolean; tell(t: Tale): void; size(w: number, h: number): void; draw(m: Moment): void; lift(lon: number, lat: number): number; dispose(): void }
export const seed = (i: number): [number, number] => { const r = 0.1 * Math.sqrt(i + 0.6), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t)]; };
export const bow = (plane: number, flight: number) => (((plane * 37 + flight * 11) % 17) / 17 - 0.5) * 0.09;
export const tall = (minutes: number, most: number) => 5.2 * minutes / Math.max(most, 1);
export const climb = (dist: number) => 0.1 + Math.min(0.62, dist * 0.055);
