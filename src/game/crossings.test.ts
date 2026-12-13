import { describe, expect, it } from 'vitest';
import { content, world } from '../content/content';
import { fillLetter } from '../screens/journalText';
import type { Way } from './crossings';
import { FAVOUR_IDS, MAX_FAVOURS, type FavourId } from './favours';
import { legsFrom, type StopId } from './road';
import {
  askAboutRoad,
  canAsk,
  carriedLetters,
  crossBy,
  newJourney,
  returnToMilestone,
  travel,
  wayBlocked,
  wayOptions,
  type Journey,
} from './rules';
import { deserialise, serialise } from './save';

const marne = world.crossings.marne;
const march = world.crossings.march;

/** A journey that has just reached a stop, holding what is asked for. */
function at(stop: StopId, holds: Partial<Journey> = {}): Journey {
  let j = travel(newJourney(7), 'reims', world);
  if (stop === 'auxerre') j = { ...j, stop: 'auxerre', route: ['soissons', 'reims', 'chalons', 'troyes', 'auxerre'] };
  return { ...j, ...holds };
}

function way(crossing: typeof marne, label: string): Way {
  const w = crossing.ways.find((x) => x.label === label);
  if (!w) throw new Error(`No way ${label}`);
  return w;
}

/** The difference a crossing made, compared with walking the same leg without one. */
function difference(before: Journey, to: StopId, label: string, letter?: Parameters<typeof crossBy>[4]) {
  const plain = travel(before, to, world);
  const after = crossBy(before, world, to, label, letter);
  return {
    after,
    days: after.day - plain.day,
    bread: after.provisions - plain.provisions,
    coin: after.coin - plain.coin,
    spent: before.favours.filter((f) => !after.favours.includes(f)),
    lettersLost: carriedLetters(before).length - carriedLetters(after).length,
  };
}

const rich = { favours: ['warrant', 'seal', 'guide', 'debt'] as FavourId[], coin: 10, provisions: 8 };

describe('the Marne picket: every way gives exactly the result in the brief', () => {
  const j = at('reims', rich);

  it('under the bishop\'s protection: passes freely, spending the Seal', () => {
    expect(difference(j, 'chalons', "Show the bishop's seal")).toMatchObject({ days: 0, bread: 0, coin: 0, spent: ['seal'], lettersLost: 0 });
  });
  it('pay the toll: 4 coin', () => {
    expect(difference(j, 'chalons', 'Pay the toll')).toMatchObject({ days: 0, bread: 0, coin: -4, spent: [], lettersLost: 0 });
  });
  it("Cotta's ford: a Guide, 1 extra day and 1 bread", () => {
    expect(difference(j, 'villa', "Take Cotta's ford")).toMatchObject({ days: 1, bread: -1, coin: 0, spent: ['guide'], lettersLost: 0 });
  });
  it('submit to the search: one letter of his choice', () => {
    const d = difference(j, 'chalons', 'Submit to the search', 'mother');
    expect(d).toMatchObject({ days: 0, bread: 0, coin: 0, spent: [], lettersLost: 1 });
    expect(d.after.letters).toEqual({ summons: 'carried', mother: 'marne', will: 'carried' });
  });
  it('or go the long way round: 3 days and 2 bread', () => {
    expect(difference(j, 'chalons', 'Turn back and go the long way round')).toMatchObject({ days: 3, bread: -2, coin: 0, spent: [], lettersLost: 0 });
  });
  it('present your warrant, holding the Seal: he crosses, and loses both the warrant and the Seal', () => {
    const d = difference(j, 'chalons', 'Present your warrant, in the name of Rome');
    expect(d).toMatchObject({ days: 0, bread: 0, coin: 0, spent: ['warrant', 'seal'], lettersLost: 0 });
    expect(d.after.dead).toBe(false);
    expect(d.after.stop).toBe('chalons');
  });
});

