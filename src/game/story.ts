// Memories, letter deliveries and the ending, once read from their story files.
import type { LetterId } from './crossings';
import type { Bearing, Choice } from './encounters';
import type { StopId } from './road';

export interface Memory {
  id: string;
  title: string;
  where: StopId;
  pages: string[][];
  /** "How do you carry this?": one closing passage, and one journal line, for each bearing. */
  closings: Record<Bearing, { journal: string; text: string[] }>;
}

/** Things he can come to know on the road, which open choices later. */
export type Knowledge = 'saw who lives on the estate' | 'the old master left of his own accord';
export const KNOWLEDGE: Knowledge[] = ['saw who lives on the estate', 'the old master left of his own accord'];

export interface DeliveryChoice extends Choice {
  /** Which of the letter's two fates this choice belongs to. */
  fate: string;
  /** The letter's line on the ending's last pages. */
  ending: string;
}

export interface LetterStory {
  id: LetterId;
  title: string;
  where: StopId;
  addressee: string;
  /** The two fates; one is chosen secretly when a journey begins. */
  fates: [string, string];
  scenes: Record<string, string[]>;
  choices: DeliveryChoice[];
  /** The ending's line when the letter was given up at a crossing, or never delivered. */
  endings: { marne: string; march: string; undelivered?: string };
}

export interface OwnLetterChoice {
  label: string;
  journal: string;
  outcome: string[];
}

export interface EndingText {
  ownLetter: string[];
  ownChoices: OwnLetterChoice[];
  opening: Record<Bearing, string[]>;
  /** For 17 days or fewer, 18 to 22, and 23 or more. */
  days: [string[], string[], string[]];
  /** By the choice made with his own letter, then by bearing. */
  afterwards: Record<string, Record<Bearing, string[]>>;
  lastLine: string;
}
