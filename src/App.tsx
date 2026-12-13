import { useLayoutEffect, useState } from 'preact/hooks';
import { content, encounterById, world } from './content/content';
import { END, START, crossingOn, findLeg, type Leg, type StopId } from './game/road';
import {
  askAboutRoad,
  buyBread,
  canCallOn,
  canDeliver,
  carryMemory,
  chooseOwnLetter,
  crossBy,
  deliver,
  findPacket,
  hasFoundPacket,
  deliveryChoices,
  fateOf,
  nextAtEnd,
  pendingMemory,
  newJourney,
  rememberJourney,
  returnToMilestone,
  settleFavour,
  takeChoice,
  travel,
  type Journey,
} from './game/rules';
import { clear, load, loadPrevious, save, savePrevious, type GameView, type View } from './game/save';
import { Asked } from './screens/Asked';
import { ConfirmNew } from './screens/ConfirmNew';
import { Crossing } from './screens/Crossing';
import { Emptied } from './screens/Emptied';
import { Ending } from './screens/Ending';
import { Epitaph } from './screens/Epitaph';
import { Here } from './screens/Here';
import { Intro } from './screens/Intro';
import { Journal } from './screens/Journal';
import { MapScreen } from './screens/MapScreen';
import { Market } from './screens/Market';
import { Memory } from './screens/Memory';
import { Satchel } from './screens/Satchel';
import { Scene } from './screens/Scene';
import { Stop } from './screens/Stop';
import { Settings } from './screens/Settings';
import { Title } from './screens/Title';
import { loadSettings, saveSettings, textSizePx, type TextSize } from './game/settings';
import { Unsent } from './screens/Unsent';

const storage = window.localStorage;

interface Walking {
  leg: Leg;
  /** The journey as it was when he set out; shown until he arrives. */
  before: Journey;
}

