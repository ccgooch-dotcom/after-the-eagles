// A player simulator for the balance pass: plays journeys by the real rules, either at random
// (a careless player) or by searching every choice (a careful one). Used by balance.test.ts only.
import { LETTER_IDS, type LetterId } from './crossings';
import { BEARINGS } from './encounters';
import { END, crossingOn, legsFrom, type StopId } from './road';
import {
  askAboutRoad,
  buyBread,
  canAsk,
  canCallOn,
  canDeliver,
  carriedLetters,
  carryMemory,
  crossBy,
  deliver,
  deliveryChoices,
  isDeadly,
  isVisible,
  letterEnd,
  letterHere,
  maxPurchase,
  newJourney,
  pendingMemory,
  settleFavour,
  takeChoice,
  travel,
  wayOptions,
  whyNot,
  type Journey,
  type World,
} from './rules';

/** One thing he can do at a stop, already applied. */
export interface Move {
  label: string;
  next: Journey;
}

/** Everything he can do with one action at the current stop (not counting setting out). */
export function stopMoves(j: Journey, world: World): Move[] {
  const moves: Move[] = [];
  if (j.actionsLeft <= 0) return moves;
  for (const id of j.offers) {
    if (!canCallOn(j, id)) continue;
    const e = world.encounters.find((x) => x.id === id)!;
    e.choices.forEach((c, i) => {
      if (!isVisible(j, c) || whyNot(j, c)) return;
      const r = takeChoice(j, e, i);
      // With a fifth favour, keep the new one and let the least useful go (never the warrant).
      const next = r.pendingFavour ? settleFavour(r.journey, r.pendingFavour, r.journey.favours.find((f) => f !== 'warrant')!) : r.journey;
      moves.push({ label: `${id}: ${c.label}`, next });
    });
  }
  const most = maxPurchase(j, world);
  for (let n = 1; n <= most; n++) moves.push({ label: `buy ${n}`, next: buyBread(j, world, n) });
  if (canAsk(j, world)) moves.push({ label: 'ask', next: askAboutRoad(j, world).journey });
  const l = letterHere(j, world);
  if (l && canDeliver(j, world, l)) {
    for (const c of deliveryChoices(j, world, l)) {
      if (!isVisible(j, c) || whyNot(j, c)) continue;
      moves.push({ label: `deliver ${l}: ${c.label}`, next: deliver(j, world, l, c.label) });
    }
  }
  return moves;
}

/** Every way he can leave the current stop (each road, each way through a crossing, each letter). Deadly ways are left out. */
export function leaveMoves(j: Journey, world: World, allowDeadly = false): Move[] {
  const moves: Move[] = [];
  const crossing = crossingOn(j.stop);
  for (const leg of legsFrom(j.stop)) {
    if (!crossing) {
      moves.push({ label: `to ${leg.to}`, next: travel(j, leg.to, world) });
      continue;
    }
    for (const opt of wayOptions(j, world.crossings[crossing])) {
      const way = opt.use;
      if (!way) continue;
      if (isDeadly(j, way) && !allowDeadly) continue;
      if (way.price.letter) {
        for (const letter of carriedLetters(j)) moves.push({ label: `${way.label} (${letter}) to ${leg.to}`, next: crossBy(j, world, leg.to, way.label, letter) });
      } else moves.push({ label: `${way.label} to ${leg.to}`, next: crossBy(j, world, leg.to, way.label) });
    }
  }
  return moves;
}

/** Meet the memory waiting here, if any, carrying it as chosen. */
export function meetMemory(j: Journey, world: World, pick: (n: number) => number): Journey {
  const m = pendingMemory(j, world);
  return m ? carryMemory(j, world, m.id, BEARINGS[pick(BEARINGS.length)]) : j;
}

/** A careless player: every choice at random, among what he can do. */
export function playAtRandom(seed: number, world: World, rnd: () => number, allowDeadly = false): Journey {
  const pick = (n: number) => Math.floor(rnd() * n);
  let j = travel(newJourney(seed), 'reims', world);
  for (let guard = 0; guard < 50 && j.stop !== END; guard++) {
    j = meetMemory(j, world, pick);
    // Use each action, or sometimes stop early and set out.
    while (j.actionsLeft > 0) {
      const moves = stopMoves(j, world);
      if (!moves.length || rnd() < 0.1) break;
      j = moves[pick(moves.length)].next;
    }
    const out = leaveMoves(j, world, allowDeadly);
    j = out[pick(out.length)].next;
    if (j.dead) return j;
  }
  return j;
}

/** Did every letter end as delivered (by his choice at the door)? */
export function allDelivered(j: Journey, world: World): boolean {
  // The will is settled at Autun itself: count it as handed over if he still carries it.
  return LETTER_IDS.every((l: LetterId) => (l === 'will' ? j.letters.will === 'carried' : letterEnd(j, world, l) === 'delivered'));
}

export type { StopId };

/** A small, repeatable random number source for the simulated players. */
export function randomSource(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A careful player: delivers every letter, buys bread before a leg would leave him hungry,
 * calls on people who give something, and never gives up a letter at a crossing.
 * Other choices are made at random, so many different careful journeys are tried.
 */
export function playCarefully(seed: number, world: World, rnd: () => number): Journey {
  const pick = (n: number) => Math.floor(rnd() * n);
  let j = travel(newJourney(seed), 'reims', world);
  for (let guard = 0; guard < 50 && j.stop !== END; guard++) {
    j = meetMemory(j, world, pick);
    while (j.actionsLeft > 0) {
      const moves = stopMoves(j, world);
      const need = Math.max(...legsFrom(j.stop).map((l) => l.provisions)) + 1;
      const here = letterHere(j, world);
      const deliverIt = moves.filter((m) => here && m.label.startsWith('deliver') && letterEnd(m.next, world, here) === 'delivered');
      const buys = moves.filter((m) => m.label.startsWith('buy'));
      const buy = buys.find((m) => m.next.provisions >= need) ?? buys[buys.length - 1];
      const giving = moves.filter(
        (m) => !m.label.startsWith('deliver') && m.label.includes(': ') && (m.next.favours.length > j.favours.length || m.next.coin > j.coin || m.next.provisions > j.provisions),
      );
      const m = deliverIt[pick(deliverIt.length)] ?? (j.provisions < need ? buy : undefined) ?? giving[pick(giving.length)] ?? moves.find((x) => x.label === 'ask');
      if (!m) break;
      j = m.next;
    }
    const out = leaveMoves(j, world).filter((m) => !/\((summons|mother|will)\)/.test(m.label));
    const fastest = Math.min(...out.map((m) => m.next.day));
    const best = out.filter((m) => m.next.day === fastest);
    j = best[pick(best.length)].next;
  }
  return j;
}
