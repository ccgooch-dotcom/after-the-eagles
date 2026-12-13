import { content } from '../content/content';
import { Rich } from './Rich';

interface Props {
  page: number;
  onPage: (page: number) => void;
  onDone: () => void;
}

export function Intro({ page, onPage, onDone }: Props) {
  const pages = content.intro;
  const p = Math.min(Math.max(page, 0), pages.length - 1);
  const current = pages[p];
  const last = p === pages.length - 1;

  return (
    <div class="screen">
      <article class="reading intro">
        {current.title ? <h2 class="intro-title">{current.title}</h2> : <p class="ornament" aria-hidden="true">❧</p>}
        {current.paragraphs.map((t) => (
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
          {current.button ?? 'Next'}
        </button>
      </nav>
    </div>
  );
}
