import { RoadVignette } from '../art/RoadVignette';
import { WaxSealButton } from '../art/WaxSeal';

interface Props {
  canContinue: boolean;
  onContinue: () => void;
  onNewJourney: () => void;
  onSettings: () => void;
}

export function Title({ canContinue, onContinue, onNewJourney, onSettings }: Props) {
  return (
    <div class="screen title">
      <header class="title-top">
        <p class="eyebrow">Gallia · Anno CDLXXXVI</p>
        <h1>After the Eagles</h1>
        <p class="rule" aria-hidden="true">
          <span />
          ❧
          <span />
        </p>
        <RoadVignette />
        <p class="lede">
          Soissons has fallen. The last courier of the imperial post takes the south road, with letters for a
          world that has no emperor to send them.
        </p>
      </header>

      <nav class="actions">
        {canContinue ? (
          <>
            <WaxSealButton onClick={onContinue}>Continue</WaxSealButton>
            <button class="btn quiet" onClick={onNewJourney}>
              New Journey
            </button>
          </>
        ) : (
          <WaxSealButton onClick={onNewJourney}>
            New
            <br />
            Journey
          </WaxSealButton>
        )}
        <button class="link" onClick={onSettings}>
          Settings
        </button>
      </nav>
    </div>
  );
}
