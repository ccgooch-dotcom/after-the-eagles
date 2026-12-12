// The title-screen picture: a road winding south through hills, drawn with
// slightly wobbly ink lines over soft watercolour washes. No image files.

export function RoadVignette() {
  return (
    <svg class="vignette" viewBox="0 0 360 200" role="img" aria-label="A Roman road winding south through low hills">
      <defs>
        {/* Makes ink lines waver as if drawn by hand */}
        <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
        </filter>
        {/* Soft, bleeding edges for watercolour washes */}
        <filter id="wash" x="-20%" y="-40%" width="140%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="14" result="d" />
          <feGaussianBlur in="d" stdDeviation="1.6" />
        </filter>
        {/* Fades the picture out at its edges so it sits on the page */}
        <radialGradient id="fade" cx="50%" cy="50%" r="50%" gradientTransform="translate(0 0.02) scale(1 0.96)">
          <stop offset="0.5" stop-color="#fff" />
          <stop offset="1" stop-color="#000" />
        </radialGradient>
        <mask id="edge">
          <rect width="360" height="200" fill="url(#fade)" />
        </mask>
      </defs>

      <g mask="url(#edge)">
        <g filter="url(#wash)">
          <path d="M-10 92 Q60 60 130 82 T260 70 T380 84 L380 130 L-10 130Z" fill="#5C6F7B" opacity="0.22" />
          <path d="M-10 112 Q70 84 150 104 T300 96 T380 106 L380 160 L-10 160Z" fill="#6B6E4A" opacity="0.32" />
          <path d="M-10 140 Q90 118 180 136 T380 130 L380 210 L-10 210Z" fill="#C49A3C" opacity="0.30" />
          <circle cx="268" cy="52" r="20" fill="#C49A3C" opacity="0.28" />
        </g>

        <g filter="url(#ink)" fill="none" stroke="#2E2A25" stroke-linecap="round">
          {/* hill lines */}
          <path d="M8 94 Q60 66 128 84 T258 72 T352 82" stroke-width="1" opacity="0.55" />
          <path d="M8 114 Q72 88 150 106 T300 98 T352 104" stroke-width="1" opacity="0.6" />
          {/* the road, two edges converging toward the horizon */}
          <path d="M120 200 C150 170 210 150 190 126 S168 100 186 86" stroke-width="1.6" />
          <path d="M200 200 C214 172 236 152 210 126 S184 100 192 86" stroke-width="1.6" />
          {/* paving joints */}
          <path d="M150 178 L210 180 M170 154 L218 156 M182 136 L208 137 M180 116 L196 116" stroke-width="0.8" opacity="0.6" />
          {/* milestones beside the road */}
          <path d="M104 186 L104 168 Q109 162 114 168 L114 186" stroke-width="1.3" />
          <path d="M228 140 L228 130 Q231 126 234 130 L234 140" stroke-width="1.1" />
          <path d="M200 108 L200 102 Q202 100 204 102 L204 108" stroke-width="0.9" />
          {/* a cypress and a broken column */}
          <path d="M62 132 Q58 112 64 96 Q70 112 66 132 Z M64 132 L64 138" stroke-width="1" />
          <path d="M290 128 L290 104 L294 100 L298 106 L298 128 M286 128 L302 128" stroke-width="1.1" />
          {/* birds, very small, flying south */}
          <path d="M140 46 q4 -3 7 0 q3 -3 7 0 M160 38 q3 -2 5 0 q2 -2 5 0" stroke-width="0.9" />
        </g>
      </g>
    </svg>
  );
}
