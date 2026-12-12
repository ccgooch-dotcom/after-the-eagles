import { useLayoutEffect, useState } from 'preact/hooks';
import { findLeg, type Leg, type StopId } from './game/road';
import { newJourney, travel, type Journey } from './game/rules';
import { clear, load, save, type GameView, type View } from './game/save';
import { ConfirmNew } from './screens/ConfirmNew';
import { MapScreen } from './screens/MapScreen';
import { Stop } from './screens/Stop';
import { Title } from './screens/Title';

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
  const [view, setView] = useState<View | { screen: 'confirmNew' }>(initial?.view ?? { screen: 'title', back: { screen: 'stop' } });
  const [walking, setWalking] = useState<Walking | null>(null);

  // Save after every change, straight away, so closing the game at any moment loses nothing.
  useLayoutEffect(() => {
    if (journey && view.screen !== 'confirmNew') save(storage, journey, view);
  }, [journey, view]);

  const go = (v: GameView) => setView(v);

  const startJourney = () => {
    clear(storage);
    setWalking(null);
    setJourney(newJourney());
    setView({ screen: 'stop' });
  };

  const toTitle = () => {
    if (view.screen === 'stop' || view.screen === 'map') setView({ screen: 'title', back: view });
    else setView({ screen: 'title', back: { screen: 'stop' } });
  };

  const setOut = (to: StopId) => {
    if (!journey) return;
    const leg = findLeg(journey.stop, to)!;
    setWalking({ leg, before: journey });
    setJourney(travel(journey, to));
    setView({ screen: 'stop' });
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
  } else if (view.screen === 'confirmNew') {
    screen = <ConfirmNew onConfirm={startJourney} onCancel={() => setView({ screen: 'title', back: { screen: 'stop' } })} />;
  } else if (view.screen === 'title' || !journey) {
    const back = view.screen === 'title' ? view.back : { screen: 'stop' as const };
    screen = (
      <Title
        canContinue={!!journey}
        onContinue={() => go(back)}
        onNewJourney={() => (journey && !journey.finished ? setView({ screen: 'confirmNew' }) : startJourney())}
      />
    );
  } else if (view.screen === 'map') {
    screen = (
      <MapScreen
        journey={journey}
        preview={view.preview}
        onPreview={(s) => go(s ? { screen: 'map', preview: s } : { screen: 'map' })}
        onSetOut={setOut}
        onArrived={() => {}}
        onBackToStop={() => go({ screen: 'stop' })}
        onTitle={toTitle}
      />
    );
  } else {
    screen = <Stop journey={journey} onMap={() => go({ screen: 'map' })} onTitle={toTitle} onNewJourney={startJourney} />;
  }

  const key = walking || view.screen === 'map' ? 'map' : `${view.screen}-${journey?.stop}`;
  return (
    <main class="page" key={key}>
      {screen}
    </main>
  );
}
