// The end of the road: three pages put together from the journey, then a new journey or the title.
import { content } from '../content/content';
import { assembleEnding } from '../game/ending';
import type { Journey } from '../game/rules';
import { Rich } from './Rich';

interface Props {
  journey: Journey;
  page?: number;
  onPage: (page: number) => void;
  onNewJourney: () => void;
  onTitle: () => void;
}

export function Ending({ journey, page = 0, onPage, onNewJourney, onTitle }: Props) {
  const pages = assembleEnding(content.ending, content.letterStories, journey);
  const p = Math.min(Math.max(page, 0), pages.length - 1);
  const last = p === pages.length - 1;
  return (
    <div class="screen">
      <article class="reading ending">
        <p class="ornament" aria-hidden="true">
          ❧
        </p>
        {pages[p].map((t, i) => (
          <p class={last && i === pages[p].length - 1 ? 'last-line' : ''}>
            <Rich text={t} />
          </p>
        ))}
      </article>
      <p class="page-count" aria-label={`Page ${p + 1} of ${pages.length}`}>
        {pages.map((_, i) => (
          <span class={i === p ? 'on' : ''} />
        ))}
      </p>
      <nav class={`actions${p > 0 && !last ? ' pair' : ''}`}>
        {last ? (
          <>
            <button class="btn primary" onClick={onNewJourney}>
              New Journey
            </button>
            <button class="btn" onClick={onTitle}>
              Title
            </button>
            <button class="link" onClick={() => onPage(p - 1)}>
              Read the page before again
            </button>
          </>
        ) : (
          <>
            {p > 0 && (
              <button class="btn quiet" onClick={() => onPage(p - 1)}>
                Back
              </button>
            )}
            <button class="btn primary" onClick={() => onPage(p + 1)}>
              Next
            </button>
          </>
        )}
      </nav>
    </div>
  );
}
