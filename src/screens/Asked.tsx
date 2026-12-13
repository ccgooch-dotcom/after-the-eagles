// What he heard when he asked about the road: someone at the stop tells of one way through the next crossing.
import { content } from '../content/content';
import type { CrossingId } from '../game/road';
import type { Journey } from '../game/rules';
import { PriceChips, needsLine } from './Crossing';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  crossing: CrossingId;
  group?: string;
  onDone: () => void;
  onTitle: () => void;
  onSatchel: () => void;
}

export function Asked({ journey, crossing, group, onDone, onTitle, onSatchel }: Props) {
  const c = content.crossings[crossing];
  const ways = group ? c.ways.filter((w) => w.group === group) : [];
  const text = content.stops[journey.stop].ask?.text ?? [];
  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
      <article class="reading scene">
        <h2 class="scene-title">Asking about the road</h2>
        {text.map((p) => (
          <p>
            <Rich text={p} />
          </p>
        ))}
        {ways.length > 0 && (
          <div class="learned">
            <span class="choice-name">
              {group}
              <small>
                A way past {c.name.replace(/^The /, 'the ')}. {needsLine(ways)}.
              </small>
            </span>
            <PriceChips way={ways[0]} />
          </div>
        )}
      </article>
      <nav class="actions">
        <button class="btn primary" onClick={onDone}>
          Continue
        </button>
      </nav>
    </div>
  );
}