describe('the deadly choice', () => {
  it('kills him without the Bishop\'s Seal, and the warrant goes with him', () => {
    const j = at('reims', { favours: ['warrant', 'guide'] });
    const after = crossBy(j, world, 'chalons', 'Present your warrant, in the name of Rome');
    expect(after.dead).toBe(true);
    expect(after.favours).not.toContain('warrant');
    expect(after.stop).toBe('reims');
    expect(() => travel(after, 'chalons', world)).toThrow();
  });

  it('is warned about twice: by asking at Reims, and in the crossing\'s own text, then asked to be sure', () => {
    expect(content.stops.reims.ask?.text.join(' ')).toMatch(/Hanged one/);
    expect(world.asks.reims).toBe("Show the bishop's seal");
    expect(marne.pages.flat().join(' ')).toMatch(/a man is hanging/);
    expect(marne.confirm?.join(' ')).toMatch(/Are you certain\?/);
  });

  it('after a death, returning to the last milestone restores the moment he arrived at Reims', () => {
    const arrived = at('reims');
    let j = askAboutRoad(arrived, world).journey;
    j = { ...j, coin: 0 };
    const dead = crossBy(j, world, 'villa', 'Present your warrant, in the name of Rome');
    const back = returnToMilestone(dead);
    const { milestone: _m, ...state } = back;
    const { milestone: _a, ...expected } = arrived;
    expect(state).toEqual(expected);
    expect(back.dead).toBe(false);
    // and he can die and return again
    const again = returnToMilestone(crossBy(back, world, 'chalons', 'Present your warrant, in the name of Rome'));
    expect(again.stop).toBe('reims');
    expect(again.actionsLeft).toBe(arrived.actionsLeft);
  });

  it('survives a reload: a dead journey saves and reloads, and can still return', () => {
    const dead = crossBy(at('reims'), world, 'chalons', 'Present your warrant, in the name of Rome');
    const data = deserialise(serialise(dead, { screen: 'epitaph' }))!;
    expect(data.journey).toEqual(dead);
    expect(data.view).toEqual({ screen: 'epitaph' });
    expect(returnToMilestone(data.journey).stop).toBe('reims');
  });

  it('has an epitaph', () => {
    expect(marne.epitaph?.join(' ')).toMatch(/Paulinus/);
  });
});

describe('the Burgundian march: every way gives exactly the result in the brief', () => {
  const j = at('auxerre', { favours: ['warrant', 'token', 'debt', 'soldier'], coin: 10, provisions: 8 });

  it('the warrant and the steward\'s ring: the Warrant and the Token, 1 day saved (the warrant is kept)', () => {
    expect(difference(j, 'autun', "Present your warrant and the steward's ring")).toMatchObject({ days: -1, bread: 0, coin: 0, spent: ['token'], lettersLost: 0 });
  });
  it('the warrant alone: the Warrant, admitted after 2 days', () => {
    expect(difference(j, 'autun', 'Present your warrant')).toMatchObject({ days: 2, bread: 0, coin: 0, spent: [], lettersLost: 0 });
  });
  it('a name to vouch for him: the Token, a Debt Owed, or a Soldier\'s Word, and 2 coin duty', () => {
    expect(difference(j, 'autun', 'Give a name to vouch for you, with the Burgundian Token')).toMatchObject({ days: 0, coin: -2, spent: ['token'] });
    expect(difference(j, 'autun', 'Give a name to vouch for you, with a Debt Owed')).toMatchObject({ days: 0, coin: -2, spent: ['debt'] });
    expect(difference(j, 'autun', "Give a name to vouch for you, with a Soldier's Word")).toMatchObject({ days: 0, coin: -2, spent: ['soldier'] });
  });
  it('vouching shows as one way, using whichever he holds', () => {
    const only = { ...j, favours: ['warrant', 'soldier'] as FavourId[] };
    const opt = wayOptions(only, march).find((o) => o.group === 'Give a name to vouch for you')!;
    expect(opt.ways).toHaveLength(3);
    expect(opt.use?.label).toBe("Give a name to vouch for you, with a Soldier's Word");
  });
  it('the drovers\' path: a Guide, 2 bread and 2 extra days', () => {
    const g = { ...j, favours: ['warrant', 'guide'] as FavourId[] };
    expect(difference(g, 'autun', "Go round by the drovers' path")).toMatchObject({ days: 2, bread: -2, coin: 0, spent: ['guide'] });
  });
  it('wait at the barrier: 4 days and 3 coin', () => {
    expect(difference(j, 'autun', 'Wait at the barrier')).toMatchObject({ days: 4, bread: 0, coin: -3, spent: [], lettersLost: 0 });
  });
  it('or leave one letter as bond', () => {
    const d = difference(j, 'autun', 'Leave a letter as bond', 'will');
    expect(d).toMatchObject({ days: 0, bread: 0, coin: 0, spent: [], lettersLost: 1 });
    expect(d.after.letters.will).toBe('march');
  });
});

