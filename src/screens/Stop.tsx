import { content } from '../content/content';
import { daysOnRoad, hasActions, type Journey } from '../game/rules';
import { Status } from './Status';

interface Props {
  journey: Journey;
  onLookAround: () => void;
  onMap: () => void;
  onTitle: () => void;
  onSatchel: () => void;
  onNewJourney: () => void;
}

export function Stop({ journey, onLookAround, onMap, onTitle, onSatchel, onNewJourney }: Props) {
  const text = content.stops[journey.stop];
  const canAct = hasActions(journey.stop) && !journey.finished;

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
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
        ) : canAct ? (
          <button class="btn primary" onClick={onLookAround}>
            Look around
          </button>
        ) : (
          <button class="btn primary" onClick={onMap}>
            Look at the map
          </button>
        )}
      </nav>
    </div>
  );
}
