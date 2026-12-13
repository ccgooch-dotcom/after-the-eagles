import { describe, expect, it } from 'vitest';
import { legsFrom, type StopId } from './road';
import { newJourney, travel, type Journey } from './rules';
import { clear, deserialise, load, save, SAVE_KEY, type Storage, type View } from './save';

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
    for (const leg of legsFrom(j.stop)) visit(travel(j, leg.to));
  };
  for (let p = 0; p <= 8; p++) visit({ ...newJourney(), provisions: p });
  return states;
}

describe('saving', () => {
  it('a saved game reloads to an identical state, at every point of every journey', () => {
    const views: View[] = [{ screen: 'intro', page: 3 }, { screen: 'stop' }, { screen: 'map' }, { screen: 'map', preview: 'reims' }, { screen: 'title', back: { screen: 'map' } }];
    for (const journey of everyStateOnTheRoad()) {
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
    ];
    for (const text of bad) expect(deserialise(text)).toBeNull();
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
