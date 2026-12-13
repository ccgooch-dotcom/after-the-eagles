import { BreadIcon, CoinIcon, DayIcon, FavourIcon, LetterIcon } from '../art/Icons';
import { content } from '../content/content';
import { LETTER_IDS } from '../game/crossings';
import { crossingInSentence } from './journalText';
import { FAVOURS, MAX_FAVOURS } from '../game/favours';
import { MAX_PROVISIONS, hasFoundPacket, type Journey } from '../game/rules';

interface Props {
  journey: Journey;
  onJournal: () => void;
  onBack: () => void;
}

export function Satchel({ journey, onJournal, onBack }: Props) {
  return (
    <div class="screen">
      <article class="reading satchel">
        <header class="place">
          <h2>The satchel</h2>
        </header>
        <p class="satchel-stats">
          <span>
            <DayIcon /> Day {journey.day}
          </span>
          <span>
            <BreadIcon /> {journey.provisions} of {MAX_PROVISIONS} bread
          </span>
          <span>
            <CoinIcon /> {journey.coin} coin
          </span>
        </p>

        <h3>
          Favours <small>({journey.favours.length} of {MAX_FAVOURS})</small>
        </h3>
        <ul class="items">
          {journey.favours.map((f) => (
            <li>
              <FavourIcon />
              <span>
                <b>{FAVOURS[f].name}</b>
                <small>{content.favours[f]}</small>
              </span>
            </li>
          ))}
        </ul>

        <h3>Letters</h3>
        <ul class="items">
          {content.letters.map((l, i) => {
            // The packet for Rome is in the satchel all along, but nobody knows it until Autun.
            if (i === 4 && !hasFoundPacket(journey)) return null;
            const state = i < LETTER_IDS.length ? journey.letters[LETTER_IDS[i]] : 'carried';
            return (
              <li class={state === 'carried' ? '' : 'gone'}>
                <LetterIcon />
                <span>
                  <b>{l.title}</b>
                  <small>{l.text}</small>
                  {fateLine(journey, i) && <small class="fate">{fateLine(journey, i)}</small>}
                </span>
              </li>
            );
          })}
        </ul>
      </article>
      <nav class="actions pair">
        <button class="btn quiet" onClick={onBack}>
          Back
        </button>
        <button class="btn primary" onClick={onJournal}>
          Journal
        </button>
      </nav>
    </div>
  );
}

/** What has become of a letter, if anything yet: settled with its addressee, given up, or (his own) decided. */
function fateLine(journey: Journey, i: number): string | undefined {
  if (i > LETTER_IDS.length) return undefined;
  if (i === LETTER_IDS.length) {
    return journey.unsent ? content.ending.ownChoices.find((c) => c.label === journey.unsent)?.journal : undefined;
  }
  const id = LETTER_IDS[i];
  const state = journey.letters[id];
  if (state === 'carried') return undefined;
  if (state === 'settled') return content.letterStories[id].choices.find((c) => c.label === journey.outcomes[id])?.journal;
  return content.messages.letterGivenUp.replace('{crossing}', crossingInSentence(state));
}
