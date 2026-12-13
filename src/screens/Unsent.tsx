// At Autun: his own letter, to his son. The last choice of the journey.
import { content } from '../content/content';
import type { Journey } from '../game/rules';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  onChoose: (label: string) => void;
  onDone: () => void;
  onTitle: () => void;
  onSatchel: () => void;
}

export function Unsent({ journey, onChoose, onDone, onTitle, onSatchel }: Props) {
  const text = content.ending;
  const chosen = text.ownChoices.find((c) => c.label === journey.unsent);
  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
      <article class="reading scene">
        <h2 class="scene-title">{content.letters[3]?.title ?? 'Your own letter'}</h2>
        {(chosen ? chosen.outcome : text.ownLetter).map((p) => (
          <p>
            <Rich text={p} />
          </p>
        ))}
      </article>
      <nav class="actions">
        {chosen ? (
          <button class="btn primary" onClick={onDone}>
            Continue
          </button>
        ) : (
          text.ownChoices.map((c) => (
            <button class="btn choice" onClick={() => onChoose(c.label)}>
              <span class="choice-name">{c.label}</span>
            </button>
          ))
        )}
      </nav>
    </div>
  );
}
