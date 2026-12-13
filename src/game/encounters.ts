// What an encounter is, once read from its story file. Outcomes are fixed: the same
// choice in the same state always gives the same result.
import type { FavourId } from './favours';
import type { StopId } from './road';

export interface Amounts {
  bread: number;
  coin: number;
  days: number;
}

/** How he carries a memory (Milestone 4). */
export type Bearing = 'pride' | 'shame' | 'grief';
export const BEARINGS: Bearing[] = ['pride', 'shame', 'grief'];

export interface Choice {
  label: string;
  cost: Amounts;
  /** A favour given up by this choice (spent). */
  costFavour?: FavourId;
  gain: { bread: number; coin: number; favour?: FavourId };
  /** Favours he must hold for this choice to appear (not spent). */
  requires: FavourId[];
  /** Appears only when this is his bearing. Bearing comes with the memories (Milestone 4); until then, never. */
  requiresBearing?: Bearing;
  /** Appears only once he knows this (see story.ts). */
  requiresKnowledge?: string;
  /** Something he comes to know by taking this choice. */
  setsKnowledge?: string;
  journal: string;
  outcome: string[];
}

export interface Encounter {
  id: string;
  /** Who he calls on, as offered at the stop. */
  name: string;
  /** The one-line hint shown with the name. */
  hint: string;
  where: StopId[];
  scene: string[];
  choices: Choice[];
}

export const NO_AMOUNTS: Amounts = { bread: 0, coin: 0, days: 0 };
