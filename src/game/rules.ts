// The rules of the journey. Plain functions with no screen code, so they can be tested directly.
import { LETTER_IDS, type Crossing, type LetterId, type Way } from './crossings';
import { BEARINGS, type Bearing, type Choice, type Encounter } from './encounters';
import type { LetterEnd, LetterStory, Memory } from './story';
import { MAX_FAVOURS, favourInSentence, type FavourId } from './favours';
import { END, START, STOPS, crossingOn, findLeg, legsFrom, nextCrossing, type CrossingId, type StopId } from './road';

export const MAX_PROVISIONS = 8;
export const HUNGER_EXTRA_DAYS = 2;
export const ACTIONS_PER_STOP = 2;
export const ACTIONS_WHEN_HUNGRY = 1;
export const OFFERS_PER_STOP = 2;

/** One line of the journal, kept as plain facts; the words come from the story files when shown. */
export type JournalEntry =
  | { day: number; kind: 'arrive'; stop: StopId; hungry: boolean; bearing?: Bearing }
  | { day: number; kind: 'buy'; stop: StopId; bread: number; coin: number }
  | { day: number; kind: 'choice'; encounter: string; choice: number }
  | { day: number; kind: 'drop'; favour: FavourId }
  | { day: number; kind: 'ask'; crossing: CrossingId; group?: string }
  | { day: number; kind: 'cross'; crossing: CrossingId; way: string; letter?: LetterId }
  | { day: number; kind: 'memory'; memory: string; bearing: Bearing }
  | { day: number; kind: 'deliver'; letter: LetterId; choice: string }
  | { day: number; kind: 'unsent'; choice: string }
  /** The journey begins at Soissons. */
  | { day: number; kind: 'start' }
  /** A guide who goes no farther turns back after a crossing. */
  | { day: number; kind: 'parting'; crossing: CrossingId }
  /** At Autun, the fourth letter under the lining. */
  | { day: number; kind: 'found' };

/** Where a letter is: still in the satchel, given up at a crossing, or settled with its addressee (see outcomes). */
export type LetterState = 'carried' | CrossingId | 'settled';

export interface Journey {
  stop: StopId;
  day: number;
  provisions: number;
  coin: number;
  /** True if he arrived at the current stop hungry. */
  hungry: boolean;
  /** Actions he may still take at this stop. */
  actionsLeft: number;
  /** Every stop he has reached, in order, starting with Soissons. */
  route: StopId[];
  finished: boolean;
  /** Favours he holds, never more than four. */
  favours: FavourId[];
  /** Chooses which people are met on this journey. Fixed when the journey begins. */
  seed: number;
  /** Every encounter offered so far on this journey (none is offered twice). */
  drawn: string[];
  /** The people offered at the current stop. */
  offers: string[];
  /** The people already called on at the current stop. */
  called: string[];
  /** Whether he has used the market at the current stop. */
  marketUsed: boolean;
  journal: JournalEntry[];
  /** The three letters he carries for others. */
  letters: Record<LetterId, LetterState>;
  /** The ways through each crossing he has heard of by asking (by their group name). */
  known: Record<CrossingId, string[]>;
  /** Whether he has asked about the road at the current stop. */
  askedHere: boolean;
  /** He was hanged at a crossing. The journey can only go back to the last milestone. */
  dead: boolean;
  /** Each letter's fate (which of its two), chosen secretly when the journey begins. */
  fates: Record<LetterId, 0 | 1>;
  /** The memories he has met, and how he chose to carry each, in order. */
  memories: { id: string; bearing: Bearing }[];
  /** Things he has come to know on the road. */
  knowledge: string[];
  /** For each letter he settled with its addressee, the choice he made (its label). */
  outcomes: Partial<Record<LetterId, string>>;
  /** What he did with his own letter, at Autun. */
  unsent?: string;
  /** Who his guide is, while he holds A Guide: Cotta, Maro or Silvanus. */
  guide?: string;
  /** The journey as it was when he arrived at the current stop: where he returns to after a death. */
  milestone?: Journey;
  /** The people offered on the journey before this one: others are offered first, so journeys differ. */
  lastOffered?: string[];
}

/** What the journey before this one was like, so the next can differ from it. */
export interface PreviousJourney {
  fates: Record<LetterId, 0 | 1>;
  /** Everyone offered on it. */
  offered: string[];
}

