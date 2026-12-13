// Memories, letter deliveries and the end of the road, once read from their story files.
import type { LetterId } from './crossings';
import type { Bearing, Choice } from './encounters';
import type { StopId } from './road';

export interface Memory {
  id: string;
  title: string;
  where: StopId;
  /** Most memories come before the arrival pages; Troyes's comes after them. */
  afterArrival: boolean;
  pages: string[][];
  /** "How do you carry this?": one closing passage, and one journal line, for each bearing. */
  closings: Record<Bearing, { journal: string; text: string[] }>;
}

/** Things he can come to know on the road, which open choices later. */
export type Knowledge = 'saw who lives on the estate' | 'the old master left of his own accord' | 'has news of his son';
export const KNOWLEDGE: Knowledge[] = ['saw who lives on the estate', 'the old master left of his own accord', 'has news of his son'];

/** What a delivery choice does with the letter. */
export type LetterStatus = 'delivered' | 'withheld' | 'destroyed';
export const LETTER_STATUSES: LetterStatus[] = ['delivered', 'withheld', 'destroyed'];

/** What became of a letter, as the last pages tell it. A letter never delivered counts as withheld. */
export type LetterEnd = LetterStatus | 'lost at the Marne' | 'left in bond';
export const LETTER_ENDS: LetterEnd[] = ['delivered', 'withheld', 'destroyed', 'lost at the Marne', 'left in bond'];

export interface DeliveryChoice extends Choice {
  /** Which of the letter's two fates this choice belongs to. */
  fate: string;
  status: LetterStatus;
}

export interface LetterStory {
  id: LetterId;
  title: string;
  where: StopId;
  addressee: string;
  /** The two fates; one is chosen secretly when a journey begins. */
  fates: [string, string];
  /** What he finds, a page at a time, for each fate. The choices come under the last page. */
  pages: Record<string, string[][]>;
  choices: DeliveryChoice[];
  /** At Autun, if the letter was lost on the road (the will). */
  ifLost?: string[];
}

export interface OwnLetterChoice {
  label: string;
  journal: string;
  outcome: string[];
  requiresKnowledge?: string;
}

export interface EndingText {
  /** Under the lining at Autun: the fourth letter. */
  satchel: string[][];
  ownLetter: string[];
  ownChoices: OwnLetterChoice[];
  /** For 17 days or fewer, 18 to 22, and 23 or more. */
  road: [string[], string[], string[]];
  /** Each letter's line, by what became of it. */
  letters: Record<LetterId, Partial<Record<LetterEnd, string>>>;
  carries: Record<Bearing, string[]>;
  rome: string[];
}
