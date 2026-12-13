// Small inked icons, drawn in code.
const common = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.6,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  'aria-hidden': true,
  class: 'icon',
};

/** A day: the sun over the horizon. */
export function DayIcon() {
  return (
    <svg {...common}>
      <path d="M3 17h18" />
      <path d="M7 17a5 5 0 0 1 10 0" />
      <path d="M12 6.5v2M5.6 9.6l1.4 1.4M18.4 9.6 17 11M3.5 13.5h1.6M19 13.5h1.5" />
    </svg>
  );
}

/** Provisions: a round loaf, scored on top. */
export function BreadIcon() {
  return (
    <svg {...common}>
      <path d="M3.5 15.5c0-4.4 3.8-7.5 8.5-7.5s8.5 3.1 8.5 7.5c0 1.3-1 2-2.4 2H5.9c-1.4 0-2.4-.7-2.4-2Z" />
      <path d="M8.5 11.2l1.2 2.2M12 10.4v2.4M15.5 11.2l-1.2 2.2" />
    </svg>
  );
}

/** Coin: a worn coin with a small head on it. */
export function CoinIcon() {
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="5.6" stroke-width="0.9" />
      <path d="M10.6 14.6c-.4-1.6.1-3.4 1.4-4.2 1-.6 2-.2 2.1.8.1.8-.6 1.3-.8 2" stroke-width="1.2" />
    </svg>
  );
}

/** The satchel: a courier's bag with its flap and strap. */
export function SatchelIcon() {
  return (
    <svg {...common}>
      <path d="M8 8V6.5A2.5 2.5 0 0 1 10.5 4h3A2.5 2.5 0 0 1 16 6.5V8" />
      <path d="M4 9.5C4 8.7 4.7 8 5.5 8h13c.8 0 1.5.7 1.5 1.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <path d="M4 10.5c2.5 2.3 5 3.3 8 3.3s5.5-1 8-3.3" />
      <circle cx="12" cy="14.2" r="1.1" />
    </svg>
  );
}

/** A favour: a small sealed token. */
export function FavourIcon() {
  return (
    <svg {...common}>
      <circle cx="12" cy="11" r="6" />
      <path d="M9.5 16.2 8 21l4-1.8 4 1.8-1.5-4.8" />
      <path d="M12 8.2v5.6M9.2 11h5.6" stroke-width="1.1" />
    </svg>
  );
}

/** A letter: folded and sealed. */
export function LetterIcon() {
  return (
    <svg {...common}>
      <rect x="3.5" y="6" width="17" height="12" rx="1" />
      <path d="M3.5 6.5 12 13l8.5-6.5" />
      <circle cx="12" cy="13" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
