// A round button pressed in terracotta wax, like the seal on a letter.
import type { ComponentChildren } from 'preact';

// A slightly uneven circle, so the wax looks pressed by hand.
function wobblyCircle(cx: number, cy: number, r: number, wobble: number, points = 90): string {
  let d = '';
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rr = r + Math.sin(a * 5) * wobble + Math.sin(a * 11 + 1.3) * wobble * 0.6 + Math.sin(a * 3 + 0.4) * wobble * 0.5;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)} `;
  }
  return d + 'Z';
}

const OUTER = wobblyCircle(100, 100, 88, 3.2);
const SHADOW = wobblyCircle(101, 105, 88, 3.2);
const RIM = wobblyCircle(100, 100, 74, 1.2);

export function WaxSealButton({ onClick, children }: { onClick: () => void; children: ComponentChildren }) {
  return (
    <button class="seal" onClick={onClick}>
      <svg class="seal-wax" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <radialGradient id="wax-body" cx="38%" cy="32%" r="75%">
            <stop offset="0" stop-color="#C26A4B" />
            <stop offset="0.55" stop-color="#A8553A" />
            <stop offset="1" stop-color="#7A3824" />
          </radialGradient>
          <radialGradient id="wax-well" cx="50%" cy="50%" r="50%">
            <stop offset="0.8" stop-color="#A8553A" stop-opacity="0" />
            <stop offset="1" stop-color="#6E3120" stop-opacity="0.45" />
          </radialGradient>
          {/* fine surface grain in the wax */}
          <filter id="wax-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="5" />
            <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0.12 0" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
        </defs>
        <path d={SHADOW} fill="#2E2A25" opacity="0.22" />
        <path d={OUTER} fill="url(#wax-body)" />
        <path d={OUTER} fill="#000" filter="url(#wax-grain)" />
        {/* the pressed hollow where the stamp went in */}
        <path d={RIM} fill="url(#wax-well)" />
        <path d={RIM} fill="none" stroke="#6E3120" stroke-opacity="0.55" stroke-width="2.2" transform="translate(0 1.2)" />
        <path d={RIM} fill="none" stroke="#E9DFC7" stroke-opacity="0.35" stroke-width="1.4" />
        {/* a soft shine on the raised edge */}
        <path d="M40 66 Q58 32 100 24" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="5" stroke-linecap="round" />
      </svg>
      <span class="seal-label">{children}</span>
    </button>
  );
}