/** What to remember of a journey for the next one. */
export function rememberJourney(j: Journey): PreviousJourney {
  return { fates: { ...j.fates }, offered: [...j.drawn] };
}

/** The parts of the game the rules need that come from the story files. */
export interface World {
  encounters: Encounter[];
  /** Price of a loaf at each stop with a market. */
  breadPrice: Partial<Record<StopId, number>>;
  crossings: Record<CrossingId, Crossing>;
  /** The way through (its group) that asking about the road tells of, at each stop. */
  asks: Partial<Record<StopId, string>>;
  memories: Memory[];
  letterStories: Record<LetterId, LetterStory>;
  /** The choices for his own letter, at Autun. */
  ownLetterChoices: { label: string; requiresKnowledge?: string }[];
}

export function newJourney(seed: number = Math.floor(Math.random() * 2 ** 31), previous?: PreviousJourney): Journey {
  return {
    stop: START,
    day: 1,
    provisions: 4,
    coin: 3,
    hungry: false,
    actionsLeft: 0, // Soissons is the prologue and has no actions
    route: [START],
    finished: false,
    favours: ['warrant'],
    seed,
    drawn: [],
    offers: [],
    called: [],
    marketUsed: false,
    letters: { summons: 'carried', mother: 'carried', will: 'carried' },
    known: { marne: [], march: [] },
    askedHere: false,
    dead: false,
    fates: chooseFates(seed, previous?.fates),
    memories: [],
    knowledge: [],
    outcomes: {},
    journal: [{ day: 1, kind: 'start' }],
    ...(previous ? { lastOffered: [...previous.offered] } : {}),
  };
}

/**
 * Each letter's fate, from the journey's seed: the same letter can be a different problem next time.
 * Given the fates of the journey before, at least one letter is sure to differ from them.
 */
export function chooseFates(seed: number, before?: Record<LetterId, 0 | 1>): Record<LetterId, 0 | 1> {
  const rnd = random(seed ^ 0x5bd1e995);
  const fates = Object.fromEntries(LETTER_IDS.map((l) => [l, rnd() < 0.5 ? 0 : 1])) as Record<LetterId, 0 | 1>;
  if (before && LETTER_IDS.every((l) => fates[l] === before[l])) {
    const flip = LETTER_IDS[Math.floor(rnd() * LETTER_IDS.length)];
    fates[flip] = fates[flip] === 0 ? 1 : 0;
  }
  return fates;
}

/** Who guides him, by the person who offered A Guide. */
export const GUIDES: Record<string, string> = { cotta: 'Cotta', vitalis: 'Maro', silvanus: 'Silvanus' };

/** Cotta knows the Marne and nothing beyond it: his guiding ends there, whichever way he crosses. */
const GUIDE_ONLY_AT: Record<string, CrossingId> = { Cotta: 'marne' };

/** Things he comes to know just by arriving somewhere. */
const KNOWN_ON_ARRIVAL: Partial<Record<StopId, string>> = { villa: 'saw who lives on the estate' };

