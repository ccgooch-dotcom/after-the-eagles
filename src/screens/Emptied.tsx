// At Autun: the satchel turned out on the table, and the fourth letter found under the lining.
// If the will was lost on the road, its passage comes first.
import { Rich } from './Rich';
import { Status } from './Status';
import type { Journey } from '../game/rules';

interface Props {
  journey: Journey;
  pages: string[][];
  page?: number;
  onPage: (page: number) => void;
  onDone: () => void;
  onTitle: () => void;
}

export function Emptied({ journey, pages, page = 0, onPage, onDone, onTitle }: Props) {
  const p = Math.min(Math.max(page, 0), pages.length - 1);
  const last = p === pages.length - 1;
  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <article class="reading scene">
        <p class="ornament" aria-hidden="true">
          ❧
        </p>
        {pages[p].map((t) => (
          <p>
            <Rich text={t} />
          </p>
        ))}
      </article>
      <p class="page-count" aria-label={`Page ${p + 1} of ${pages.length}`}>
        {pages.map((_, i) => (
          <span class={i === p ? 'on' : ''} />
        ))}
      </p>
      <nav class={`actions${p > 0 ? ' pair' : ''}`}>
        {p > 0 && (
          <button class="btn quiet" onClick={() => onPage(p - 1)}>
            Back
          </button>
        )}
        <button class="btn primary" onClick={() => (last ? onDone() : onPage(p + 1))}>
          {last ? 'Go on' : 'Next'}
        </button>
      </nav>
    </div>
  );
}
