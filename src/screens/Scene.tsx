// An encounter: the scene, its choices with their costs shown first, then what happened.
import { BreadIcon, CoinIcon, DayIcon, FavourIcon } from '../art/Icons';
import type { Choice, Encounter } from '../game/encounters';
import { FAVOURS, favourInSentence, type FavourId } from '../game/favours';
import { passage } from '../game/conditions';
import { isVisible, whyNot, type Journey } from '../game/rules';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  encounter: Encounter;
  /** Set once he has chosen. */
  chosen?: number;
  pendingFavour?: FavourId;
  onChoose: (index: number) => void;
  onLetGo: (favour: FavourId) => void;
  onDone: () => void;
  onTitle: () => void;
  /** A scene told in pages (a letter's delivery): the choices come under the last page. */
  pages?: string[][];
  page?: number;
  onPage?: (page: number) => void;
}

export function Scene({ journey, encounter, chosen, pendingFavour, onChoose, onLetGo, onDone, onTitle, pages, page = 0, onPage }: Props) {
  const choice = chosen !== undefined ? encounter.choices[chosen] : undefined;
  const p = pages ? Math.min(Math.max(page, 0), pages.length - 1) : 0;
  const lastPage = !pages || p === pages.length - 1;
  const scene = pages ? pages[p] : encounter.scene;

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <article class="reading scene">
        <h2 class="scene-title">{encounter.name}</h2>
        {passage(journey, choice ? choice.outcome : scene).map((t) => (
          <p>
            <Rich text={t} />
          </p>
        ))}
        {choice && !pendingFavour && <Changes choice={choice} journey={journey} />}
        {pendingFavour && (
          <aside class="note">
            <p>
              You can carry only four favours. To keep {favourInSentence(pendingFavour)}, let another go, or let this
              one go instead.
            </p>
          </aside>
        )}
      </article>

      {!choice && pages && pages.length > 1 && (
        <p class="page-count" aria-label={`Page ${p + 1} of ${pages.length}`}>
          {pages.map((_, i) => (
            <span class={i === p ? 'on' : ''} />
          ))}
        </p>
      )}
      <nav class={`actions${!choice && !lastPage && p > 0 ? ' pair' : ''}`}>
        {!choice && !lastPage ? (
          <>
            {p > 0 && (
              <button class="btn quiet" onClick={() => onPage?.(p - 1)}>
                Back
              </button>
            )}
            <button class="btn primary" onClick={() => onPage?.(p + 1)}>
              Next
            </button>
          </>
        ) : pendingFavour ? (
          [...journey.favours, pendingFavour]
            .filter((f) => f !== 'warrant')
            .map((f) => (
              <button class="btn choice" onClick={() => onLetGo(f)}>
                <span class="choice-name">
                  Let go of {favourInSentence(f)}
                  {f === pendingFavour && <small>the one just offered</small>}
                </span>
              </button>
            ))
        ) : choice ? (
          <button class="btn primary" onClick={onDone}>
            Continue
          </button>
        ) : (
          [
            ...encounter.choices.map((c, i) => {
            if (!isVisible(journey, c)) return null;
            const reason = whyNot(journey, c);
            return (
              <button class="btn choice" disabled={!!reason} onClick={() => onChoose(i)}>
                <span class="choice-name">
                  {c.label}
                  {c.requires.length > 0 && <small>With {c.requires.map(favourInSentence).join(' and ')}</small>}
                  {reason && <small class="reason">{reason}</small>}
                </span>
                <CostChips choice={c} />
              </button>
            );
          }),
            ...(pages && p > 0
              ? [
                  <button class="link" onClick={() => onPage?.(p - 1)}>
                    Read the page before again
                  </button>,
                ]
              : []),
          ]
        )}
      </nav>
    </div>
  );
}

/** The known cost of a choice, shown before it is taken. */
function CostChips({ choice }: { choice: Choice }) {
  const { bread, coin, days } = choice.cost;
  if (!bread && !coin && !days && !choice.costFavour) return null;
  return (
    <span class="cost">
      {bread > 0 && (
        <span>
          <BreadIcon />
          {bread}
        </span>
      )}
      {coin > 0 && (
        <span>
          <CoinIcon />
          {coin}
        </span>
      )}
      {days > 0 && (
        <span>
          <DayIcon />
          {days} {days === 1 ? 'day' : 'days'}
        </span>
      )}
      {choice.costFavour && (
        <span>
          <FavourIcon />
          {FAVOURS[choice.costFavour].name}
        </span>
      )}
    </span>
  );
}

/** What the choice changed, shown with the outcome. */
function Changes({ choice, journey }: { choice: Choice; journey: Journey }) {
  const lines: string[] = [];
  const bread = choice.gain.bread - choice.cost.bread;
  const coin = choice.gain.coin - choice.cost.coin;
  if (bread) lines.push(`${bread > 0 ? '+' : '−'}${Math.abs(bread)} bread`);
  if (coin) lines.push(`${coin > 0 ? '+' : '−'}${Math.abs(coin)} coin`);
  if (choice.cost.days) lines.push(`${choice.cost.days} ${choice.cost.days === 1 ? 'day' : 'days'} passed`);
  if (choice.costFavour) lines.push(`Gave up ${FAVOURS[choice.costFavour].name}`);
  if (choice.gain.favour && journey.favours.includes(choice.gain.favour)) lines.push(`Favour: ${FAVOURS[choice.gain.favour].name}`);
  if (!lines.length) return null;
  return (
    <p class="changes">
      {lines.map((l) => (
        <span>{l}</span>
      ))}
    </p>
  );
}