/** His dominant bearing: the one chosen most often, ties going to the most recent. None before his first memory. */
export function dominantBearing(j: Journey): Bearing | undefined {
  let best: Bearing | undefined;
  let bestCount = 0;
  j.memories.forEach((m) => {
    const count = j.memories.filter((x) => x.bearing === m.bearing).length;
    if (count >= bestCount) {
      best = m.bearing;
      bestCount = count;
    }
  });
  return best;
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

/** Stops where he can act: everything but Soissons (the prologue) and Autun (the end). */
export function hasActions(stop: StopId): boolean {
  return stop !== START && stop !== END;
}

/**
 * Walk one leg. He may always set out, even without enough bread:
 * then he eats what he has, arrives hungry, loses 2 extra days, and has one action instead of two.
 * With a world given, the people at the new stop are drawn too.
 */
export function travel(j: Journey, to: StopId, world?: World): Journey {
  if (j.finished || j.dead) throw new Error('The journey is over');
  const leg = findLeg(j.stop, to);
  if (!leg) throw new Error(`No road from ${j.stop} to ${to}`);
  const hungry = leg.provisions > j.provisions;
  const day = j.day + leg.days + (hungry ? HUNGER_EXTRA_DAYS : 0);
  const bearing = dominantBearing(j);
  const learned = KNOWN_ON_ARRIVAL[to];
  const arrived: Journey = {
    ...j,
    stop: to,
    day,
    provisions: Math.max(0, j.provisions - leg.provisions),
    hungry,
    actionsLeft: hasActions(to) ? (hungry ? ACTIONS_WHEN_HUNGRY : ACTIONS_PER_STOP) : 0,
    route: [...j.route, to],
    finished: to === END,
    offers: [],
    called: [],
    marketUsed: false,
    askedHere: false,
    journal: [...j.journal, bearing ? { day, kind: 'arrive', stop: to, hungry, bearing } : { day, kind: 'arrive', stop: to, hungry }],
    knowledge: learned && !j.knowledge.includes(learned) ? [...j.knowledge, learned] : j.knowledge,
    milestone: undefined,
  };
  const drawn = world && hasActions(to) ? drawOffers(arrived, world.encounters) : [];
  const final: Journey = drawn.length ? { ...arrived, offers: drawn, drawn: [...arrived.drawn, ...drawn] } : arrived;
  // Remember this moment: after a death he comes back to exactly here.
  return { ...final, milestone: { ...final } };
}

/** After a death: back to the moment he arrived at the last stop. Nothing earlier is lost. */
export function returnToMilestone(j: Journey): Journey {
  if (!j.milestone) throw new Error('There is no milestone to return to');
  return { ...j.milestone, milestone: { ...j.milestone } };
}

// ---------- Drawing the people at a stop ----------

/** A small, repeatable random number source, so a journey's draws never change on reload. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every way the road can go on from a stop, listing the stops with actions. */
export function futurePaths(stop: StopId): StopId[][] {
  const next = legsFrom(stop);
  if (next.length === 0) return [[]];
  return next.flatMap((l) => futurePaths(l.to).map((p) => (hasActions(l.to) ? [l.to, ...p] : p)));
}

/**
 * How many people are offered at a stop. Reims offers all three of its people, because the brief
 * needs Reims to offer the Bishop's Seal, a Guide and a way to earn coin before the first crossing.
 */
export function offersAt(stop: StopId): number {
  return stop === 'reims' ? 3 : OFFERS_PER_STOP;
}

/** Every way of choosing k of the items, keeping their order. */
function choose<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (items.length < k) return [];
  const [first, ...rest] = items;
  return [...choose(rest, k - 1).map((c) => [first, ...c]), ...choose(rest, k)];
}

/** Can every stop on this path still be offered its people, none of them used before? */
function canFill(path: StopId[], pool: Encounter[]): boolean {
  if (path.length === 0) return true;
  const [here, ...rest] = path;
  return choose(pool.filter((e) => e.where.includes(here)), offersAt(here)).some((picked) =>
    canFill(rest, pool.filter((e) => !picked.includes(e))),
  );
}

/**
 * Choose the people offered at the current stop: never anyone offered before on this journey,
 * people not offered on the journey before first, and always leaving enough people for every
 * stop still ahead, whichever road he takes.
 */
export function drawOffers(j: Journey, encounters: Encounter[]): string[] {
  const pool = encounters.filter((e) => !j.drawn.includes(e.id));
  const here = pool.filter((e) => e.where.includes(j.stop));
  const rnd = random(j.seed ^ (j.route.length * 2654435761));
  // People not offered on the journey before come first, so two journeys in a row differ.
  const fresh = (e: Encounter) => (j.lastOffered?.includes(e.id) ? 1 : 0);
  const order = here
    .map((e) => ({ e, r: rnd() }))
    .sort((x, y) => fresh(x.e) - fresh(y.e) || x.r - y.r)
    .map((x) => x.e);
  const k = offersAt(j.stop);
  const ahead = futurePaths(j.stop);
  for (const picked of choose(order, k)) {
    const left = pool.filter((e) => !picked.includes(e));
    if (ahead.every((path) => canFill(path, left))) return picked.map((e) => e.id);
  }
  // Not enough people written for every road ahead: offer what there is.
  return order.slice(0, k).map((e) => e.id);
}

// ---------- Choices in an encounter ----------

/** Can this choice be seen at all? (Some appear only with a certain favour.) */
export function isVisible(j: Journey, choice: Choice): boolean {
  if (choice.requiresBearing && choice.requiresBearing !== dominantBearing(j)) return false;
  if (choice.requiresKnowledge && !j.knowledge.includes(choice.requiresKnowledge)) return false;
  return choice.requires.every((f) => j.favours.includes(f));
}

