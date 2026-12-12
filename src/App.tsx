import { useState } from 'preact/hooks';
import { Title } from './screens/Title';
import { NotYet } from './screens/NotYet';

type Screen = 'title' | 'notYet';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');

  return (
    <main class="page" key={screen}>
      {screen === 'title' && <Title onNewJourney={() => setScreen('notYet')} />}
      {screen === 'notYet' && <NotYet onBack={() => setScreen('title')} />}
    </main>
  );
}
