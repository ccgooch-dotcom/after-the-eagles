import { describe, expect, it } from 'vitest';
import { LEGS, legsFrom, type StopId } from './road';
import { daysOnRoad, newJourney, travel, wouldBeHungry, type Journey } from './rules';

// Every route from Soissons to Autun (there are two: the main road and the back way).
function allRoutes(from: StopId = 'soissons', path: StopId[] = []): StopId[][] {
  const next = legsFrom(from);
  if (next.length === 0) return [path];
  return next.flatMap((l) => allRoutes(l.to, [...path, l.to]));
}

function walk(route: StopId[], start: Journey = newJourney()): Journey[] {
  const states = [start];
  for (const to of route) states.push(travel(states[states.length - 1], to));
  return states;
}

describe('the journey begins', () => {
  it('starts on day 1 at Soissons with 4 provisions and 3 coin', () => {
    const j = newJourney();
    expect(j).toMatchObject({ stop: 'soissons', day: 1, provisions: 4, coin: 3, finished: false });
  });
});

describe('the map matches the brief', () => {
  const table: [StopId, StopId, number, number][] = [
    ['soissons', 'reims', 1, 2],
    ['reims', 'chalons', 1, 2],
    ['reims', 'villa', 2, 2],
    ['chalons', 'troyes', 2, 3],
    ['villa', 'troyes', 2, 3],
    ['troyes', 'auxerre', 2, 3],
    ['auxerre', 'autun', 2, 4],
  ];

  it('has exactly the legs in the table', () => {
    expect(LEGS.length).toBe(table.length);
  });

  it.each(table)('%s to %s costs %i provisions and %i days', (from, to, provisions, days) => {
    const leg = LEGS.find((l) => l.from === from && l.to === to);
    expect(leg).toMatchObject({ provisions, days });
  });

  it('every leg, walked with plenty of bread, costs exactly its stated provisions and days', () => {
    for (const leg of LEGS) {
      const before: Journey = { ...newJourney(), stop: leg.from, provisions: 8 };
      const after = travel(before, leg.to);
      expect(before.provisions - after.provisions).toBe(leg.provisions);
      expect(after.day - before.day).toBe(leg.days);
      expect(after.hungry).toBe(false);
    }
  });

  it('there are two roads to Autun, and the shortest takes 14 days', () => {
    const routes = allRoutes();
    expect(routes).toHaveLength(2);
    for (const route of routes) {
      // More bread than he can carry, so no leg is hungry (the back way needs 9 in all).
      const end = walk(route, { ...newJourney(), provisions: 20 }).at(-1)!;
      expect(end.stop).toBe('autun');
      expect(end.finished).toBe(true);
      expect(daysOnRoad(end)).toBe(14);
    }
  });
});

describe('hunger', () => {
  it('applies exactly when a leg costs more provisions than he has', () => {
    for (const leg of LEGS) {
      for (let provisions = 0; provisions <= 8; provisions++) {
        const before: Journey = { ...newJourney(), stop: leg.from, provisions };
        const after = travel(before, leg.to);
        const expected = leg.provisions > provisions;
        expect(wouldBeHungry(before, leg.to)).toBe(expected);
        expect(after.hungry).toBe(expected);
        expect(after.day - before.day).toBe(leg.days + (expected ? 2 : 0));
        expect(after.actionsLeft).toBe(leg.to === 'autun' ? 0 : expected ? 1 : 2);
      }
    }
  });

  it('having exactly enough bread is not hunger', () => {
    const j: Journey = { ...newJourney(), stop: 'reims', provisions: 2 };
    expect(travel(j, 'villa')).toMatchObject({ hungry: false, provisions: 0 });
  });

  it('never kills: he can always set out and always arrives', () => {
    for (const route of allRoutes()) {
      const end = walk(route, { ...newJourney(), provisions: 0 }).at(-1)!;
      expect(end.finished).toBe(true);
    }
  });
});

describe('provisions and coin never go below zero', () => {
  it('on any route from any starting bread', () => {
    for (const route of allRoutes()) {
      for (let provisions = 0; provisions <= 8; provisions++) {
        for (const s of walk(route, { ...newJourney(), provisions })) {
          expect(s.provisions).toBeGreaterThanOrEqual(0);
          expect(s.coin).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});

describe('roads that do not exist', () => {
  it('cannot be walked', () => {
    expect(() => travel(newJourney(), 'autun')).toThrow();
    expect(() => travel({ ...newJourney(), stop: 'chalons' }, 'villa')).toThrow();
  });

  it('nothing can be walked after Autun', () => {
    const end = walk(allRoutes()[0]).at(-1)!;
    expect(() => travel(end, 'troyes')).toThrow();
  });
});