/** Why a visible choice cannot be taken now, or null if it can. */
export function whyNot(j: Journey, choice: Choice): string | null {
  if (!isVisible(j, choice)) return 'Not open to you';
  if (choice.cost.bread > j.provisions) return `Needs ${choice.cost.bread} bread`;
  if (choice.cost.coin > j.coin) return `Needs ${choice.cost.coin} coin`;
  if (choice.costFavour && !j.favours.includes(choice.costFavour)) return `Needs ${favourInSentence(choice.costFavour)}`;
  return null;
}

export function canCallOn(j: Journey, encounterId: string): boolean {
  return j.actionsLeft > 0 && j.offers.includes(encounterId) && !j.called.includes(encounterId);
}

export interface ChoiceResult {
  journey: Journey;
  /** A favour won while already holding four: he must choose one to let go before it is kept. */
  pendingFavour?: FavourId;
}

/** Take a choice in an encounter. This uses one of the stop's actions. */
export function takeChoice(j: Journey, encounter: Encounter, index: number): ChoiceResult {
  const choice = encounter.choices[index];
  if (!choice) throw new Error(`No choice ${index} in ${encounter.id}`);
  if (!canCallOn(j, encounter.id)) throw new Error(`Cannot call on ${encounter.id} now`);
  const reason = whyNot(j, choice);
  if (reason) throw new Error(`Cannot take "${choice.label}": ${reason}`);

  let favours = choice.costFavour ? j.favours.filter((f) => f !== choice.costFavour) : j.favours;
  let pendingFavour: FavourId | undefined;
  const won = choice.gain.favour;
  const guide = won === 'guide' && !favours.includes('guide') && GUIDES[encounter.id] ? GUIDES[encounter.id] : j.guide;
  if (won && !favours.includes(won)) {
    if (favours.length < MAX_FAVOURS) favours = [...favours, won];
    else pendingFavour = won;
  }
  const day = j.day + choice.cost.days;
  const journey: Journey = {
    ...j,
    day,
    provisions: Math.min(MAX_PROVISIONS, Math.max(0, j.provisions - choice.cost.bread + choice.gain.bread)),
    coin: Math.max(0, j.coin - choice.cost.coin + choice.gain.coin),
    favours,
    ...(guide ? { guide } : {}),
    actionsLeft: j.actionsLeft - 1,
    called: [...j.called, encounter.id],
    knowledge: choice.setsKnowledge && !j.knowledge.includes(choice.setsKnowledge) ? [...j.knowledge, choice.setsKnowledge] : j.knowledge,
    journal: [...j.journal, { day, kind: 'choice', encounter: encounter.id, choice: index }],
  };
  return { journey, pendingFavour };
}

/** With five favours in hand, let one go (it may be the new one). The Old Warrant cannot be let go. */
export function settleFavour(j: Journey, pending: FavourId, letGo: FavourId): Journey {
  if (letGo === 'warrant') throw new Error('The Old Warrant is lost only where a rule says so');
  const all = [...j.favours, pending];
  if (!all.includes(letGo)) throw new Error(`He does not hold ${letGo}`);
  const favours = all.filter((f) => f !== letGo);
  if (favours.length > MAX_FAVOURS) throw new Error('Too many favours');
  return { ...j, favours, journal: [...j.journal, { day: j.day, kind: 'drop', favour: letGo }] };
}

// ---------- The market ----------

export function breadPrice(world: World, stop: StopId): number | undefined {
  return world.breadPrice[stop];
}

/** The most loaves he could buy here now. */
export function maxPurchase(j: Journey, world: World): number {
  const price = breadPrice(world, j.stop);
  if (!price || j.actionsLeft <= 0 || j.marketUsed) return 0;
  return Math.max(0, Math.min(Math.floor(j.coin / price), MAX_PROVISIONS - j.provisions));
}

/** Buy bread at the market. This uses one of the stop's actions. */
export function buyBread(j: Journey, world: World, loaves: number): Journey {
  const price = breadPrice(world, j.stop);
  if (!price) throw new Error(`No market at ${STOPS[j.stop].name}`);
  if (!Number.isInteger(loaves) || loaves < 1) throw new Error('Buy at least one loaf');
  if (loaves > maxPurchase(j, world)) throw new Error('Cannot buy that many');
  const coin = loaves * price;
  return {
    ...j,
    provisions: j.provisions + loaves,
    coin: j.coin - coin,
    actionsLeft: j.actionsLeft - 1,
    marketUsed: true,
    journal: [...j.journal, { day: j.day, kind: 'buy', stop: j.stop, bread: loaves, coin }],
  };
}

