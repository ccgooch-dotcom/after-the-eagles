import { describe, expect, it } from 'vitest';
import { content, world } from '../content/content';
import { legsFrom, type StopId } from './road';
import { askAboutRoad, buyBread, crossBy, newJourney, rememberJourney, takeChoice, travel, whyNot, type Journey } from './rules';
import { clear, deserialise, load, loadPrevious, save, savePrevious, PREVIOUS_KEY, SAVE_KEY, type Storage, type View } from './save';

function memoryStorage(): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

function everyStateOnTheRoad(): Journey[] {
  const states: Journey[] = [];
  const visit = (j: Journey) => {
    states.push(j);
    // also a state after meeting someone and after buying bread, so favours and the journal are saved too
    if (j.offers.length) {
      const e = content.encounters.find((x) => x.id === j.offers[0])!;
      const open = e.choices.map((_, i) => i).filter((i) => whyNot(j, e.choices[i]) === null);
      const met = takeChoice(j, e, open[open.length - 1]).journey;
      states.push(met);
      if (world.breadPrice[j.stop] && met.coin > 0 && met.provisions < 8 && met.actionsLeft > 0) states.push(buyBread(met, world, 1));
    }
    for (const leg of legsFrom(j.stop)) visit(travel(j, leg.to, world));
  };
  for (let p = 0; p <= 8; p += 2) visit({ ...newJourney(p + 1), provisions: p });
  return states;
}

describe('saving', () => {
  it('remembers the journey before, apart from the save, so the next can differ', () => {
    const s = memoryStorage();
    expect(loadPrevious(s)).toBeUndefined();
    const first = travel(newJourney(3), 'reims', world);
    savePrevious(s, rememberJourney(first));
    clear(s);
    const previous = loadPrevious(s)!;
    expect(previous.offered).toEqual(first.drawn);
    const second = newJourney(4, previous);
    save(s, second, { screen: 'stop' });
    expect(load(s)!.journey.lastOffered).toEqual(first.drawn);
    s.setItem(PREVIOUS_KEY, '{"offered": 3}');
    expect(loadPrevious(s)).toBeUndefined();
  });

  it('a saved game reloads to an identical state, at every point of every journey', () => {
    const views: View[] = [
      { screen: 'intro', page: 3 },
      { screen: 'here' },
      { screen: 'market' },
      { screen: 'scene', encounter: 'almoner' },
      { screen: 'scene', encounter: 'almoner', choice: 1, pendingFavour: 'seal' },
      { screen: 'satchel', back: { screen: 'map' } },
      { screen: 'journal', back: { screen: 'satchel', back: { screen: 'here' } } },
      { screen: 'stop' }, { screen: 'map' }, { screen: 'map', preview: 'reims' }, { screen: 'title', back: { screen: 'map' } },
      { screen: 'asked', crossing: 'marne', group: 'Pay the toll' },
      { screen: 'asked', crossing: 'march' },
      { screen: 'crossing', to: 'chalons' }, { screen: 'crossing', to: 'chalons', page: 1 }, { screen: 'stop', page: 1 },
      { screen: 'crossing', to: 'villa', way: 'Submit to the search', letter: 'will' },
      { screen: 'crossing', to: 'villa', way: 'Present your warrant, in the name of Rome', confirmed: true, beat: 1 },
      { screen: 'epitaph' },
      { screen: 'delivery', letter: 'summons', page: 1 },
      { screen: 'emptied', page: 2 },
      { screen: 'title', back: { screen: 'epitaph' } }];
    const crossed = crossBy(askAboutRoad(travel(newJourney(3), 'reims', world), world).journey, world, 'chalons', 'Submit to the search', 'mother');
    const dead = crossBy(travel(newJourney(4), 'reims', world), world, 'villa', 'Present your warrant, in the name of Rome');
    for (const journey of [...everyStateOnTheRoad(), crossed, dead]) {
      for (const view of views) {
        const storage = memoryStorage();
        save(storage, journey, view);
        const loaded = load(storage);
        expect(loaded?.journey).toEqual(journey);
        expect(loaded?.view).toEqual(view);
      }
    }
  });

  it('there is no save before the first journey', () => {
    expect(load(memoryStorage())).toBeNull();
  });

  it('clearing removes the save', () => {
    const storage = memoryStorage();
    save(storage, newJourney(), { screen: 'stop' });
    clear(storage);
    expect(load(storage)).toBeNull();
  });

  it('a damaged or foreign save is ignored instead of breaking the game', () => {
    const bad = [
      'not json',
      '{}',
      JSON.stringify({ version: 99, journey: newJourney(), view: { screen: 'stop' } }),
      JSON.stringify({ version: 1, journey: { ...newJourney(), stop: 'rome' }, view: { screen: 'stop' } }),
      JSON.stringify({ version: 1, journey: { ...newJourney(), provisions: -1 }, view: { screen: 'stop' } }),
      JSON.stringify({ version: 2, journey: { ...newJourney(), favours: ['warrant', 'seal', 'guide', 'debt', 'token'] }, view: { screen: 'stop' } }),
      JSON.stringify({ version: 2, journey: { ...newJourney(), journal: [{ day: 1, kind: 'magic' }] }, view: { screen: 'stop' } }),
    ];
    for (const text of bad) expect(deserialise(text)).toBeNull();
  });

  it('a journey saved by the previous version carries on, with the starting favour', () => {
    const old = { version: 1, journey: { stop: 'troyes', day: 9, provisions: 2, coin: 3, hungry: false, actionsLeft: 2, route: ['soissons', 'reims', 'chalons', 'troyes'], finished: false }, view: { screen: 'map' } };
    const loaded = deserialise(JSON.stringify(old));
    expect(loaded?.journey).toMatchObject({ stop: 'troyes', day: 9, provisions: 2, coin: 3, favours: ['warrant'], journal: [] });
    expect(loaded?.view).toEqual({ screen: 'map' });
  });

  it('a journey saved before crossings existed carries on, with every letter in the satchel', () => {
    const { letters: _l, known: _k, askedHere: _a, dead: _d, milestone: _m, ...v2journey } = travel(newJourney(9), 'reims', world);
    const loaded = deserialise(JSON.stringify({ version: 2, journey: v2journey, view: { screen: 'here' } }));
    expect(loaded?.journey).toMatchObject({
      ...v2journey,
      letters: { summons: 'carried', mother: 'carried', will: 'carried' },
      known: { marne: [], march: [] },
      askedHere: false,
      dead: false,
    });
    expect(loaded?.journey.milestone).toMatchObject({ stop: 'reims', day: v2journey.day });
    expect(loaded?.view).toEqual({ screen: 'here' });
  });

  it('a storage that refuses to save does not crash the game', () => {
    const broken: Storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {},
    };
    expect(() => save(broken, newJourney(), { screen: 'stop' })).not.toThrow();
    expect(load(broken)).toBeNull();
  });

  it('uses a single, stable storage key', () => {
    const storage = memoryStorage();
    save(storage, newJourney(), { screen: 'stop' });
    expect([...storage.data.keys()]).toEqual([SAVE_KEY]);
  });

  it('an unknown map preview is dropped, keeping the rest of the save', () => {
    const text = JSON.stringify({ version: 1, journey: newJourney(), view: { screen: 'map', preview: 'londinium' as StopId } });
    expect(deserialise(text)?.view).toEqual({ screen: 'map' });
  });
});
