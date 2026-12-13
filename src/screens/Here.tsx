// What he can do at a stop: call on one of two people, or visit the market. Two actions, then no more.
import { BreadIcon, CoinIcon } from '../art/Icons';
import { LETTER_TEXT, content, encounterById, world } from '../content/content';
import { askingAbout, breadPrice, canAsk, canCallOn, canDeliver, letterHere, maxPurchase, type Journey } from '../game/rules';
import type { LetterId } from '../game/crossings';
import { crossingInSentence } from './journalText';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  onCall: (encounter: string) => void;
  onDeliver: (letter: LetterId) => void;
  onAsk: () => void;
  onMarket: () => void;
  onReread: () => void;
  onMap: () => void;
  onTitle: () => void;
  onSatchel: () => void;
}

const COUNT = ['nothing more', 'one more thing', 'two things'];

export function Here({ journey, onCall, onDeliver, onAsk, onMarket, onReread, onMap, onTitle, onSatchel }: Props) {
  const text = content.stops[journey.stop];
  const price = breadPrice(world, journey.stop);
  const left = journey.actionsLeft;
  const asking = askingAbout(journey);
  const letter = letterHere(journey, world);

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
      <div class="reading here">
        <header class="place">
          <h2>{text.latin}</h2>
          <p class="modern">{text.modern}</p>
        </header>
        <p class="time-left">
          <span class="pips" aria-hidden="true">
            {Array.from({ length: Math.max(2, left) }, (_, i) => (
              <span class={i < left ? 'on' : ''} />
            ))}
          </span>
          {left === 0 ? 'You have done what you can here.' : `You have time for ${COUNT[left] ?? `${left} things`} here.`}
        </p>
        <button class="link" onClick={onReread}>
          Read about {text.latin} again
        </button>
      </div>

      <nav class="actions">
        {letter && (
          <button class="btn choice letter" disabled={!canDeliver(journey, world, letter)} onClick={() => onDeliver(letter)}>
            <span class="choice-name">
              Deliver {LETTER_TEXT[letter].called}
              <small>To {content.letterStories[letter].addressee}</small>
            </span>
          </button>
        )}
        {journey.offers.map((id) => {
          const e = encounterById(id);
          if (!e) return null;
          const called = journey.called.includes(id);
          return (
            <button class="btn choice person" disabled={!canCallOn(journey, id)} onClick={() => onCall(id)}>
              <span class="choice-name">
                {called ? `Called on: ${inName(e.name)}` : `Call on ${inName(e.name)}`}
                <small>{e.hint}</small>
              </span>
            </button>
          );
        })}
        {price !== undefined && (
          <button class="btn choice" disabled={maxPurchase(journey, world) === 0} onClick={onMarket}>
            <span class="choice-name">
              {journey.marketUsed ? 'Visited the market' : 'Visit the market'}
              <small>Bread for sale</small>
            </span>
            <span class="cost">
              <span>
                <BreadIcon />
                {price}
                <CoinIcon />
              </span>
            </span>
          </button>
        )}
        {price === undefined && text.market && (
          <p class="small center no-market">
            {text.market.map((t) => (
              <Rich text={t} />
            ))}
          </p>
        )}
        {maxPurchase(journey, world) === 0 && price !== undefined && left > 0 && !journey.marketUsed && (
          <p class="small center">
            {journey.coin < price ? 'You cannot afford bread here.' : 'Your bag is full.'}
          </p>
        )}
        {asking && (
          <button class="btn choice" disabled={!canAsk(journey, world)} onClick={onAsk}>
            <span class="choice-name">
              {journey.askedHere ? 'Asked about the road' : 'Ask about the road'}
              <small>Ways past {crossingInSentence(asking)}</small>
            </span>
          </button>
        )}
        <button class="btn primary" onClick={onMap}>
          Take to the road
        </button>
      </nav>
    </div>
  );
}

/** A name after "Call on": "a girl at the well", but "Marcellinus". */
function inName(name: string): string {
  return name.replace(/^(A|An|The) /, (m) => m.toLowerCase());
}
