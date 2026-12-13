// A crossing: the obstacle, the ways through he knows of, and then the way he chose,
// played one piece at a time so he can watch his preparation land.
import { BreadIcon, CoinIcon, DayIcon, FavourIcon, LetterIcon } from '../art/Icons';
import { LETTER_TEXT } from '../content/content';
import type { Crossing as CrossingText, LetterId, Need, Way } from '../game/crossings';
import { FAVOURS, favourInSentence } from '../game/favours';
import { carriedLetters, guideTurnsBack, isDeadly, wayOptions, type Journey } from '../game/rules';
import { passage } from '../game/conditions';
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
  /** Which page of the scene, before a way is chosen. */
  page?: number;
  onPage: (page: number) => void;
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
          <h2 class="scene-title">{way.group}</h2>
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
          <h2 class="scene-title">{way.group}</h2>
          {(crossing.confirm ?? []).map((p) => (
            <p>
              <Rich text={p} />
            </p>
          ))}
        </article>
        <nav class="actions">
          <button class="btn danger" onClick={props.onConfirm}>
            I am certain
          </button>
          <button class="btn primary" onClick={props.onReconsider}>
            Step back
          </button>
        </nav>
      </div>
    );
  }

  // The resolution: one beat for each thing the way needs (when the text gives each its own paragraph),
  // then what happens. Otherwise everything settles at once with the whole passage.
  const steps = way.beats.length;
  const beat = Math.min(props.beat ?? 0, steps);
  const done = beat === steps;
  const deadly = isDeadly(journey, way);
  const called = letter ? LETTER_TEXT[letter].called : '';
  const ending = way.deadlyUnless
    ? deadly
      ? (crossing.notSpared ?? [])
      : (crossing.spared ?? [])
    : letter
      ? (crossing.ifGiven?.[letter] ?? [])
      : [];
  // Cotta goes no farther than the Marne: if he was not needed, he turns back here.
  const parting = !deadly && guideTurnsBack(journey, crossing.id, way) ? (crossing.parting ?? []) : [];
  const paragraphs = passage(journey, [...way.beats.slice(0, beat + 1), ...(done ? [...way.result, ...ending, ...parting] : [])]);

  return (
    <div class="screen">
      {status}
      <article class="reading scene resolution">
        <h2 class="scene-title">{way.group}</h2>
        {way.needs.length > 0 && (
          <div class="slots" aria-label="What this way needs">
            {way.needs.map((n, i) => (
              <span class={`slot${!steps || i <= beat ? ' filled' : ''}`} key={i}>
                {(!steps || i <= beat) && (
                  <span class="token" style={steps ? undefined : { animationDelay: `${i * 450}ms` }}>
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
  const page = Math.min(Math.max(props.page ?? 0, 0), crossing.pages.length - 1);
  const last = page === crossing.pages.length - 1;
  const text = (
    <>
      <h2 class="scene-title">{crossing.name}</h2>
      {crossing.pages[page].map((p) => (
        <p>
          <Rich text={p} />
        </p>
      ))}
    </>
  );
  if (!last) {
    return (
      <div class="screen">
        {props.status}
        <article class="reading scene">{text}</article>
        <nav class="actions pair">
          <button class="btn quiet" onClick={page > 0 ? () => props.onPage(page - 1) : props.onBackToMap}>
            {page > 0 ? 'Back' : 'Back to the map'}
          </button>
          <button class="btn primary" onClick={() => props.onPage(page + 1)}>
            Next
          </button>
        </nav>
      </div>
    );
  }
  return (
    <div class="screen">
      {props.status}
      <article class="reading scene">
        {text}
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
