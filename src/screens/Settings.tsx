import { TEXT_SIZES, type TextSize } from '../game/settings';

interface Props {
  textSize: TextSize;
  onTextSize: (size: TextSize) => void;
  onBack: () => void;
}

export function Settings({ textSize, onTextSize, onBack }: Props) {
  return (
    <div class="screen settings">
      <article class="reading">
        <h2>Settings</h2>
        <h3>Text size</h3>
        <div class="sizes" role="radiogroup" aria-label="Text size">
          {TEXT_SIZES.map((s) => (
            <button
              class={`btn size${s.id === textSize ? ' chosen' : ''}`}
              role="radio"
              aria-checked={s.id === textSize}
              style={{ fontSize: `${s.px / 18}rem` }}
              onClick={() => onTextSize(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        {/* A sample in the game's own words, from the approved arrival at Reims. */}
        <p class="sample">A boy with a spear lets you through. He does not ask for a warrant. He would not know one.</p>
      </article>
      <nav class="actions">
        <button class="btn primary" onClick={onBack}>
          Back
        </button>
      </nav>
    </div>
  );
}
