import type { Pose } from './camera.ts';
import type { Tale } from './story.ts';

/** Everything a picture needs to know about one moment of the film. */
export interface Moment { minute: number; pose: Pose; /** How dark each closed airport is, 0 to 1. */ dark: number[]; /** How much the followed aircraft stands out. */ hero: number; /** 1 shows the whole day in a single exposure. */ whole: number; /** How far the columns of lost time have risen. */ rise: number; /** One or two aircraft to light up, by line. */ lit: [number, number] }
export interface Screen { /** The camera cannot move, because the land is a finished picture. */ fixed?: boolean; tell(t: Tale): void; size(w: number, h: number): void; draw(m: Moment): void; /** Height of the drawn ground, for labels. */ lift(lon: number, lat: number): number; dispose(): void }
/** Aircraft that wait gather round their airport like seeds in a sunflower. */
export const seed = (i: number): [number, number] => { const r = 0.1 * Math.sqrt(i + 0.6), t = i * 2.39996; return [r * Math.cos(t), r * Math.sin(t)]; };
/** Flights bow a little to one side, so that there and back do not lie on top of each other. */
export const bow = (plane: number, flight: number) => (((plane * 37 + flight * 11) % 17) / 17 - 0.5) * 0.09;
/** Columns are true to scale: twice the time lost, twice the height. */
export const tall = (minutes: number, most: number) => 5.2 * minutes / Math.max(most, 1);
export const climb = (dist: number) => 0.1 + Math.min(0.62, dist * 0.055);
