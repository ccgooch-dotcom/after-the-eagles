// Turns the journal's plain facts into words, using the story files.
import { LETTER_TEXT, content, encounterById } from '../content/content';
import { BEARINGS } from '../game/encounters';
import { START, STOPS, type CrossingId } from '../game/road';
import { favourInSentence } from '../game/favours';
import type { JournalEntry } from '../game/rules';

export function journalText(e: JournalEntry): string {
  const m = content.messages;
  switch (e.kind) {
    case 'arrive': {
      // Once he has a bearing, his arrivals are coloured by it.
      const as = e.bearing && BEARINGS.includes(e.bearing) ? m.journalArriveAs[e.bearing] : undefined;
      const line = as ? (e.hungry ? as.hungry : as.arrive) : e.hungry ? m.journalArriveHungry : m.journalArrive;
      return line.replace('{place}', content.stops[e.stop].latin);
    }
    case 'memory':
      return content.memories.find((x) => x.id === e.memory)?.closings[e.bearing]?.journal ?? '';
    case 'deliver':
      return content.letterStories[e.letter].choices.find((c) => c.label === e.choice)?.journal ?? '';
    case 'start':
      return m.journalStart;
    case 'parting':
      return m.journalParting;
    case 'found':
      return m.journalFound;
    case 'unsent':
      return content.ending.ownChoices.find((c) => c.label === e.choice)?.journal ?? '';
    case 'buy':
      return m.journalBuy.replace('{bread}', String(e.bread)).replace('{coin}', String(e.coin));
    case 'choice':
      return encounterById(e.encounter)?.choices[e.choice]?.journal ?? '';
    case 'drop':
      return m.journalDrop.replace('{favour}', favourInSentence(e.favour));
    case 'ask':
      return e.group
        ? m.journalAsk.replace('{crossing}', crossingInSentence(e.crossing)).replace('{way}', inSentence(e.group))
        : m.journalAskNothing.replace('{crossing}', crossingInSentence(e.crossing));
    case 'cross': {
      const way = content.crossings[e.crossing].ways.find((w) => w.label === e.way);
      return fillLetter(way?.journal ?? '', e.letter ? LETTER_TEXT[e.letter].called : '');
    }
  }
}

/** Lower-case the first letter, for a name in the middle of a sentence: "the upstream ford". */
export function inSentence(name: string): string {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

/** A crossing's name in the middle of a sentence: "the Marne picket". */
export function crossingInSentence(id: CrossingId): string {
  return content.crossings[id].name.replace(/^The /, 'the ');
}

/** Fill in the letter he gave up: at the start of a sentence it takes a capital ("The will"). */
export function fillLetter(text: string, called: string): string {
  return text.replace(/\{letter\}/g, (_m, offset: number) =>
    offset === 0 || /[.!?]["”’]?\s+$/.test(text.slice(0, offset)) ? called.charAt(0).toUpperCase() + called.slice(1) : called,
  );
}

/** Where each journal entry was written: the stop he was at, or the crossing he was passing. */
const CROSSING_PLACE: Record<CrossingId, string> = { marne: 'The Marne', march: 'The Burgundian march' };

export function journalPlaces(entries: JournalEntry[]): string[] {
  let here = STOPS[START].name;
  return entries.map((e) => {
    if (e.kind === 'arrive') here = STOPS[e.stop].name;
    const place = e.kind === 'cross' || e.kind === 'parting' ? CROSSING_PLACE[e.crossing] : here;
    return place.charAt(0).toUpperCase() + place.slice(1);
  });
}
