// Saving to the phone's own storage. The save carries a version number, so a newer version
// of the game can recognise an older save and bring it up to date instead of losing it.
import { LETTER_IDS, type LetterId } from './crossings';
import { FAVOUR_IDS, MAX_FAVOURS, type FavourId } from './favours';
import { CROSSINGS, STOP_ORDER, type CrossingId, type StopId } from './road';
import { BEARINGS, type Bearing } from './encounters';
import { chooseFates, type JournalEntry, type Journey, type LetterState, type PreviousJourney } from './rules';

export const SAVE_KEY = 'after-the-eagles/save';
export const SAVE_VERSION = 4;

/** Which screen he was looking at, so reopening the game returns to it. */
export type GameView =
  | { screen: 'intro'; page: number }
  | { screen: 'stop'; page?: number }
  | { screen: 'here' }
  | { screen: 'map'; preview?: StopId }
  | { screen: 'market' }
  | { screen: 'scene'; encounter: string; choice?: number; pendingFavour?: FavourId }
  | { screen: 'asked'; crossing: CrossingId; group?: string }
  /**
   * At a crossing on the way to a stop. Once a way is picked: the letter to give up (if it takes one),
   * the question before the deadly way, then each beat in turn. Nothing changes until the last beat is done.
   */
  | { screen: 'crossing'; to: StopId; page?: number; way?: string; letter?: LetterId; confirmed?: boolean; beat?: number }
  | { screen: 'epitaph' }
  /** A memory, before the arrival pages: its pages, then (once chosen) the closing passage. */
  | { screen: 'memory'; id: string; page?: number; chosen?: boolean }
  /** Taking a letter to its addressee; once chosen, the outcome. */
  | { screen: 'delivery'; letter: LetterId; page?: number; choice?: string }
  /** At Autun: the satchel turned out, and the fourth letter found. */
  | { screen: 'emptied'; page?: number }
  /** At Autun: his own letter; once chosen, what follows. */
  | { screen: 'unsent'; chosen?: boolean }
  | { screen: 'ending'; page?: number }
  | { screen: 'satchel'; back: GameView }
  | { screen: 'journal'; back: GameView };
/** The title page remembers which game screen Continue goes back to. */
export type View = GameView | { screen: 'title'; back: GameView };

export interface SaveData {
  version: number;
  journey: Journey;
  view: View;
}

export interface Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function serialise(journey: Journey, view: View): string {
  const data: SaveData = { version: SAVE_VERSION, journey, view };
  return JSON.stringify(data);
}

