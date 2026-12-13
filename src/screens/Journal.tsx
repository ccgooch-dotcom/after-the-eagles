import { useEffect, useRef } from 'preact/hooks';
import type { Journey } from '../game/rules';
import { journalPlaces, journalText } from './journalText';

export function Journal({ journey, onBack }: { journey: Journey; onBack: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  const places = journalPlaces(journey.journal);
  // Open at the newest entry, which is last.
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), []);

  return (
    <div class="screen">
      <article class="reading journal">
        <header class="place">
          <h2>Journal</h2>
          <p class="modern">Kept on the road south</p>
        </header>
        {journey.journal.length === 0 ? (
          <p class="center small">Nothing written yet.</p>
        ) : (
          <ol class="entries">
            {journey.journal.map((e, i) => {
              const text = journalText(e);
              if (!text) return null;
              // A courier's register: the day and the place, then one plain line.
              return (
                <li>
                  <span class="entry-day">
                    Day {e.day}. {places[i]}.
                  </span>{' '}
                  <span class="entry-text">{text}</span>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={end} />
      </article>
      <nav class="actions">
        <button class="btn quiet" onClick={onBack}>
          Back to the satchel
        </button>
      </nav>
    </div>
  );
}
