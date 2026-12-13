import { useState } from 'preact/hooks';
import { BreadIcon, CoinIcon } from '../art/Icons';
import { content, world } from '../content/content';
import { breadPrice, MAX_PROVISIONS, maxPurchase, type Journey } from '../game/rules';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  onBuy: (loaves: number) => void;
  onLeave: () => void;
  onTitle: () => void;
}

export function Market({ journey, onBuy, onLeave, onTitle }: Props) {
  const price = breadPrice(world, journey.stop) ?? 1;
  const most = maxPurchase(journey, world);
  const [n, setN] = useState(Math.min(1, most));

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <div class="reading market">
        <header class="place">
          <h2>The market</h2>
          <p class="modern">{content.stops[journey.stop].latin}</p>
        </header>
        {content.stops[journey.stop].market?.map((t) => (
          <p class="market-line">
            <Rich text={t} />
          </p>
        ))}
        <p class="center">
          Bread at {price} {price === 1 ? 'coin' : 'coins'} a loaf. You can carry {MAX_PROVISIONS}.
        </p>
        <div class="stepper" role="group" aria-label="How many loaves">
          <button class="btn step" disabled={n <= 1} onClick={() => setN(n - 1)} aria-label="One fewer">
            −
          </button>
          <span class="count">
            <BreadIcon />
            {n}
          </span>
          <button class="btn step" disabled={n >= most} onClick={() => setN(n + 1)} aria-label="One more">
            +
          </button>
        </div>
        <p class="center small">
          You would have {journey.provisions + n} bread and {journey.coin - n * price} coin.
        </p>
      </div>
      <nav class="actions pair">
        <button class="btn quiet" onClick={onLeave}>
          Leave
        </button>
        <button class="btn primary" disabled={n < 1} onClick={() => onBuy(n)}>
          Buy {n} for {n * price}
          <CoinIcon />
        </button>
      </nav>
    </div>
  );
}
