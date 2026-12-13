// The map of the road, drawn as wobbly ink over watercolour washes. No image files.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { CROSSINGS, LEGS, STOPS, STOP_ORDER, type Leg, type StopId } from '../game/road';
import type { StopText } from '../content/content';

/** The drawn line of each leg. Both roads out of Reims pass the Marne picket first. */
const LEG_PATHS: Record<string, string> = {
  'soissons-reims': 'M52 40 Q110 30 172 50',
  'reims-chalons': 'M172 50 L172 88 Q208 102 236 140',
  'reims-villa': 'M172 50 L172 88 Q128 108 112 150',
  'chalons-troyes': 'M236 140 Q216 188 180 232',
  'villa-troyes': 'M112 150 Q148 184 180 232',
  'troyes-auxerre': 'M180 232 Q124 260 92 310',
  'auxerre-autun': 'M92 310 Q118 350 150 368 Q190 390 214 420',
};

export const legPath = (leg: Leg) => LEG_PATHS[`${leg.from}-${leg.to}`];

/** Where each stop's label sits, relative to the stop. */
const LABELS: Record<StopId, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  soissons: { dx: -10, dy: 20, anchor: 'start' },
  reims: { dx: 14, dy: -6, anchor: 'start' },
  chalons: { dx: 0, dy: 22, anchor: 'middle' },
  villa: { dx: -2, dy: 22, anchor: 'middle' },
  troyes: { dx: 14, dy: 4, anchor: 'start' },
  auxerre: { dx: 0, dy: 22, anchor: 'middle' },
  autun: { dx: 0, dy: 22, anchor: 'middle' },
};

interface Props {
  here: StopId;
  route: StopId[];
  reachable: StopId[];
  selected?: StopId;
  /** A leg being walked right now: its line draws itself. */
  walking?: Leg;
  names: Record<StopId, StopText>;
  onPick: (stop: StopId) => void;
}

