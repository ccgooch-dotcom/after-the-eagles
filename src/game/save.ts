// Saving to the phone's own storage. The save carries a version number, so a newer version
// of the game can recognise an older save and bring it up to date instead of losing it.
import { FAVOUR_IDS, MAX_FAVOURS, type FavourId } from './favours';
import { STOP_ORDER, type StopId } from './road';
import type { JournalEntry, Journey } from './rules';

export const SAVE_KEY = 'after-the-eagles/save';
export const SAVE_VERSION = 2;

/** Which screen he was looking at, so reopening the game returns to it. */
export type GameView =
  | { screen: 'intro'; page: number }
  | { screen: 'stop' }
  | { screen: 'here' }
  | { screen: 'map'; preview?: StopId }
  | { screen: 'market' }
  | { screen: 'scene'; encounter: string; choice?: number; pendingFavour?: FavourId }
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

function readEntry(e: any): JournalEntry | null {
  if (!e || !isCount(e.day)) return null;
  switch (e.kind) {
    case 'arrive':
      return isStop(e.stop) && typeof e.hungry === 'boolean' ? { day: e.day, kind: 'arrive', stop: e.stop, hungry: e.hungry } : null;
    case 'buy':
      return isStop(e.stop) && isCount(e.bread) && isCount(e.coin) ? { day: e.day, kind: 'buy', stop: e.stop, bread: e.bread, coin: e.coin } : null;
    case 'choice':
      return isText(e.encounter) && isCount(e.choice) ? { day: e.day, kind: 'choice', encounter: e.encounter, choice: e.choice } : null;
    case 'drop':
      return isFavour(e.favour) ? { day: e.day, kind: 'drop', favour: e.favour } : null;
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
    case 'satchel':
    case 'journal':
      // Satchel and journal remember the screen they were opened from (never another satchel or journal).
      if (depth > 1) return { screen: 'stop' };
      return { screen: v.screen, back: readGameView(v.back, depth + 1) };
    default:
      return { screen: 'stop' };
  }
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
  if (!data || (data.version !== 1 && data.version !== SAVE_VERSION)) return null;
  const j = data.journey;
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

  let journey: Journey;
  if (data.version === 1) {
    // A journey saved before people and favours existed: carry it on with the starting favour,
    // nobody met yet, and an empty journal. No one is offered at the stop he was saved at.
    journey = {
      stop: j.stop,
      day: j.day,
      provisions: j.provisions,
      coin: j.coin,
      hungry: j.hungry,
      actionsLeft: j.actionsLeft,
      route: [...j.route],
      finished: j.finished,
      favours: ['warrant'],
      seed: 1,
      drawn: [],
      offers: [],
      called: [],
      marketUsed: false,
      journal: [],
    };
  } else {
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
    journey = {
      stop: j.stop,
      day: j.day,
      provisions: j.provisions,
      coin: j.coin,
      hungry: j.hungry,
      actionsLeft: j.actionsLeft,
      route: [...j.route],
      finished: j.finished,
      favours: [...j.favours],
      seed: j.seed,
      drawn: [...j.drawn],
      offers: [...j.offers],
      called: [...j.called],
      marketUsed: j.marketUsed,
      journal: journal as JournalEntry[],
    };
  }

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
