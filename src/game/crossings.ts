// What a crossing is, once read from its story file (content/crossings/).
import type { FavourId } from './favours';
import type { CrossingId } from './road';

/** The three letters he carries for others. His own letter is kept for the end of the road. */
export type LetterId = 'summons' | 'mother' | 'will';
export const LETTER_IDS: LetterId[] = ['summons', 'mother', 'will'];

/** One thing a way needs, played as one beat of the resolution: a favour shown, or coin handed over. */
export type Need = { favour: FavourId } | { coin: number };

export interface WayPrice {
  days: number;
  bread: number;
  coin: number;
  /** Days taken off the road ahead (the escort at the Burgundian march). */
  saved: number;
  /** He must give up one letter of his choice. */
  letter: boolean;
}

export interface Way {
  /** The way's own name, as written after "## Way:". Unique within its crossing. */
  label: string;
  /** Ways that are one way in the brief's table, with different things that will do (the vouched traveller). */
  group: string;
  needs: Need[];
  price: WayPrice;
  journal: string;
  /** Deadly unless he also holds this favour. */
  deadlyUnless?: FavourId;
  /** One paragraph per thing needed, played one at a time (or none: then all settle together). */
  beats: string[];
  /** What happens, once everything needed has been shown. */
  result: string[];
}

export interface Crossing {
  id: CrossingId;
  name: string;
  /** The scene, a page at a time; the ways through are listed under the last page. */
  pages: string[][];
  ways: Way[];
  /** Told after the letter way's own passage, for the letter he gave. */
  ifGiven?: Partial<Record<LetterId, string[]>>;
  /** Asked before the deadly way is taken, so it is never taken by accident. */
  confirm?: string[];
  /** The deadly way's ending when he does not survive it. */
  notSpared?: string[];
  /** The deadly way's ending when he survives it. */
  spared?: string[];
  epitaph?: string[];
  /** Told after the crossing when a guide who goes no farther turns back (Cotta, at the Marne). */
  parting?: string[];
}