export function RoadMap({ here, route, reachable, selected, walking, names, onPick }: Props) {
  // The map stays on screen between legs, so the courier's walk is started afresh for each one.
  const walk = useRef<SVGAnimateMotionElement>(null);
  useLayoutEffect(() => {
    if (walking) walk.current?.beginElement?.();
  }, [walking]);
  const walked = new Set<string>();
  for (let i = 1; i < route.length; i++) walked.add(`${route[i - 1]}-${route[i]}`);
  if (walking) walked.delete(`${walking.from}-${walking.to}`);
  const visited = new Set(route);

  return (
    <svg class="map" viewBox="0 0 300 460" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of the road south">
      <defs>
        <filter id="map-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2" />
        </filter>
        <filter id="map-wash" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="18" result="d" />
          <feGaussianBlur in="d" stdDeviation="2.5" />
        </filter>
      </defs>

      {/* Watercolour: plains, forests, hills, and the Burgundian lands */}
      <g filter="url(#map-wash)">
        <ellipse cx="230" cy="170" rx="70" ry="60" fill="#C49A3C" opacity="0.22" />
        <ellipse cx="60" cy="90" rx="60" ry="40" fill="#C49A3C" opacity="0.14" />
        <ellipse cx="112" cy="168" rx="46" ry="30" fill="#6B6E4A" opacity="0.26" />
        <ellipse cx="140" cy="272" rx="52" ry="24" fill="#6B6E4A" opacity="0.24" />
        <ellipse cx="170" cy="380" rx="70" ry="40" fill="#6B6E4A" opacity="0.2" />
        <path d="M-60 362 Q120 328 360 352 L360 520 L-60 520Z" fill="#A8553A" opacity="0.08" />
      </g>

      {/* Old names across the land */}
      <g class="map-region" text-anchor="middle">
        <text x="96" y="14">FRANCI</text>
        <text x="262" y="300">GALLIA</text>
        <text x="66" y="452" class="small">BURGUNDIONES</text>
      </g>

      {/* Rivers */}
      <g filter="url(#map-ink)" fill="none" stroke="#5C6F7B" stroke-linecap="round" opacity="0.75">
        <path d="M0 52 Q52 46 100 32 T220 20 T300 16" stroke-width="1.4" />
        <path d="M300 176 Q262 160 236 140 Q206 98 172 88 Q120 80 60 92 Q30 98 0 92" stroke-width="1.8" />
        <path d="M232 330 Q205 282 180 232 Q140 202 90 202 Q40 206 0 198" stroke-width="1.8" />
        <path d="M140 446 Q110 384 96 318 Q84 262 72 203" stroke-width="1.4" />
      </g>
      <g class="map-river" font-style="italic">
        <text x="40" y="86">Matrona</text>
        <text x="20" y="193">Sequana</text>
        <text x="112" y="410" transform="rotate(-62 112 410)">Icauna</text>
      </g>

      {/* Hills of the Burgundian march */}
      <g filter="url(#map-ink)" fill="none" stroke="#2E2A25" stroke-width="1" opacity="0.55" stroke-linecap="round">
        <path d="M118 352 q8 -10 16 0 M138 340 q8 -10 16 0 M162 352 q8 -10 16 0 M178 336 q8 -10 16 0 M128 384 q8 -10 16 0 M190 368 q8 -10 16 0 M234 388 q7 -9 14 0" />
        {/* small trees in the woods */}
        <path d="M70 152 l4 -8 l4 8 M82 142 l4 -8 l4 8 M140 136 l4 -8 l4 8 M126 278 l4 -8 l4 8 M148 268 l4 -8 l4 8 M160 282 l4 -8 l4 8" />
      </g>

      {/* The roads */}
      <g filter="url(#map-ink)" fill="none" stroke-linecap="round">
        {LEGS.map((leg) => {
          const key = `${leg.from}-${leg.to}`;
          const isWalked = walked.has(key);
          const isOption = leg.from === here && reachable.includes(leg.to) && !walking;
          const isSelected = isOption && leg.to === selected;
          return (
            <path
              key={key}
              d={LEG_PATHS[key]}
              class={`road${isWalked ? ' walked' : ''}${isOption ? ' option' : ''}${isSelected ? ' selected' : ''}`}
            />
          );
        })}
        {walking && <path id="walking-road" d={legPath(walking)} pathLength={1} class="road walked drawing" />}
      </g>

      {/* Crossings (they come into play in a later stage) */}
      <g class="crossing" filter="url(#map-ink)">
        {CROSSINGS.map((c) => (
          <g key={c.id} transform={`translate(${c.x} ${c.y})`}>
            <path d="M-6 -6 L6 6 M6 -6 L-6 6" />
          </g>
        ))}
      </g>

      {/* Stops */}
      {STOP_ORDER.map((id) => {
        const s = STOPS[id];
        const l = LABELS[id];
        const isHere = id === here && !walking;
        const canGo = reachable.includes(id) && !walking;
        return (
          <g key={id} class={`stop${visited.has(id) ? ' visited' : ''}${canGo ? ' reachable' : ''}${selected === id ? ' selected' : ''}`}>
            {canGo && <circle cx={s.x} cy={s.y} r="11" class="stop-halo" />}
            <circle cx={s.x} cy={s.y} r="4.5" class="stop-dot" />
            {isHere && (
              <g class="here">
                <circle cx={s.x} cy={s.y} r="9" class="here-ring" />
                <circle cx={s.x} cy={s.y} r="5.5" class="here-dot" />
              </g>
            )}
            <text x={s.x + l.dx} y={s.y + l.dy} text-anchor={l.anchor} class="stop-latin">
              {names[id].latin}
            </text>
            <text x={s.x + l.dx} y={s.y + l.dy + 10} text-anchor={l.anchor} class="stop-modern">
              {names[id].modern}
            </text>
            {canGo && (
              <circle
                cx={s.x}
                cy={s.y}
                r="24"
                class="hit"
                role="button"
                aria-label={`Look at the road to ${names[id].latin}`}
                onClick={() => onPick(id)}
              />
            )}
          </g>
        );
      })}
      {/* The courier, walking the road as it is drawn */}
      {walking && (
        <g class="traveller" aria-hidden="true">
          <circle r="9" class="here-ring" />
          <circle r="5.5" class="here-dot" />
          <animateMotion
            ref={walk}
            begin="indefinite"
            dur="1.2s"
            fill="freeze"
            calcMode="spline"
            keyPoints="0;1"
            keyTimes="0;1"
            keySplines="0.42 0 0.58 1"
          >
            <mpath href="#walking-road" />
          </animateMotion>
        </g>
      )}

    </svg>
  );
}
