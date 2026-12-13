import { useEffect } from 'preact/hooks';
import { BreadIcon, DayIcon } from '../art/Icons';
import { RoadMap } from '../art/RoadMap';
import { content } from '../content/content';
import { START, crossingOn, findLeg, legsFrom, type Leg, type StopId } from '../game/road';
import { crossingInSentence } from './journalText';
import { HUNGER_EXTRA_DAYS, wouldBeHungry, type Journey } from '../game/rules';
import { Status } from './Status';

interface Props {
  journey: Journey;
  preview?: StopId;
  /** Set while he walks a leg: the map draws the road, then calls onArrived. */
  walking?: Leg;
  onPreview: (stop: StopId | undefined) => void;
  onSetOut: (stop: StopId) => void;
  onArrived: () => void;
  onBackToStop: () => void;
  onTitle: () => void;
  onSatchel?: () => void;
}

const WALK_MS = 1300;

export function MapScreen(props: Props) {
  const { journey, preview, walking } = props;
  const names = content.stops;
  const legs = legsFrom(journey.stop);
  const leg = preview ? findLeg(journey.stop, preview) : undefined;

  useEffect(() => {
    if (!walking) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(props.onArrived, reduce ? 200 : WALK_MS);
    return () => clearTimeout(t);
  }, [walking]);

  return (
    <div class="screen">
      <Status journey={journey} onTitle={props.onTitle} onSatchel={walking ? undefined : props.onSatchel} />
      <div class="map-wrap" onClick={walking ? props.onArrived : undefined}>
        <RoadMap
          here={walking ? walking.from : journey.stop}
          route={journey.route}
          reachable={walking ? [] : legs.map((l) => l.to)}
          selected={preview}
          walking={walking}
          names={names}
          onPick={(s) => props.onPreview(s)}
        />
      </div>

      <div class="panel">
        {walking ? (
          <p class="panel-line walking-line">
            On the road to {names[walking.to].latin}…
          </p>
        ) : leg ? (
          <LegPreview journey={journey} leg={leg} onSetOut={() => props.onSetOut(leg.to)} onBack={() => props.onPreview(undefined)} />
        ) : (
          <Choices journey={journey} legs={legs} onPick={(s) => props.onPreview(s)} onBackToStop={props.onBackToStop} />
        )}
      </div>
    </div>
  );
}

function Cost({ leg }: { leg: Leg }) {
  return (
    <span class="cost">
      <span>
        <BreadIcon />
        {leg.provisions}
      </span>
      <span>
        <DayIcon />
        {leg.days} days
      </span>
    </span>
  );
}

function Choices({ journey, legs, onPick, onBackToStop }: { journey: Journey; legs: Leg[]; onPick: (s: StopId) => void; onBackToStop: () => void }) {
  const names = content.stops;
  return (
    <>
      <p class="panel-line">
        You are at <b>{names[journey.stop].latin}</b>. Which road?
      </p>
      <div class="choices">
        {legs.map((l) => (
          <button class="btn choice" onClick={() => onPick(l.to)}>
            <span class="choice-name">
              {names[l.to].latin}
              <small>{l.road}</small>
            </span>
            <Cost leg={l} />
          </button>
        ))}
        <button class="btn quiet" onClick={onBackToStop}>
          {journey.stop === START ? 'Back to the introduction' : `Back into ${names[journey.stop].latin}`}
        </button>
      </div>
    </>
  );
}

function LegPreview({ journey, leg, onSetOut, onBack }: { journey: Journey; leg: Leg; onSetOut: () => void; onBack: () => void }) {
  const names = content.stops;
  const hungry = wouldBeHungry(journey, leg.to);
  return (
    <>
      <div class="leg">
        <p class="leg-title">
          <span>To {names[leg.to].latin}</span>
          <Cost leg={leg} />
        </p>
        <p class="leg-road">
          {leg.road.charAt(0).toUpperCase() + leg.road.slice(1)}, to {names[leg.to].modern}
        </p>
        <p class="rumour">{content.rumours.get(leg)}</p>
        {crossingOn(leg.from) && (
          <p class="crossing-ahead">{content.messages.crossingAhead.replace('{crossing}', crossingInSentence(crossingOn(leg.from)!))}</p>
        )}
        {hungry && (
          <p class="warning">
            {journey.provisions === 0 ? 'No bread' : `Only ${journey.provisions} bread`} for this road. You will arrive
            hungry: {HUNGER_EXTRA_DAYS} more days, and strength for only one thing there.
          </p>
        )}
      </div>
      <div class="choices two">
        <button class="btn" onClick={onBack}>
          Back
        </button>
        <button class="btn primary" onClick={onSetOut}>
          Set out
        </button>
      </div>
    </>
  );
}