describe('a crossing never leaves him stuck', () => {
  const broke = (stop: StopId, extra: Partial<Journey> = {}) =>
    at(stop, {
      favours: [],
      coin: 0,
      provisions: 0,
      letters: { summons: 'marne', mother: 'marne', will: 'marne' },
      ...extra,
    });

  for (const [stop, crossing] of [['reims', marne], ['auxerre', march]] as const) {
    it(`a man with nothing can pass ${crossing.name}, on every road out`, () => {
      const j = broke(stop);
      const open = wayOptions(j, crossing).filter((o) => o.use);
      expect(open.length).toBeGreaterThan(0);
      for (const o of open) {
        for (const leg of legsFrom(stop)) {
          const after = crossBy(j, world, leg.to, o.use!.label);
          expect(after.dead).toBe(false);
          expect(after.stop).toBe(leg.to);
          expect(after.coin).toBe(0);
          expect(after.provisions).toBe(0);
        }
      }
    });
  }

  it('a price larger than he holds takes what he has, and he still passes', () => {
    const j = broke('auxerre', { coin: 1 });
    const after = crossBy(j, world, 'autun', 'Wait at the barrier');
    expect(after.coin).toBe(0);
    expect(after.stop).toBe('autun');
  });

  it('a way with a letter to give cannot be taken with no letters left', () => {
    expect(wayBlocked(broke('reims'), way(marne, 'Submit to the search'))).not.toBeNull();
  });

  it('every way in the story files can be taken by someone, in every state the tests try', () => {
    for (const crossing of [marne, march]) {
      for (const w of crossing.ways) {
        const favours = w.needs.flatMap((n) => ('favour' in n ? [n.favour] : []));
        const j = at(crossing.id === 'marne' ? 'reims' : 'auxerre', { favours: [...new Set<FavourId>(['warrant', ...favours, 'seal'])].slice(0, MAX_FAVOURS), coin: 9 });
        expect(wayBlocked(j, w)).toBeNull();
      }
    }
  });
});

describe('asking about the road', () => {
  it('reveals a way through that then appears at the crossing', () => {
    const j = at('reims', { favours: ['warrant'], coin: 0 });
    const before = wayOptions(j, marne).map((o) => o.group);
    const res = askAboutRoad(j, world);
    expect(res.group).toBe("Show the bishop's seal");
    expect(before).not.toContain(res.group);
    expect(wayOptions(res.journey, marne).map((o) => o.group)).toContain(res.group);
    expect(res.journey.actionsLeft).toBe(j.actionsLeft - 1);
    expect(res.journey.journal.at(-1)).toMatchObject({ kind: 'ask', crossing: 'marne', group: res.group });
  });

  it('once at each stop', () => {
    const res = askAboutRoad(at('reims'), world);
    expect(canAsk(res.journey, world)).toBe(false);
    expect(() => askAboutRoad(res.journey, world)).toThrow();
  });

  it('each stop tells of its own way past the next crossing, as the script says', () => {
    expect(world.asks).toEqual({
      reims: "Show the bishop's seal",
      chalons: 'Present your warrant',
      villa: "Go round by the drovers' path",
      troyes: 'Give a name to vouch for you',
      auxerre: "Present your warrant and the steward's ring",
    });
    const later = travel(at('reims'), 'chalons', world);
    expect(askAboutRoad(later, world).crossing).toBe('march');
  });

  it('a way he already holds the means for is seen without asking', () => {
    const j = at('reims', { favours: ['warrant', 'guide'], coin: 0 });
    expect(wayOptions(j, marne).map((o) => o.group)).toContain("Take Cotta's ford");
    expect(wayOptions({ ...j, favours: ['warrant'] }, marne).map((o) => o.group)).not.toContain("Take Cotta's ford");
  });
});

describe('crossing text', () => {
  it('names the letter given up, with a capital only at the start of a sentence', () => {
    expect(fillLetter('Gave up {letter} to the Franks.', 'the will')).toBe('Gave up the will to the Franks.');
    expect(fillLetter('{letter} is gone. So is {letter}.', 'the will')).toBe('The will is gone. So is the will.');
  });

  it('every way has a beat for each thing it needs, or none (all settle at once), then what happens', () => {
    for (const c of Object.values(content.crossings)) {
      for (const w of c.ways) {
        expect([0, w.needs.length]).toContain(w.beats.length);
        expect(w.result.length).toBeGreaterThan(0);
      }
    }
    // The warrant at the bridge is shown first, then the captain's answer.
    expect(way(marne, 'Present your warrant, in the name of Rome').beats).toHaveLength(1);
  });

  it('the Marne has a passage for each letter he might give up, and an ending each way for the warrant', () => {
    expect(Object.keys(marne.ifGiven ?? {}).sort()).toEqual(['mother', 'summons', 'will']);
    expect(marne.notSpared?.length).toBe(1);
    expect(marne.spared?.length).toBe(1);
  });

  it('favours never exceed four through any crossing', () => {
    const j = at('reims', { favours: FAVOUR_IDS.slice(0, MAX_FAVOURS) });
    for (const w of marne.ways) {
      if (wayBlocked(j, w)) continue;
      const after = crossBy(j, world, 'chalons', w.label, w.price.letter ? 'summons' : undefined);
      expect(after.favours.length).toBeLessThanOrEqual(MAX_FAVOURS);
    }
  });
});