const isStop = (v: unknown): v is StopId => typeof v === 'string' && (STOP_ORDER as string[]).includes(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isFavour = (v: unknown): v is FavourId => typeof v === 'string' && (FAVOUR_IDS as string[]).includes(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 100;
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);
const isCrossing = (v: unknown): v is CrossingId => typeof v === 'string' && CROSSINGS.some((c) => c.id === v);
const isLetter = (v: unknown): v is LetterId => typeof v === 'string' && (LETTER_IDS as string[]).includes(v);
const isLetterState = (v: unknown): v is LetterState => v === 'carried' || v === 'settled' || isCrossing(v);
const isBearing = (v: unknown): v is Bearing => typeof v === 'string' && (BEARINGS as string[]).includes(v);

function readEntry(e: any): JournalEntry | null {
  if (!e || !isCount(e.day)) return null;
  switch (e.kind) {
    case 'arrive':
      if (!isStop(e.stop) || typeof e.hungry !== 'boolean') return null;
      if (e.bearing === undefined) return { day: e.day, kind: 'arrive', stop: e.stop, hungry: e.hungry };
      return isBearing(e.bearing) ? { day: e.day, kind: 'arrive', stop: e.stop, hungry: e.hungry, bearing: e.bearing } : null;
    case 'memory':
      return isText(e.memory) && isBearing(e.bearing) ? { day: e.day, kind: 'memory', memory: e.memory, bearing: e.bearing } : null;
    case 'deliver':
      return isLetter(e.letter) && isText(e.choice) ? { day: e.day, kind: 'deliver', letter: e.letter, choice: e.choice } : null;
    case 'unsent':
      return isText(e.choice) ? { day: e.day, kind: 'unsent', choice: e.choice } : null;
    case 'start':
      return { day: e.day, kind: 'start' };
    case 'found':
      return { day: e.day, kind: 'found' };
    case 'parting':
      return isCrossing(e.crossing) ? { day: e.day, kind: 'parting', crossing: e.crossing } : null;
    case 'buy':
      return isStop(e.stop) && isCount(e.bread) && isCount(e.coin) ? { day: e.day, kind: 'buy', stop: e.stop, bread: e.bread, coin: e.coin } : null;
    case 'choice':
      return isText(e.encounter) && isCount(e.choice) ? { day: e.day, kind: 'choice', encounter: e.encounter, choice: e.choice } : null;
    case 'drop':
      return isFavour(e.favour) ? { day: e.day, kind: 'drop', favour: e.favour } : null;
    case 'ask':
      if (!isCrossing(e.crossing)) return null;
      if (e.group === undefined) return { day: e.day, kind: 'ask', crossing: e.crossing };
      return isText(e.group) ? { day: e.day, kind: 'ask', crossing: e.crossing, group: e.group } : null;
    case 'cross':
      if (!isCrossing(e.crossing) || !isText(e.way)) return null;
      if (e.letter === undefined) return { day: e.day, kind: 'cross', crossing: e.crossing, way: e.way };
      return isLetter(e.letter) ? { day: e.day, kind: 'cross', crossing: e.crossing, way: e.way, letter: e.letter } : null;
    default:
      return null;
  }
}

function readGameView(v: any, depth = 0): GameView {
  switch (v?.screen) {
    case 'intro':
      return { screen: 'intro', page: isCount(v.page) ? v.page : 0 };
    case 'here':
      return { screen: 'here' };
    case 'market':
      return { screen: 'market' };
    case 'map':
      return isStop(v.preview) ? { screen: 'map', preview: v.preview } : { screen: 'map' };
    case 'scene': {
      if (!isText(v.encounter)) return { screen: 'here' };
      const s: GameView = { screen: 'scene', encounter: v.encounter };
      if (isCount(v.choice)) s.choice = v.choice;
      if (isCount(v.choice) && isFavour(v.pendingFavour)) s.pendingFavour = v.pendingFavour;
      return s;
    }
    case 'asked':
      if (!isCrossing(v.crossing)) return { screen: 'here' };
      return { screen: 'asked', crossing: v.crossing, ...(isText(v.group) ? { group: v.group } : {}) };
    case 'crossing': {
      if (!isStop(v.to)) return { screen: 'map' };
      const c: GameView = { screen: 'crossing', to: v.to };
      if (isCount(v.page)) c.page = v.page;
      if (isText(v.way)) {
        c.way = v.way;
        if (isLetter(v.letter)) c.letter = v.letter;
        if (v.confirmed === true) c.confirmed = true;
        if (isCount(v.beat)) c.beat = v.beat;
      }
      return c;
    }
    case 'epitaph':
      return { screen: 'epitaph' };
    case 'memory': {
      if (!isText(v.id)) return { screen: 'stop' };
      const m: GameView = { screen: 'memory', id: v.id };
      if (isCount(v.page)) m.page = v.page;
      if (v.chosen === true) m.chosen = true;
      return m;
    }
    case 'delivery':
      if (!isLetter(v.letter)) return { screen: 'here' };
      return isText(v.choice)
        ? { screen: 'delivery', letter: v.letter, choice: v.choice }
        : isCount(v.page)
          ? { screen: 'delivery', letter: v.letter, page: v.page }
          : { screen: 'delivery', letter: v.letter };
    case 'emptied':
      return isCount(v.page) ? { screen: 'emptied', page: v.page } : { screen: 'emptied' };
    case 'unsent':
      return v.chosen === true ? { screen: 'unsent', chosen: true } : { screen: 'unsent' };
    case 'ending':
      return isCount(v.page) ? { screen: 'ending', page: v.page } : { screen: 'ending' };
    case 'satchel':
    case 'journal':
      // Satchel and journal remember the screen they were opened from (never another satchel or journal).
      if (depth > 1) return { screen: 'stop' };
      return { screen: v.screen, back: readGameView(v.back, depth + 1) };
    case 'stop':
      return isCount(v.page) && v.page > 0 ? { screen: 'stop', page: v.page } : { screen: 'stop' };
    default:
      return { screen: 'stop' };
  }
}

/** Reads a saved journey (of any version), or returns null if it cannot be trusted. */
function readJourney(j: any, version: number, depth = 0): Journey | null {
  if (
    !j ||
    !isStop(j.stop) ||
    !isCount(j.day) ||
    j.day < 1 ||
    !isCount(j.provisions) ||
    !isCount(j.coin) ||
    !isCount(j.actionsLeft) ||
    typeof j.hungry !== 'boolean' ||
    typeof j.finished !== 'boolean' ||
    !Array.isArray(j.route) ||
    !j.route.every(isStop)
  ) {
    return null;
  }
  const base = {
    stop: j.stop,
    day: j.day,
    provisions: j.provisions,
    coin: j.coin,
    hungry: j.hungry,
    actionsLeft: j.actionsLeft,
    route: [...j.route],
    finished: j.finished,
  };
  // What a journey saved before crossings existed carries on with: every letter, nothing asked, alive.
  const beforeCrossings = {
    letters: { summons: 'carried', mother: 'carried', will: 'carried' } as Record<LetterId, LetterState>,
    known: { marne: [], march: [] } as Record<CrossingId, string[]>,
    askedHere: false,
    dead: false,
  };

  // What a journey saved before the satchel's stories existed carries on with: fates from its seed,
  // no memories met, nothing settled. If he has been to the Villa, he saw who lives there.
  const beforeStories = (seed: number, route: StopId[]) => ({
    fates: chooseFates(seed),
    memories: [] as { id: string; bearing: Bearing }[],
    knowledge: route.includes('villa') ? ['saw who lives on the estate'] : [],
    outcomes: {},
  });

  // An older save has no milestone yet: the moment it was saved will do.
  const withMilestone = (journey: Journey): Journey => ({ ...journey, milestone: { ...journey } });

  if (version === 1) {
    // A journey saved before people and favours existed: carry it on with the starting favour,
    // nobody met yet, and an empty journal. No one is offered at the stop he was saved at.
    return withMilestone({
      ...base,
      favours: ['warrant'],
      seed: 1,
      drawn: [],
      offers: [],
      called: [],
      marketUsed: false,
      journal: [],
      ...beforeCrossings,
      ...beforeStories(1, base.route),
    });
  }

  if (
    !Array.isArray(j.favours) ||
    !j.favours.every(isFavour) ||
    j.favours.length > MAX_FAVOURS ||
    !isCount(j.seed) ||
    !isTextList(j.drawn) ||
    !isTextList(j.offers) ||
    !isTextList(j.called) ||
    typeof j.marketUsed !== 'boolean' ||
    !Array.isArray(j.journal)
  ) {
    return null;
  }
  const journal = j.journal.map(readEntry);
  if (journal.some((e: JournalEntry | null) => e === null)) return null;
  const people = {
    favours: [...j.favours],
    seed: j.seed,
    drawn: [...j.drawn],
    offers: [...j.offers],
    called: [...j.called],
    marketUsed: j.marketUsed,
    journal: journal as JournalEntry[],
  };
  if (version === 2) return withMilestone({ ...base, ...people, ...beforeCrossings, ...beforeStories(people.seed, base.route) });

  if (
    !j.letters ||
    !LETTER_IDS.every((l) => isLetterState(j.letters[l])) ||
    !j.known ||
    !CROSSINGS.every((c) => isTextList(j.known[c.id])) ||
    typeof j.askedHere !== 'boolean' ||
    typeof j.dead !== 'boolean'
  ) {
    return null;
  }
  const journey: Journey = {
    ...base,
    ...people,
    letters: Object.fromEntries(LETTER_IDS.map((l) => [l, j.letters[l]])) as Record<LetterId, LetterState>,
    known: Object.fromEntries(CROSSINGS.map((c) => [c.id, [...j.known[c.id]]])) as Record<CrossingId, string[]>,
    askedHere: j.askedHere,
    dead: j.dead,
    ...beforeStories(people.seed, base.route),
  };
  if (version >= 4) {
    const fatesOk = j.fates && LETTER_IDS.every((l) => j.fates[l] === 0 || j.fates[l] === 1);
    const memoriesOk = Array.isArray(j.memories) && j.memories.every((m: any) => m && isText(m.id) && isBearing(m.bearing));
    const outcomesOk = j.outcomes && typeof j.outcomes === 'object' && Object.entries(j.outcomes).every(([l, c]) => isLetter(l) && isText(c));
    if (!fatesOk || !memoriesOk || !isTextList(j.knowledge) || !outcomesOk || (j.unsent !== undefined && !isText(j.unsent))) return null;
    journey.fates = Object.fromEntries(LETTER_IDS.map((l) => [l, j.fates[l]])) as Record<LetterId, 0 | 1>;
    journey.memories = j.memories.map((m: any) => ({ id: m.id, bearing: m.bearing }));
    journey.knowledge = [...j.knowledge];
    journey.outcomes = { ...j.outcomes };
    if (j.unsent !== undefined) journey.unsent = j.unsent;
    if (j.guide !== undefined) {
      if (!isText(j.guide)) return null;
      journey.guide = j.guide;
    }
    if (j.lastOffered !== undefined) {
      if (!isTextList(j.lastOffered)) return null;
      journey.lastOffered = [...j.lastOffered];
    }
  }
  // The milestone is a journey too (one level deep). A broken one is dropped rather than losing the save.
  if (j.milestone !== undefined && depth === 0) {
    const m = readJourney(j.milestone, version, 1);
    if (m && !m.dead) journey.milestone = m;
  }
  return journey;
}

/** Reads a save, or returns null if there is none or it cannot be trusted. */
export function deserialise(text: string | null): SaveData | null {
  if (!text) return null;
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || ![1, 2, 3, SAVE_VERSION].includes(data.version)) return null;
  const journey = readJourney(data.journey, data.version);
  if (!journey) return null;
  const v = data.view;
  const view: View = v?.screen === 'title' ? { screen: 'title', back: readGameView(v.back) } : readGameView(v);
  return { version: SAVE_VERSION, journey, view };
}

