// The ending, put together from what happened on the journey: his bearing, how long it took,
// what became of each letter, and what he did with his own.
import { LETTER_IDS } from './crossings';
import type { Bearing } from './encounters';
import { dayBand, daysOnRoad, dominantBearing, type Journey } from './rules';
import type { EndingText, LetterStory } from './story';
import type { LetterId } from './crossings';

/** The ending's pages: how he arrived, what became of the letters, and afterwards. */
export function assembleEnding(text: EndingText, stories: Record<LetterId, LetterStory>, j: Journey): string[][] {
  // Someone who never stopped to remember still has a bearing at the end: grief, the quietest.
  const bearing: Bearing = dominantBearing(j) ?? 'grief';
  const days = String(daysOnRoad(j));
  const opening = [...text.opening[bearing], ...text.days[dayBand(j)].map((p) => p.replace(/\{days\}/g, days))];
  const letters = LETTER_IDS.map((l) => letterLine(stories[l], j));
  const unsent = j.unsent ?? text.ownChoices[0].label;
  const afterwards = [...text.afterwards[unsent][bearing], text.lastLine];
  return [opening, letters, afterwards];
}

/** One letter's line in the ending. */
export function letterLine(story: LetterStory, j: Journey): string {
  const state = j.letters[story.id];
  if (state === 'settled') {
    const label = j.outcomes[story.id];
    const fate = story.fates[j.fates[story.id]];
    return story.choices.find((c) => c.fate === fate && c.label === label)?.ending ?? '';
  }
  if (state === 'marne' || state === 'march') return story.endings[state];
  return story.endings.undelivered ?? '';
}
