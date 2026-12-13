import { useEffect, useRef } from 'preact/hooks';
import type { Journey } from '../game/rules';
import { journalText } from './journalText';

export function Journal({ journey, onBack }: { journey: Journey; onBack: () => void }) {
  const end = useRef<HTMLDivElement>(null);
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
            {journey.journal.filter((e) => journalText(e)).map((e) => (
              <li>
                <span class="entry-day">Day {e.day}</span>
                <span class="entry-text">{journalText(e)}</span>
              </li>
            ))}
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