export function save(storage: Storage, journey: Journey, view: View): void {
  try {
    storage.setItem(SAVE_KEY, serialise(journey, view));
  } catch {
    // Storage full or blocked: the game carries on, it just cannot save.
  }
}

export function load(storage: Storage): SaveData | null {
  try {
    return deserialise(storage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

export function clear(storage: Storage): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    /* nothing to do */
  }
}

/** What the last journey was like, kept apart from the save so it outlasts starting a new one. */
export const PREVIOUS_KEY = 'after-the-eagles/previous';

export function savePrevious(storage: Storage, previous: PreviousJourney): void {
  try {
    storage.setItem(PREVIOUS_KEY, JSON.stringify(previous));
  } catch {
    // Not kept: the next journey is simply drawn at random.
  }
}

export function loadPrevious(storage: Storage): PreviousJourney | undefined {
  try {
    const p = JSON.parse(storage.getItem(PREVIOUS_KEY) ?? 'null');
    if (!p || !isTextList(p.offered) || !p.fates || !LETTER_IDS.every((l) => p.fates[l] === 0 || p.fates[l] === 1)) return undefined;
    return { fates: Object.fromEntries(LETTER_IDS.map((l) => [l, p.fates[l]])) as PreviousJourney['fates'], offered: [...p.offered] };
  } catch {
    return undefined;
  }
}
