import { BreadIcon, CoinIcon, DayIcon, FavourIcon, LetterIcon } from '../art/Icons';
import { content } from '../content/content';
import { LETTER_IDS } from '../game/crossings';
import { crossingInSentence } from './journalText';
import { FAVOURS, MAX_FAVOURS } from '../game/favours';
import { MAX_PROVISIONS, type Journey } from '../game/rules';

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
            const state = i < LETTER_IDS.length ? journey.letters[LETTER_IDS[i]] : 'carried';
            return (
              <li class={state === 'carried' ? '' : 'gone'}>
                <LetterIcon />
                <span>
                  <b>{l.title}</b>
                  <small>{l.text}</small>
                  {state !== 'carried' && (
                    <small class="fate">{content.messages.letterGivenUp.replace('{crossing}', crossingInSentence(state))}</small>
                  )}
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