// ---------- Asking about the road, and the crossings ----------

/** Does he hold everything this way needs? (Coin counts as held when he has enough.) */
export function holdsNeeds(j: Journey, way: Way): boolean {
  return way.needs.every((n) => ('favour' in n ? j.favours.includes(n.favour) : j.coin >= n.coin));
}

export function carriedLetters(j: Journey): LetterId[] {
  return LETTER_IDS.filter((l) => j.letters[l] === 'carried');
}

/**
 * Does he see this way at the crossing? Ways for a man with nothing, and the deadly way, are always seen.
 * Others are seen once he has heard of them by asking, or while he already holds what they need.
 */
export function isWayKnown(j: Journey, crossing: Crossing, way: Way): boolean {
  if (!way.needs.length || way.deadlyUnless) return true;
  return j.known[crossing.id].includes(way.group) || holdsNeeds(j, way);
}

/** Why he cannot take this way now, or null if he can. */
export function wayBlocked(j: Journey, way: Way): string | null {
  for (const n of way.needs) {
    if ('favour' in n && !j.favours.includes(n.favour)) return `Needs ${favourInSentence(n.favour)}`;
    if ('coin' in n && j.coin < n.coin) return `Needs ${n.coin} coin`;
  }
  if (way.price.letter && carriedLetters(j).length === 0) return 'You have no letters left to give';
  return null;
}

/** One line at the crossing: a way, or a group of ways that are one way in the brief (the vouched traveller). */
export interface WayOption {
  group: string;
  /** Every way in the group, in the order written. */
  ways: Way[];
  /** The way that will be used if he picks this line: the first he can take, if any. */
  use?: Way;
  /** Why none of them can be taken. */
  blocked: string | null;
}

/** The ways through a crossing that he can see, with whether he can take each. */
export function wayOptions(j: Journey, crossing: Crossing): WayOption[] {
  const groups = [...new Set(crossing.ways.map((w) => w.group))];
  const options: WayOption[] = [];
  for (const group of groups) {
    const ways = crossing.ways.filter((w) => w.group === group);
    if (!ways.some((w) => isWayKnown(j, crossing, w))) continue;
    const use = ways.find((w) => wayBlocked(j, w) === null);
    const blocked = use
      ? null
      : ways.length > 1
        ? `Needs ${ways.map((w) => w.needs.map((n) => ('favour' in n ? favourInSentence(n.favour) : `${n.coin} coin`)).join(' and ')).join(', or ')}`
        : wayBlocked(j, ways[0]);
    options.push({ group, ways, use, blocked });
  }
  return options;
}

/** The crossing he would ask about here, if any. */
export function askingAbout(j: Journey): CrossingId | undefined {
  return hasActions(j.stop) ? nextCrossing(j.stop) : undefined;
}

/** Can he ask about the road here now? Once per stop, where someone has something to tell. */
export function canAsk(j: Journey, world: World): boolean {
  return askingAbout(j) !== undefined && j.actionsLeft > 0 && !j.askedHere && world.asks[j.stop] !== undefined;
}

export interface AskResult {
  journey: Journey;
  crossing: CrossingId;
  /** The way through he heard of (its group). */
  group: string;
}

/** Ask about the road. Each stop tells of its own way through the next crossing. This uses one of the stop's actions. */
export function askAboutRoad(j: Journey, world: World): AskResult {
  if (!canAsk(j, world)) throw new Error('Cannot ask about the road here now');
  const id = askingAbout(j)!;
  const group = world.asks[j.stop]!;
  const journey: Journey = {
    ...j,
    actionsLeft: j.actionsLeft - 1,
    askedHere: true,
    known: j.known[id].includes(group) ? j.known : { ...j.known, [id]: [...j.known[id], group] },
    journal: [...j.journal, { day: j.day, kind: 'ask', crossing: id, group }],
  };
  return { journey, crossing: id, group };
}

/** Would taking this way kill him? */
export function isDeadly(j: Journey, way: Way): boolean {
  return way.deadlyUnless !== undefined && !j.favours.includes(way.deadlyUnless);
}

/**
 * Go through a crossing by one way, then walk on to the next stop.
 * What the way needs is spent (but the Old Warrant is only shown, never spent, except at the Marne).
 * A price larger than he holds takes what he has, and he still passes.
 */
