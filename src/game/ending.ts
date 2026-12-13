// The last pages, put together from the journey: how long the road took, what became of each
// letter, how he carries it all (his bearing), and the road to Rome.
import { passage } from './conditions';
import { LETTER_IDS, type LetterId } from './crossings';
import type { Bearing } from './encounters';
import { dayBand, dominantBearing, letterEnd, type Journey, type World } from './rules';
import type { EndingText } from './story';

/** The four last pages. */
export function assembleEnding(text: EndingText, world: World, j: Journey): string[][] {
  // Someone who never stopped to remember still has a bearing at the end: grief, the quietest.
  const bearing: Bearing = dominantBearing(j) ?? 'grief';
  return [text.road[dayBand(j)], LETTER_IDS.map((l) => letterLine(text, world, j, l)), text.carries[bearing], passage(j, text.rome)];
}

/** One letter's line in the last pages. */
export function letterLine(text: EndingText, world: World, j: Journey, letter: LetterId): string {
  return text.letters[letter][letterEnd(j, world, letter)] ?? '';
}
