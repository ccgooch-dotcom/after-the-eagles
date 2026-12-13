// What he heard when he asked about the road: one way through the next crossing, and any warning.
import { content } from '../content/content';
import type { CrossingId } from '../game/road';
import type { Journey } from '../game/rules';
import { PriceChips, needsLine } from './Crossing';
import { crossingInSentence } from './journalText';
import { Status } from './Status';

interface Props {
  journey: Journey;
  crossing: CrossingId;
  group?: string;
  warned: boolean;
  onDone: () => void;
  onTitle: () => void;
  onSatchel: () => void;
}

export function Asked({ journey, crossing, group, warned, onDone, onTitle, onSatchel }: Props) {
  const c = content.crossings[crossing];
  const ways = group ? c.ways.filter((w) => w.group === group) : [];
  return (
    <div class="screen">
      <Status journey={journey} onTitle={onTitle} onSatchel={onSatchel} />
      <article class="reading scene">
        <h2 class="scene-title">{c.name}</h2>
        {ways.length > 0 ? (
          <>
            <p>{ways[0].learn}</p>
            <div class="learned">
              <span class="choice-name">
                {group}
                <small>{needsLine(ways)}</small>
              </span>
              <PriceChips way={ways[0]} />
            </div>
          </>
        ) : (
          <p>{content.messages.askNothing.replace('{crossing}', crossingInSentence(crossing))}</p>
        )}
        {warned && c.warning && (
          <aside class="note danger-note">
            <p>{c.warning}</p>
          </aside>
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
