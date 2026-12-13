// An encounter: the scene, its choices with their costs shown first, then what happened.
import { BreadIcon, CoinIcon, DayIcon, FavourIcon } from '../art/Icons';
import type { Choice, Encounter } from '../game/encounters';
import { FAVOURS, favourInSentence, type FavourId } from '../game/favours';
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
}

export function Scene({ journey, encounter, chosen, pendingFavour, onChoose, onLetGo, onDone, onTitle }: Props) {
  const choice = chosen !== undefined ? encounter.choices[chosen] : undefined;

  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} />
      <article class="reading scene">
        <h2 class="scene-title">{encounter.name}</h2>
        {(choice ? choice.outcome : encounter.scene).map((p) => (
          <p>
            <Rich text={p} />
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

      <nav class="actions">
        {pendingFavour ? (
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
          encounter.choices.map((c, i) => {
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
          })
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
