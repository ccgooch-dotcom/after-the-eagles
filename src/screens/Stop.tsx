import { content } from '../content/content';
import { Rich } from './Rich';
import { hasActions, type Journey } from '../game/rules';
import { Status } from './Status';

interface Props {
  journey: Journey;
  /** Which arrival page (for stops told in pages). */
  page?: number;
  onPage: (page: number) => void;
  onLookAround: () => void;
  onMap: () => void;
  onTitle: () => void;
  onSatchel: () => void;
  /** At the end of the road: on to the last letters and the ending. */
  onGoOn: () => void;
}

export function Stop({ journey, page = 0, onPage, onLookAround, onMap, onTitle, onSatchel, onGoOn }: Props) {
  const text = content.stops[journey.stop];
  const canAct = hasActions(journey.stop) && !journey.finished;
  const paged = text.pages.length > 0;
  const p = Math.min(Math.max(page, 0), Math.max(text.pages.length - 1, 0));
  const current = text.pages[p];
  // A page may read differently if a letter was lost at the bridge.
  const paragraphs = current
    ? current.ifLost && journey.letters[current.ifLost.letter] === 'marne'
      ? current.ifLost.paragraphs
      : current.paragraphs
    : [];
  const lastPage = !paged || p === text.pages.length - 1;

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
      <article class="reading">
        <header class="place">
          <h2>{text.latin}</h2>
          <p class="modern">{text.modern}</p>
        </header>

        {journey.hungry && !journey.finished && p === 0 && (
          <aside class="note hungry">
            {content.messages.hungry.map((p) => (
              <p>{p}</p>
            ))}
          </aside>
        )}

        {paged ? (
          <section class="layer pages">
            {paragraphs.map((t) => (
              <p>
                <Rich text={t} />
              </p>
            ))}
          </section>
        ) : (
          <>
            <section class="layer then">
              <h3>Under Rome</h3>
              {text.underRome.map((t) => (
                <p>{t}</p>
              ))}
            </section>
            <section class="layer now">
              <h3>Now</h3>
              {text.now.map((t) => (
                <p>{t}</p>
              ))}
            </section>
          </>
        )}

      </article>

      {paged && text.pages.length > 1 && (
        <p class="page-count" aria-label={`Page ${p + 1} of ${text.pages.length}`}>
          {text.pages.map((_, i) => (
            <span class={i === p ? 'on' : ''} />
          ))}
        </p>
      )}
      <nav class={`actions${p > 0 ? ' pair' : ''}`}>
        {p > 0 && (
          <button class="btn quiet" onClick={() => onPage(p - 1)}>
            Back
          </button>
        )}
        {!lastPage ? (
          <button class="btn primary" onClick={() => onPage(p + 1)}>
            Next
          </button>
        ) : journey.finished ? (
          <button class="btn primary" onClick={onGoOn}>
            Go on
          </button>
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