export function crossBy(j: Journey, world: World, to: StopId, wayLabel: string, letter?: LetterId): Journey {
  if (!findLeg(j.stop, to)) throw new Error(`No road from ${j.stop} to ${to}`);
  const id = crossingOn(j.stop);
  if (!id) throw new Error(`No crossing on the road out of ${j.stop}`);
  const way = world.crossings[id].ways.find((w) => w.label === wayLabel);
  if (!way) throw new Error(`No way "${wayLabel}" through ${id}`);
  const blocked = wayBlocked(j, way);
  if (blocked) throw new Error(`Cannot take "${wayLabel}": ${blocked}`);
  if (way.price.letter !== (letter !== undefined)) throw new Error(way.price.letter ? 'Choose a letter to give up' : 'This way takes no letter');
  if (letter && j.letters[letter] !== 'carried') throw new Error(`He no longer carries ${letter}`);

  if (isDeadly(j, way)) {
    // Hanged at the bridge. The warrant goes with him.
    return { ...j, dead: true, favours: j.favours.filter((f) => f !== 'warrant') };
  }

  let favours = j.favours;
  let coin = j.coin;
  for (const n of way.needs) {
    if ('coin' in n) coin -= n.coin;
    else if (n.favour !== 'warrant' || way.deadlyUnless) favours = favours.filter((f) => f !== n.favour);
  }
  // Spared at the bridge: the favour that saved him is given up with the warrant.
  if (way.deadlyUnless) favours = favours.filter((f) => f !== way.deadlyUnless);
  const day = j.day + way.price.days;
  // A guide who knows only this crossing turns back here, if he was not needed.
  const parting = favours.includes('guide') && j.guide !== undefined && GUIDE_ONLY_AT[j.guide] === id;
  if (parting) favours = favours.filter((f) => f !== 'guide');
  const crossed: Journey = {
    ...j,
    day: day - way.price.saved,
    provisions: Math.max(0, j.provisions - way.price.bread),
    coin: Math.max(0, coin - way.price.coin),
    favours,
    letters: letter ? { ...j.letters, [letter]: id } : j.letters,
    journal: [
      ...j.journal,
      letter ? { day, kind: 'cross', crossing: id, way: way.label, letter } : { day, kind: 'cross', crossing: id, way: way.label },
      ...(parting ? [{ day, kind: 'parting' as const, crossing: id }] : []),
    ],
  };
  return travel(crossed, to, world);
}

/** Will a guide turn back after this way through, having not been needed? (Shown with the way's ending.) */
export function guideTurnsBack(j: Journey, crossing: CrossingId, way: Way): boolean {
  const spent = way.needs.some((n) => 'favour' in n && n.favour === 'guide');
  return !spent && j.favours.includes('guide') && j.guide !== undefined && GUIDE_ONLY_AT[j.guide] === crossing;
}

// ---------- Memories ----------

/** The memory waiting at this stop, if he has not met it yet. Most play before the arrival pages, Troyes's after. */
export function pendingMemory(j: Journey, world: World): Memory | undefined {
  if (j.dead) return undefined;
  return world.memories.find((m) => m.where === j.stop && !j.memories.some((x) => x.id === m.id));
}

/** Choose how he carries a memory. This takes no action. */
export function carryMemory(j: Journey, world: World, id: string, bearing: Bearing): Journey {
  const memory = pendingMemory(j, world);
  if (!memory || memory.id !== id) throw new Error(`The memory ${id} is not waiting here`);
  if (!BEARINGS.includes(bearing)) throw new Error(`No bearing ${bearing}`);
  return {
    ...j,
    memories: [...j.memories, { id, bearing }],
    journal: [...j.journal, { day: j.day, kind: 'memory', memory: id, bearing }],
  };
}

// ---------- Letters ----------

/** The letter whose addressee is here, if he still carries it. */
export function letterHere(j: Journey, world: World): LetterId | undefined {
  return LETTER_IDS.find((l) => world.letterStories[l].where === j.stop && j.letters[l] === 'carried');
}

/** Can he take this letter to its addressee now? On the road it is one of the stop's actions; at Autun it is part of the end. */
export function canDeliver(j: Journey, world: World, letter: LetterId): boolean {
  if (j.dead || j.letters[letter] !== 'carried' || world.letterStories[letter].where !== j.stop) return false;
  return j.stop === END || j.actionsLeft > 0;
}

