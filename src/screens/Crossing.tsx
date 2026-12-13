// A crossing: the obstacle, the ways through he knows of, and then the way he chose,
// played one piece at a time so he can watch his preparation land.
import { BreadIcon, CoinIcon, DayIcon, FavourIcon, LetterIcon } from '../art/Icons';
import { LETTER_TEXT } from '../content/content';
import type { Crossing as CrossingText, LetterId, Need, Way } from '../game/crossings';
import { FAVOURS, favourInSentence } from '../game/favours';
import { carriedLetters, isDeadly, wayOptions, type Journey } from '../game/rules';
import { fillLetter } from './journalText';
import { Rich } from './Rich';
import { Status } from './Status';

interface Props {
  journey: Journey;
  crossing: CrossingText;
  way?: Way;
  letter?: LetterId;
  confirmed?: boolean;
  beat?: number;
  onPick: (way: Way) => void;
  onLetter: (letter: LetterId) => void;
  onConfirm: () => void;
  /** Back to the list of ways (before anything is given). */
  onReconsider: () => void;
  onBeat: (beat: number) => void;
  onDone: () => void;
  onBackToMap: () => void;
  onTitle: () => void;
  onSatchel: () => void;
}

export function Crossing(props: Props) {
  const { journey, crossing, way, letter } = props;
  const status = <Status journey={journey} onTitle={props.onTitle} onSatchel={way ? undefined : props.onSatchel} />;

  if (!way) return <ChooseWay {...props} status={status} />;

  if (way.price.letter && !letter) {
    return (
      <div class="screen">
        {status}
        <article class="reading scene">
          <h2 class="scene-title">{way.label}</h2>
          <p>Which letter will you give up?</p>
        </article>
        <nav class="actions">
          {carriedLetters(journey).map((l) => (
            <button class="btn choice" onClick={() => props.onLetter(l)}>
              <span class="choice-name">
                <span class="with-icon">
                  <LetterIcon /> {LETTER_TEXT[l].title}
                </span>
                <small>{LETTER_TEXT[l].text}</small>
              </span>
            </button>
          ))}
          <button class="btn quiet" onClick={props.onReconsider}>
            Choose another way
          </button>
        </nav>
      </div>
    );
  }

  if (way.deadlyUnless && !props.confirmed) {
    return (
      <div class="screen">
        {status}
        <article class="reading scene">
          <h2 class="scene-title">{way.label}</h2>
          {(crossing.confirm ?? []).map((p) => (
            <p>
              <Rich text={p} />
            </p>
          ))}
        </article>
        <nav class="actions">
          <button class="btn danger" onClick={props.onConfirm}>
            Show the warrant
          </button>
          <button class="btn primary" onClick={props.onReconsider}>
            Think again
          </button>
        </nav>
      </div>
    );
  }

  // The resolution: one beat for each thing the way needs, then what happens.
  const beat = Math.min(props.beat ?? 0, way.needs.length);
  const done = beat === way.needs.length;
  const deadly = isDeadly(journey, way);
  const called = letter ? LETTER_TEXT[letter].called : '';
  const ending = way.deadlyUnless && !deadly ? (crossing.spared ?? []) : way.result;
  const paragraphs = [...way.beats.slice(0, beat + 1), ...(done ? ending : [])];

  return (
    <div class="screen">
      {status}
      <article class="reading scene resolution">
        <h2 class="scene-title">{way.label}</h2>
        {way.needs.length > 0 && (
          <div class="slots" aria-label="What this way needs">
            {way.needs.map((n, i) => (
              <span class={`slot${i <= beat ? ' filled' : ''}`} key={i}>
                {i <= beat && (
                  <span class="token">
                    <NeedIcon need={n} />
                    <span>{needName(n)}</span>
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
        {paragraphs.map((p, i) => (
          <p class="beat" key={i}>
            <Rich text={fillLetter(p, called)} />
          </p>
        ))}
        {done && !deadly && <Changes journey={journey} way={way} letter={letter} />}
      </article>
      <nav class="actions">
        {!done ? (
          <button class="btn primary" onClick={() => props.onBeat(beat + 1)}>
            Go on
          </button>
        ) : (
          <button class="btn primary" onClick={props.onDone}>
            {deadly ? 'Go on' : 'Walk on'}
          </button>
        )}
      </nav>
    </div>
  );
}

function ChooseWay(props: Props & { status: preact.JSX.Element }) {
  const { journey, crossing } = props;
  const options = wayOptions(journey, crossing);
  return (
    <div class="screen">
      {props.status}
      <article class="reading scene">
        <h2 class="scene-title">{crossing.name}</h2>
        {crossing.scene.map((p) => (
          <p>
            <Rich text={p} />
          </p>
        ))}
        <p class="small ways-heading">The ways through that you know of:</p>
        <div class="ways">
          {options.map((o) => {
            const shown = o.use ?? o.ways[0];
            return (
              <button class="btn choice" disabled={!o.use} onClick={() => o.use && props.onPick(o.use)}>
                <span class="choice-name">
                  {o.group}
                  {o.blocked ? <small class="reason">{o.blocked}</small> : <small>{needsLine([o.use ?? o.ways[0]])}</small>}
                </span>
                <PriceChips way={shown} />
              </button>
            );
          })}
        </div>
      </article>
      <nav class="actions">
        <button class="btn quiet" onClick={props.onBackToMap}>
          Back to the map
        </button>
      </nav>
    </div>
  );
}

export function needName(n: Need): string {
  return 'favour' in n ? FAVOURS[n.favour].name : `${n.coin} coin`;
}

function NeedIcon({ need }: { need: Need }) {
  return 'favour' in need ? <FavourIcon /> : <CoinIcon />;
}

/** "With the Bishop's Seal", "With 4 coin", "With a Debt Owed, or a Soldier's Word". */
export function needsLine(ways: Way[]): string {
  const sets = ways.map((w) => w.needs.map((n) => ('favour' in n ? favourInSentence(n.favour) : `${n.coin} coin`)).join(' and ')).filter(Boolean);
  if (!sets.length) return 'Open to anyone';
  return `With ${sets.join(', or ')}`;
}

/** What a way will cost, shown before it is taken. */
export function PriceChips({ way }: { way: Way }) {
  const { days, bread, coin, saved, letter } = way.price;
  if (!days && !bread && !coin && !saved && !letter) return null;
  return (
    <span class="cost">
      {bread > 0 && (
        <span>
          <BreadIcon />
          {bread}
        </span>
      )}
      {coin > 0 && (
        <span>
          <CoinIcon />
          {coin}
        </span>
      )}
      {days > 0 && (
        <span>
          <DayIcon />
          {days} {days === 1 ? 'day' : 'days'}
        </span>
      )}
      {saved > 0 && (
        <span>
          <DayIcon />
          {saved} {saved === 1 ? 'day' : 'days'} saved
        </span>
      )}
      {letter && (
        <span>
          <LetterIcon />a letter
        </span>
      )}
    </span>
  );
}

/** What going through cost him, shown with the outcome. A price larger than he holds takes what he has. */
function Changes({ journey, way, letter }: { journey: Journey; way: Way; letter?: LetterId }) {
  const lines: string[] = [];
  const needCoin = way.needs.reduce((s, n) => s + ('coin' in n ? n.coin : 0), 0);
  const coin = needCoin + Math.min(way.price.coin, journey.coin - needCoin);
  const bread = Math.min(way.price.bread, journey.provisions);
  if (bread) lines.push(`−${bread} bread`);
  if (coin) lines.push(`−${coin} coin`);
  if (way.price.days) lines.push(`${way.price.days} ${way.price.days === 1 ? 'day' : 'days'} lost`);
  if (way.price.saved) lines.push(`${way.price.saved} ${way.price.saved === 1 ? 'day' : 'days'} saved`);
  if (letter) lines.push(`Gave up ${LETTER_TEXT[letter].called}`);
  for (const n of way.needs) {
    if (!('favour' in n)) continue;
    if (n.favour === 'warrant') {
      if (way.deadlyUnless) lines.push('The Old Warrant burned');
    } else {
      lines.push(`Spent ${FAVOURS[n.favour].name}`);
    }
  }
  if (!lines.length) return null;
  return (
    <p class="changes">
      {lines.map((l) => (
        <span>{l}</span>
      ))}
    </p>
  );
}
