// Saving to the phone's own storage. The save carries a version number, so later
// milestones can recognise (and, if needed, upgrade) older saves.
import { STOP_ORDER, type StopId } from './road';
import type { Journey } from './rules';

export const SAVE_KEY = 'after-the-eagles/save';
export const SAVE_VERSION = 1;

/** Which screen he was looking at, so reopening the game returns to it. */
export type GameView = { screen: 'intro'; page: number } | { screen: 'stop' } | { screen: 'map'; preview?: StopId };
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

/** Reads a save, or returns null if there is none or it cannot be trusted. */
export function deserialise(text: string | null): SaveData | null {
  if (!text) return null;
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || data.version !== SAVE_VERSION) return null;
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
  const readGameView = (v: any): GameView => {
    if (v?.screen === 'map') return isStop(v.preview) ? { screen: 'map', preview: v.preview } : { screen: 'map' };
    if (v?.screen === 'intro') return { screen: 'intro', page: isCount(v.page) ? v.page : 0 };
    return { screen: 'stop' };
  };
  const v = data.view;
  const view: View = v?.screen === 'title' ? { screen: 'title', back: readGameView(v.back) } : readGameView(v);
  const journey: Journey = {
    stop: j.stop,
    day: j.day,
    provisions: j.provisions,
    coin: j.coin,
    hungry: j.hungry,
    actionsLeft: j.actionsLeft,
    route: [...j.route],
    finished: j.finished,
  };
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
