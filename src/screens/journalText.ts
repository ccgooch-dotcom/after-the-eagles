// Turns the journal's plain facts into words, using the story files.
import { content, encounterById } from '../content/content';
import { favourInSentence } from '../game/favours';
import type { JournalEntry } from '../game/rules';

export function journalText(e: JournalEntry): string {
  const m = content.messages;
  switch (e.kind) {
    case 'arrive':
      return (e.hungry ? m.journalArriveHungry : m.journalArrive).replace('{place}', content.stops[e.stop].latin);
    case 'buy':
      return m.journalBuy.replace('{bread}', String(e.bread)).replace('{coin}', String(e.coin));
    case 'choice':
      return encounterById(e.encounter)?.choices[e.choice]?.journal ?? '';
    case 'drop':
      return m.journalDrop.replace('{favour}', favourInSentence(e.favour));
  }
}
