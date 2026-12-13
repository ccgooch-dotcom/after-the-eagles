// The end of a journey cut short: his epitaph, then back to the last milestone or a new journey.
import type { Crossing } from '../game/crossings';
import { Rich } from './Rich';

interface Props {
  crossing: Crossing;
  /** The stop he would return to. */
  milestone?: string;
  onReturn: () => void;
  onNewJourney: () => void;
}

export function Epitaph({ crossing, milestone, onReturn, onNewJourney }: Props) {
  return (
    <div class="screen">
      <article class="reading epitaph">
        <p class="dm" aria-hidden="true">
          D · M
        </p>
        {(crossing.epitaph ?? []).map((p) => (
          <p>
            <Rich text={p} />
          </p>
        ))}
      </article>
      <nav class="actions">
        {milestone && (
          <>
            <button class="btn primary" onClick={onReturn}>
              Return to the last milestone
            </button>
            <p class="small center">Back to the day you reached {milestone}, with all you held then.</p>
          </>
        )}
        <button class="btn quiet" onClick={onNewJourney}>
          Begin a new journey
        </button>
      </nav>
    </div>
  );
}
