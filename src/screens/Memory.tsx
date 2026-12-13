// A memory, met on arrival before the place itself: its pages, "How do you carry this?", then the closing.
import { BEARINGS, type Bearing } from '../game/encounters';
import type { Journey } from '../game/rules';
import type { Memory as MemoryText } from '../game/story';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  memory: MemoryText;
  page?: number;
  /** How he chose to carry it, once chosen. */
  chosen?: Bearing;
  onPage: (page: number) => void;
  onCarry: (bearing: Bearing) => void;
  onDone: () => void;
  onTitle: () => void;
}

const WORD: Record<Bearing, string> = { pride: 'With pride', shame: 'With shame', grief: 'With grief' };

export function Memory({ journey, memory, page = 0, chosen, onPage, onCarry, onDone, onTitle }: Props) {
  const p = Math.min(Math.max(page, 0), memory.pages.length - 1);
  const last = p === memory.pages.length - 1;
  const paragraphs = chosen ? memory.closings[chosen].text : memory.pages[p];

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <article class="reading memory">
        <h2 class="scene-title">{memory.title}</h2>
        {paragraphs.map((t) => (
          <p>
            <Rich text={t} />
          </p>
        ))}
      </article>
      {!chosen && memory.pages.length > 1 && (
        <p class="page-count" aria-label={`Page ${p + 1} of ${memory.pages.length}`}>
          {memory.pages.map((_, i) => (
            <span class={i === p ? 'on' : ''} />
          ))}
        </p>
      )}
      <nav class={`actions${!chosen && p > 0 && !last ? ' pair' : ''}`}>
        {chosen ? (
          <button class="btn primary" onClick={onDone}>
            Continue
          </button>
        ) : last ? (
          <>
            <div class="bearings">
              {BEARINGS.map((b) => (
                <button class="btn" onClick={() => onCarry(b)}>
                  {WORD[b]}
                </button>
              ))}
            </div>
            {p > 0 && (
              <button class="link" onClick={() => onPage(p - 1)}>
                Read the page before again
              </button>
            )}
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
