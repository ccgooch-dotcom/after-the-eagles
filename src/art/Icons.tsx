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
