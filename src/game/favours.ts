// The six favours from the brief (section 4.5).
import type { StopId } from './road';

export type FavourId = 'warrant' | 'seal' | 'debt' | 'guide' | 'soldier' | 'token';

export const MAX_FAVOURS = 4;

export interface Favour {
  id: FavourId;
  name: string;
  /** Stops where an encounter may grant it (the brief's "Where it comes from"). */
  from: StopId[];
}

export const FAVOURS: Record<FavourId, Favour> = {
  warrant: { id: 'warrant', name: 'The Old Warrant', from: [] },
  seal: { id: 'seal', name: "The Bishop's Seal", from: ['reims'] },
  debt: { id: 'debt', name: 'A Debt Owed', from: ['chalons', 'troyes'] },
  guide: { id: 'guide', name: 'A Guide', from: ['reims', 'villa', 'auxerre'] },
  soldier: { id: 'soldier', name: "A Soldier's Word", from: ['troyes'] },
  token: { id: 'token', name: 'The Burgundian Token', from: ['auxerre'] },
};

export const FAVOUR_IDS = Object.keys(FAVOURS) as FavourId[];

export function favourByName(name: string): FavourId | undefined {
  const n = name.trim().toLowerCase();
  return FAVOUR_IDS.find((id) => FAVOURS[id].name.toLowerCase() === n);
}

/** A favour's name as it reads in the middle of a sentence: "a Guide", "the Old Warrant". */
export function favourInSentence(id: FavourId): string {
  return FAVOURS[id].name.replace(/^(The|A) /, (m) => m.toLowerCase());
}
