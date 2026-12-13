import { BreadIcon, CoinIcon, DayIcon, SatchelIcon } from '../art/Icons';
import type { Journey } from '../game/rules';
import { MAX_PROVISIONS } from '../game/rules';

interface Props {
  journey: Journey;
  onTitle: () => void;
  /** Leave out where the satchel cannot be opened (for example while walking). */
  onSatchel?: () => void;
}

export function Status({ journey, onTitle, onSatchel }: Props) {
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
      <span class="status-buttons">
        {onSatchel && (
          <button class="to-satchel" onClick={onSatchel} aria-label="Open the satchel">
            <SatchelIcon />
          </button>
        )}
        <button class="to-title" onClick={onTitle} aria-label="Back to the title page">
          Æ
        </button>
      </span>
    </div>
  );
}
