// The rules of travel. Plain functions with no screen code, so they can be tested directly.
import { END, START, findLeg, type StopId } from './road';

export const MAX_PROVISIONS = 8;
export const HUNGER_EXTRA_DAYS = 2;
export const ACTIONS_PER_STOP = 2;
export const ACTIONS_WHEN_HUNGRY = 1;

export interface Journey {
  stop: StopId;
  day: number;
  provisions: number;
  coin: number;
  /** True if he arrived at the current stop hungry. */
  hungry: boolean;
  /** Actions he may take at this stop (used from Milestone 2). */
  actionsLeft: number;
  /** Every stop he has reached, in order, starting with Soissons. */
  route: StopId[];
  finished: boolean;
}

export function newJourney(): Journey {
  return {
    stop: START,
    day: 1,
    provisions: 4,
    coin: 3,
    hungry: false,
    actionsLeft: 0, // Soissons is the prologue and has no actions
    route: [START],
    finished: false,
  };
}

/** Would this leg leave him hungry? True exactly when it costs more bread than he has. */
export function wouldBeHungry(j: Journey, to: StopId): boolean {
  const leg = findLeg(j.stop, to);
  if (!leg) throw new Error(`No road from ${j.stop} to ${to}`);
  return leg.provisions > j.provisions;
}

/** Days the journey has taken so far (he starts on day 1). */
export function daysOnRoad(j: Journey): number {
  return j.day - 1;
}

/**
 * Walk one leg. He may always set out, even without enough bread:
 * then he eats what he has, arrives hungry, loses 2 extra days, and has one action instead of two.
 */
export function travel(j: Journey, to: StopId): Journey {
  if (j.finished) throw new Error('The journey is over');
  const leg = findLeg(j.stop, to);
  if (!leg) throw new Error(`No road from ${j.stop} to ${to}`);
  const hungry = leg.provisions > j.provisions;
  return {
    ...j,
    stop: to,
    day: j.day + leg.days + (hungry ? HUNGER_EXTRA_DAYS : 0),
    provisions: Math.max(0, j.provisions - leg.provisions),
    hungry,
    actionsLeft: hungry ? ACTIONS_WHEN_HUNGRY : ACTIONS_PER_STOP,
    route: [...j.route, to],
    finished: to === END,
  };
}