export function App() {
  // Reopening the game returns to exactly the screen and numbers it was closed on.
  const [initial] = useState(() => load(storage));
  const [journey, setJourney] = useState<Journey | null>(initial?.journey ?? null);
  const [textSize, setTextSize] = useState<TextSize>(() => loadSettings(storage).textSize);
  const [view, setView] = useState<View | { screen: 'confirmNew' } | { screen: 'settings'; back: View }>(initial?.view ?? { screen: 'title', back: { screen: 'stop' } });
  const [walking, setWalking] = useState<Walking | null>(null);

  // Save after every change, straight away, so closing the game at any moment loses nothing.
  useLayoutEffect(() => {
    if (journey && view.screen !== 'confirmNew' && view.screen !== 'settings') save(storage, journey, view);
  }, [journey, view]);

  const go = (v: GameView) => setView(v);

  const chooseTextSize = (size: TextSize) => {
    setTextSize(size);
    saveSettings(storage, { textSize: size });
    document.documentElement.style.fontSize = `${textSizePx(size)}px`;
  };

  const startJourney = () => {
    // Remember the journey just left behind, so the new one can differ from it.
    const previous = journey ? rememberJourney(journey) : loadPrevious(storage);
    if (journey) savePrevious(storage, rememberJourney(journey));
    clear(storage);
    setWalking(null);
    setJourney(newJourney(undefined, previous));
    setView({ screen: 'intro', page: 0 });
  };

  const toTitle = () => {
    if (view.screen !== 'title' && view.screen !== 'confirmNew' && view.screen !== 'settings') setView({ screen: 'title', back: view });
    else setView({ screen: 'title', back: { screen: 'stop' } });
  };

  const openSatchel = () => {
    if (view.screen !== 'title' && view.screen !== 'confirmNew' && view.screen !== 'settings' && view.screen !== 'satchel' && view.screen !== 'journal') {
      go({ screen: 'satchel', back: view });
    }
  };

  /** Arriving at a stop: its memory first, if one waits there, then the stop itself. (At Troyes the memory comes after.) */
  const arrival = (j: Journey): GameView => {
    const memory = pendingMemory(j, world);
    return memory && !memory.afterArrival ? { screen: 'memory', id: memory.id } : { screen: 'stop' };
  };

  /** After the arrival pages: a memory that waits for them, then what he can do here. */
  const afterPages = (j: Journey): GameView => {
    const memory = pendingMemory(j, world);
    return memory ? { screen: 'memory', id: memory.id } : { screen: 'here' };
  };

  /** Walk a leg, showing the road drawn on the map, then the new stop. */
  const walkTo = (before: Journey, after: Journey, to: StopId) => {
    setWalking({ leg: findLeg(before.stop, to)!, before });
    setJourney(after);
    setView(arrival(after));
  };

  /** At Autun, after the stop's pages and after each step: the will, the emptied satchel, his own letter, then the last pages. */
  const atEnd = (j: Journey): GameView => {
    const next = nextAtEnd(j, world);
    if (next.step === 'deliver') return { screen: 'delivery', letter: next.letter };
    if (next.step === 'satchel') return { screen: 'emptied' };
    if (next.step === 'own letter') return { screen: 'unsent' };
    return { screen: 'ending' };
  };

  const setOut = (to: StopId) => {
    if (!journey) return;
    // A road with a crossing on it: the crossing comes first.
    if (crossingOn(journey.stop)) go({ screen: 'crossing', to });
    else walkTo(journey, travel(journey, to, world), to);
  };

  let screen;
  if (walking) {
    screen = (
      <MapScreen
        journey={walking.before}
        walking={walking.leg}
        onArrived={() => setWalking(null)}
        onPreview={() => {}}
        onSetOut={() => {}}
        onBackToStop={() => {}}
        onTitle={() => {}}
      />
    );
  } else if (view.screen === 'settings') {
    screen = <Settings textSize={textSize} onTextSize={chooseTextSize} onBack={() => setView(view.back)} />;
  } else if (view.screen === 'confirmNew') {
    screen = <ConfirmNew onConfirm={startJourney} onCancel={() => setView({ screen: 'title', back: { screen: 'stop' } })} />;
  } else if (view.screen === 'title' || !journey) {
    // (A death is shown again on Continue: the saved view is the epitaph.)
    const back = view.screen === 'title' ? view.back : { screen: 'stop' as const };
    screen = (
      <Title
        canContinue={!!journey}
        onContinue={() => go(back)}
        onNewJourney={() => (journey && !journey.finished ? setView({ screen: 'confirmNew' }) : startJourney())}
        onSettings={() => setView({ screen: 'settings', back: { screen: 'title', back } })}
      />
    );
  } else if (journey.dead) {
    const crossing = content.crossings[crossingOn(journey.stop) ?? 'marne'];
    screen = (
      <Epitaph
        crossing={crossing}
        milestone={journey.milestone ? content.stops[journey.milestone.stop].latin : undefined}
        onReturn={() => {
          const back = returnToMilestone(journey);
          setJourney(back);
          go(arrival(back));
        }}
        onNewJourney={() => setView({ screen: 'confirmNew' })}
      />
    );
  } else if (view.screen === 'memory' && content.memories.some((m) => m.id === view.id)) {
    const memory = content.memories.find((m) => m.id === view.id)!;
    const chosen = journey.memories.find((m) => m.id === memory.id)?.bearing;
    screen = (
      <Memory
        journey={journey}
        memory={memory}
        page={view.page}
        chosen={view.chosen ? chosen : undefined}
        onPage={(n) => go({ screen: 'memory', id: memory.id, page: n })}
        onCarry={(b) => {
          if (!chosen) setJourney(carryMemory(journey, world, memory.id, b));
          go({ screen: 'memory', id: memory.id, chosen: true });
        }}
        onDone={() => go(memory.afterArrival ? { screen: 'here' } : { screen: 'stop' })}
        onTitle={toTitle}
      />
    );
  } else if (
    view.screen !== 'satchel' &&
    view.screen !== 'journal' &&
    pendingMemory(journey, world) &&
    !(pendingMemory(journey, world)!.afterArrival && view.screen === 'stop')
  ) {
    // A memory waits here that has not been met (an older save, say): it comes first.
    const memory = pendingMemory(journey, world)!;
    screen = (
      <Memory
        journey={journey}
        memory={memory}
        onPage={(n) => go({ screen: 'memory', id: memory.id, page: n })}
        onCarry={(b) => {
          setJourney(carryMemory(journey, world, memory.id, b));
          go({ screen: 'memory', id: memory.id, chosen: true });
        }}
        onDone={() => go(memory.afterArrival ? { screen: 'here' } : { screen: 'stop' })}
        onTitle={toTitle}
      />
    );
  } else if (view.screen === 'delivery' && (view.choice !== undefined || canDeliver(journey, world, view.letter))) {
    const story = content.letterStories[view.letter];
    const choices = deliveryChoices(journey, world, view.letter);
    const encounter = {
      id: story.id,
      name: story.title.replace(/^[IVX]+\. /, ''),
      hint: '',
      where: [story.where],
      scene: [],
      choices,
    };
    const pages = story.pages[fateOf(journey, world, view.letter)];
    const chosenIndex = view.choice === undefined ? undefined : choices.findIndex((c) => c.label === view.choice);
    const letter = view.letter;
    screen = (
      <Scene
        journey={journey}
        encounter={encounter}
        chosen={chosenIndex !== undefined && chosenIndex >= 0 ? chosenIndex : undefined}
        pages={pages}
        page={view.page}
        onPage={(n) => go({ screen: 'delivery', letter, page: n })}
        onChoose={(i) => {
          setJourney(deliver(journey, world, letter, choices[i].label));
          go({ screen: 'delivery', letter, choice: choices[i].label });
        }}
        onLetGo={() => {}}
        onDone={() => go(journey.stop === END ? atEnd(journey) : { screen: 'here' })}
        onTitle={toTitle}
      />
    );
  } else if (view.screen === 'emptied' && journey.finished && !hasFoundPacket(journey)) {
    // If the will was lost on the road, its passage comes first.
    const will = content.letterStories.will;
    const lost = journey.letters.will === 'marne' || journey.letters.will === 'march';
    const pages = [...(lost && will.ifLost ? [will.ifLost] : []), ...content.ending.satchel];
    screen = (
      <Emptied
        journey={journey}
        pages={pages}
        page={view.page}
        onPage={(n) => go({ screen: 'emptied', page: n })}
        onDone={() => {
          setJourney(findPacket(journey));
          go({ screen: 'unsent' });
        }}
        onTitle={toTitle}
      />
    );
  } else if (view.screen === 'unsent' && journey.finished && hasFoundPacket(journey)) {
    screen = (
      <Unsent
        journey={journey}
        onChoose={(label) => setJourney(chooseOwnLetter(journey, world, label))}
        onDone={() => go(atEnd(journey))}
        onTitle={toTitle}
        onSatchel={openSatchel}
      />
    );
  } else if (view.screen === 'ending' && journey.finished && journey.unsent !== undefined) {
    screen = (
      <Ending
        journey={journey}
        page={view.page}
        onPage={(n) => go({ screen: 'ending', page: n })}
        onNewJourney={startJourney}
        onTitle={toTitle}
      />
    );
  } else if (view.screen === 'satchel') {
    screen = <Satchel journey={journey} onBack={() => go(view.back)} onJournal={() => go({ screen: 'journal', back: view })} />;
  } else if (view.screen === 'journal') {
    screen = <Journal journey={journey} onBack={() => go(view.back)} />;
  } else if (view.screen === 'map') {
    screen = (
      <MapScreen
        journey={journey}
        preview={view.preview}
        onPreview={(s) => go(s ? { screen: 'map', preview: s } : { screen: 'map' })}
        onSetOut={setOut}
        onArrived={() => {}}
        onBackToStop={() => go(journey.stop === START ? { screen: 'intro', page: content.intro.length - 1 } : { screen: 'here' })}
        onTitle={toTitle}
        onSatchel={openSatchel}
      />
    );
  } else if (view.screen === 'intro' || journey.stop === START) {
    // Soissons is told by the introduction (an older save may still point at its stop page).
    const page = view.screen === 'intro' ? view.page : content.intro.length - 1;
    screen = <Intro page={page} onPage={(n) => go({ screen: 'intro', page: n })} onDone={() => go({ screen: 'map' })} />;
  } else if (view.screen === 'crossing' && crossingOn(journey.stop) && findLeg(journey.stop, view.to)) {
    const crossing = content.crossings[crossingOn(journey.stop)!];
    const way = crossing.ways.find((w) => w.label === view.way);
    const at = { screen: 'crossing' as const, to: view.to };
    screen = (
      <Crossing
        journey={journey}
        crossing={crossing}
        way={way}
        letter={view.letter}
        confirmed={view.confirmed}
        beat={view.beat}
        page={view.page}
        onPage={(n) => go({ ...at, page: n })}
        onPick={(w) => go({ ...at, way: w.label })}
        onLetter={(l) => go({ ...at, way: view.way, letter: l })}
        onConfirm={() => go({ ...at, way: view.way, confirmed: true })}
        onReconsider={() => go(at)}
        onBeat={(b) => go({ ...view, beat: b })}
        onDone={() => {
          if (!way) return;
          const after = crossBy(journey, world, view.to, way.label, view.letter);
          if (after.dead) {
            setJourney(after);
            go({ screen: 'epitaph' });
          } else {
            walkTo(journey, after, view.to);
          }
        }}
        onBackToMap={() => go({ screen: 'map', preview: view.to })}
        onTitle={toTitle}
        onSatchel={openSatchel}
      />
    );
  } else if (view.screen === 'asked') {
    screen = (
      <Asked
        journey={journey}
        crossing={view.crossing}
        group={view.group}
        onDone={() => go({ screen: 'here' })}
        onTitle={toTitle}
        onSatchel={openSatchel}
      />
    );
  } else if (view.screen === 'here') {
    screen = (
      <Here
        journey={journey}
        onAsk={() => {
          const res = askAboutRoad(journey, world);
          setJourney(res.journey);
          go({ screen: 'asked', crossing: res.crossing, group: res.group });
        }}
        onCall={(id) => go({ screen: 'scene', encounter: id })}
        onDeliver={(l) => go({ screen: 'delivery', letter: l })}
        onMarket={() => go({ screen: 'market' })}
        onReread={() => go({ screen: 'stop' })}
        onMap={() => go({ screen: 'map' })}
        onTitle={toTitle}
        onSatchel={openSatchel}
      />
    );
  } else if (view.screen === 'market') {
    screen = (
      <Market
        journey={journey}
        onBuy={(n) => {
          setJourney(buyBread(journey, world, n));
          go({ screen: 'here' });
        }}
        onLeave={() => go({ screen: 'here' })}
        onTitle={toTitle}
      />
    );
  } else if (
    view.screen === 'scene' &&
    encounterById(view.encounter) &&
    (view.choice !== undefined || canCallOn(journey, view.encounter))
  ) {
    const encounter = encounterById(view.encounter)!;
    screen = (
      <Scene
        journey={journey}
        encounter={encounter}
        chosen={view.choice}
        pendingFavour={view.pendingFavour}
        onChoose={(i) => {
          const res = takeChoice(journey, encounter, i);
          setJourney(res.journey);
          go({ screen: 'scene', encounter: encounter.id, choice: i, ...(res.pendingFavour ? { pendingFavour: res.pendingFavour } : {}) });
        }}
        onLetGo={(f) => {
          if (view.screen !== 'scene' || !view.pendingFavour) return;
          setJourney(settleFavour(journey, view.pendingFavour, f));
          go({ screen: 'scene', encounter: encounter.id, choice: view.choice });
        }}
        onDone={() => go({ screen: 'here' })}
        onTitle={toTitle}
      />
    );
  } else {
    screen = (
      <Stop
        journey={journey}
        page={view.screen === 'stop' ? view.page : undefined}
        onPage={(n) => go({ screen: 'stop', page: n })}
        onLookAround={() => go(afterPages(journey))}
        onMap={() => go({ screen: 'map' })}
        onTitle={toTitle}
        onSatchel={openSatchel}
        onGoOn={() => go(atEnd(journey))}
      />
    );
  }

  const key =
    walking || view.screen === 'map'
      ? 'map'
      : view.screen === 'intro'
        ? `intro-${view.page}`
        : view.screen === 'scene'
          ? `scene-${view.encounter}-${view.choice ?? ''}-${view.pendingFavour ?? ''}`
          : view.screen === 'crossing'
            ? // The beats of a crossing play on one page; each new piece fades in by itself.
              `crossing-${view.way ?? ''}-${view.beat === undefined ? `${view.letter ?? ''}${view.confirmed ?? ''}` : 'beats'}`
            : view.screen === 'stop'
              ? `stop-${journey?.stop}-${view.page ?? 0}`
              : view.screen === 'memory'
                ? `memory-${view.id}-${view.page ?? 0}-${view.chosen ?? ''}`
                : view.screen === 'delivery'
                  ? `delivery-${view.letter}-${view.page ?? 0}-${view.choice ?? ''}`
                  : view.screen === 'emptied'
                    ? `emptied-${view.page ?? 0}`
                  : view.screen === 'unsent'
                    ? `unsent-${journey?.unsent ?? ''}`
                    : view.screen === 'ending'
                      ? `ending-${view.page ?? 0}`
              : `${view.screen}-${journey?.stop}-${journey?.dead ?? ''}`;
  return (
    <main class="page" key={key}>
      {screen}
    </main>
  );
}