/** This journey's fate for the letter. */
export function fateOf(j: Journey, world: World, letter: LetterId): string {
  return world.letterStories[letter].fates[j.fates[letter]];
}

/** The choices at this letter's delivery, for this journey's fate (some only appear with knowledge or a bearing). */
export function deliveryChoices(j: Journey, world: World, letter: LetterId) {
  const fate = fateOf(j, world, letter);
  return world.letterStories[letter].choices.filter((c) => c.fate === fate);
}

/** Settle a letter with its addressee: deliver it, withhold it, or destroy it, as the choice says. */
export function deliver(j: Journey, world: World, letter: LetterId, label: string): Journey {
  if (!canDeliver(j, world, letter)) throw new Error(`Cannot deliver ${letter} now`);
  const choice = deliveryChoices(j, world, letter).find((c) => c.label === label);
  if (!choice) throw new Error(`No choice "${label}" for ${letter}`);
  const reason = whyNot(j, choice);
  if (reason) throw new Error(`Cannot take "${label}": ${reason}`);
  const day = j.day + choice.cost.days;
  return {
    ...j,
    day,
    provisions: Math.min(MAX_PROVISIONS, Math.max(0, j.provisions - choice.cost.bread + choice.gain.bread)),
    coin: Math.max(0, j.coin - choice.cost.coin + choice.gain.coin),
    actionsLeft: hasActions(j.stop) ? j.actionsLeft - 1 : j.actionsLeft,
    letters: { ...j.letters, [letter]: 'settled' },
    outcomes: { ...j.outcomes, [letter]: label },
    journal: [...j.journal, { day, kind: 'deliver', letter, choice: label }],
  };
}

/** What became of a letter, as the last pages tell it. One never delivered is still withheld. */
export function letterEnd(j: Journey, world: World, letter: LetterId): LetterEnd {
  const state = j.letters[letter];
  if (state === 'marne') return 'lost at the Marne';
  if (state === 'march') return 'left in bond';
  if (state === 'carried') return 'withheld';
  const fate = fateOf(j, world, letter);
  return world.letterStories[letter].choices.find((c) => c.fate === fate && c.label === j.outcomes[letter])?.status ?? 'withheld';
}

/** Has he found the fourth letter, under the lining at Autun? */
export function hasFoundPacket(j: Journey): boolean {
  return j.journal.some((e) => e.kind === 'found');
}

/** At Autun, after the will: the satchel turned out, and the packet for Rome found. */
export function findPacket(j: Journey): Journey {
  if (j.stop !== END || hasFoundPacket(j)) throw new Error('Not now');
  return { ...j, journal: [...j.journal, { day: j.day, kind: 'found' }] };
}

/** The choices for his own letter that he can see (one needs news of his son). */
export function ownLetterChoices(j: Journey, world: World): string[] {
  return world.ownLetterChoices.filter((c) => !c.requiresKnowledge || j.knowledge.includes(c.requiresKnowledge)).map((c) => c.label);
}

/** At Autun, the last choice of the journey: what he does with his own letter to his son. */
export function chooseOwnLetter(j: Journey, world: World, label: string): Journey {
  if (j.stop !== END || j.unsent !== undefined || !hasFoundPacket(j)) throw new Error('Not now');
  if (!ownLetterChoices(j, world).includes(label)) throw new Error(`No choice "${label}"`);
  return { ...j, unsent: label, journal: [...j.journal, { day: j.day, kind: 'unsent', choice: label }] };
}

/** What comes next at Autun: the will (if he still carries it), the emptied satchel, his own letter, then the last pages. */
export function nextAtEnd(
  j: Journey,
  world: World,
): { step: 'deliver'; letter: LetterId } | { step: 'satchel' } | { step: 'own letter' } | { step: 'ending' } {
  const letter = letterHere(j, world);
  if (letter) return { step: 'deliver', letter };
  if (!hasFoundPacket(j)) return { step: 'satchel' };
  if (j.unsent === undefined) return { step: 'own letter' };
  return { step: 'ending' };
}

/** How long the journey took, for the ending: 17 days or fewer, 18 to 22, or 23 and more. */
export function dayBand(j: Journey): 0 | 1 | 2 {
  const days = daysOnRoad(j);
  return days <= 17 ? 0 : days <= 22 ? 1 : 2;
}
