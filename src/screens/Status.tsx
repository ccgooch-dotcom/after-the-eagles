import { BreadIcon, CoinIcon, DayIcon } from '../art/Icons';
import type { Journey } from '../game/rules';
import { MAX_PROVISIONS } from '../game/rules';

export function Status({ journey, onTitle }: { journey: Journey; onTitle: () => void }) {
  return (
    <div class="status">
      <span class="stat" aria-label={`Day ${journey.day}`}>
        <DayIcon />
        Day {journey.day}
      </span>
      <span class={`stat${journey.provisions === 0 ? ' empty' : ''}`} aria-label={`${journey.provisions} of ${MAX_PROVISIONS} bread`}>
        <BreadIcon />
        <span>
          {journey.provisions}
          <small class="of">/{MAX_PROVISIONS}</small>
        </span>
      </span>
      <span class="stat" aria-label={`${journey.coin} coin`}>
        <CoinIcon />
        {journey.coin}
      </span>
      <button class="to-title" onClick={onTitle} aria-label="Back to the title page">
        Æ
      </button>
    </div>
  );
}
