import { content } from '../content/content';
import { daysOnRoad, type Journey } from '../game/rules';
import { START } from '../game/road';
import { Status } from './Status';

interface Props {
  journey: Journey;
  onMap: () => void;
  onTitle: () => void;
  onNewJourney: () => void;
}

export function Stop({ journey, onMap, onTitle, onNewJourney }: Props) {
  const text = content.stops[journey.stop];
  const atStart = journey.stop === START;

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <article class="reading">
        <header class="place">
          <h2>{text.latin}</h2>
          <p class="modern">{text.modern}</p>
        </header>

        {journey.hungry && !journey.finished && (
          <aside class="note hungry">
            {content.messages.hungry.map((p) => (
              <p>{p}</p>
            ))}
          </aside>
        )}

        <section class="layer then">
          <h3>Under Rome</h3>
          {text.underRome.map((p) => (
            <p>{p}</p>
          ))}
        </section>
        <section class="layer now">
          <h3>Now</h3>
          {text.now.map((p) => (
            <p>{p}</p>
          ))}
        </section>

        {journey.finished && (
          <section class="layer end">
            <p class="ornament" aria-hidden="true">
              ❧
            </p>
            {content.messages.roadSoFar.map((p) => (
              <p>{p.replace('{days}', String(daysOnRoad(journey)))}</p>
            ))}
          </section>
        )}
      </article>

      <nav class="actions">
        {journey.finished ? (
          <>
            <button class="btn primary" onClick={onNewJourney}>
              New Journey
            </button>
            <button class="btn" onClick={onTitle}>
              Title
            </button>
          </>
        ) : (
          <button class="btn primary" onClick={onMap}>
            {atStart ? 'Take the south road' : 'Look at the map'}
          </button>
        )}
      </nav>
    </div>
  );
}
