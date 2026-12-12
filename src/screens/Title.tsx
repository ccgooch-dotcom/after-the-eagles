import { RoadVignette } from '../art/RoadVignette';
import { WaxSealButton } from '../art/WaxSeal';

export function Title({ onNewJourney }: { onNewJourney: () => void }) {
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
        <WaxSealButton onClick={onNewJourney}>
          New
          <br />
          Journey
        </WaxSealButton>
      </nav>
    </div>
  );
}
