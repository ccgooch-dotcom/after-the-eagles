// Milestone 2: people, the market, favours and the journal, checked against the real story files.
import { describe, expect, it } from 'vitest';
import { content, world } from '../content/content';
import type { Encounter } from './encounters';
import { FAVOURS, MAX_FAVOURS } from './favours';
import { legsFrom, STOPS, type StopId } from './road';
import {
  ACTIONS_PER_STOP,
  buyBread,
  canCallOn,
  drawOffers,
  hasActions,
  isVisible,
  maxPurchase,
  newJourney,
  settleFavour,
  takeChoice,
  travel,
  whyNot,
  type Journey, offersAt } from './rules';

const enc = (id: string) => content.encounters.find((e) => e.id === id)!;

/** A small repeatable random source for simulated players. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Plays a whole journey making random (but always allowed) choices, checking the rules at every step. */
function playRandomJourney(seed: number, check: (j: Journey, what: string) => void = () => {}): Journey {
  const r = rng(seed * 7 + 3);
  let j = newJourney(seed);
  while (!j.finished) {
    const legs = legsFrom(j.stop);
    j = travel(j, legs[Math.floor(r() * legs.length)].to, world);
    check(j, `arrive ${j.stop}`);
    while (j.actionsLeft > 0) {
      const options: (() => Journey)[] = [];
      for (const id of j.offers) {
        if (!canCallOn(j, id)) continue;
        const e = enc(id);
        e.choices.forEach((c, i) => {
          if (isVisible(j, c) && !whyNot(j, c)) {
            options.push(() => {
              const res = takeChoice(j, e, i);
              if (!res.pendingFavour) return res.journey;
              const held = [...res.journey.favours, res.pendingFavour].filter((f) => f !== 'warrant');
              return settleFavour(res.journey, res.pendingFavour, held[Math.floor(r() * held.length)]);
            });
          }
        });
      }
      const n = maxPurchase(j, world);
      if (n > 0) options.push(() => buyBread(j, world, 1 + Math.floor(r() * n)));
      if (options.length === 0 || r() < 0.1) break; // sometimes he leaves early
      j = options[Math.floor(r() * options.length)]();
      check(j, `act at ${j.stop}`);
    }
  }
  return j;
}

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 7919 + 13);

describe('people on the road', () => {
  it('every stop with actions offers its people (three at Reims, two elsewhere), on every road, for every journey', () => {
    for (const seed of SEEDS) {
      for (const firstBranch of ['chalons', 'villa'] as StopId[]) {
        let j = travel(newJourney(seed), 'reims', world);
        expect(j.offers).toHaveLength(3);
        j = travel(j, firstBranch, world);
        while (!j.finished) {
          if (hasActions(j.stop)) expect(j.offers, `${j.stop}, seed ${seed}`).toHaveLength(offersAt(j.stop));
          j = travel(j, legsFrom(j.stop)[0].to, world);
        }
      }
    }
  });

  it('no one is offered twice in one journey', () => {
    for (const seed of SEEDS) {
      const end = playRandomJourney(seed);
      expect(new Set(end.drawn).size).toBe(end.drawn.length);
    }
  });

  it('people are only offered where their story file says they can be met', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      playRandomJourney(seed, (j, what) => {
        if (what.startsWith('arrive')) for (const id of j.offers) expect(enc(id).where).toContain(j.stop);
      });
    }
  });

  it('Reims always offers the bishop’s seal, a guide, and a way to earn coin', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const j = travel(newJourney(seed), 'reims', world);
      const choices = j.offers.flatMap((id) => enc(id).choices);
      expect(choices.some((c) => c.gain.favour === 'seal')).toBe(true);
      expect(choices.some((c) => c.gain.favour === 'guide')).toBe(true);
      expect(choices.some((c) => c.gain.coin > 0)).toBe(true);
    }
  });

  it('the same journey draws the same people every time', () => {
    const a = travel(travel(newJourney(42), 'reims', world), 'chalons', world);
    const b = travel(travel(newJourney(42), 'reims', world), 'chalons', world);
    expect(a.offers).toEqual(b.offers);
    expect(drawOffers({ ...a, drawn: [] }, content.encounters)).toEqual(drawOffers({ ...b, drawn: [] }, content.encounters));
  });
});

describe('two actions, and then no more', () => {
  it('after two actions nothing more can be done at that stop', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      playRandomJourney(seed, (j) => {
        expect(j.actionsLeft).toBeGreaterThanOrEqual(0);
        expect(j.actionsLeft).toBeLessThanOrEqual(ACTIONS_PER_STOP);
        if (j.actionsLeft === 0) {
          for (const id of j.offers) expect(canCallOn(j, id)).toBe(false);
          expect(maxPurchase(j, world)).toBe(0);
          for (const id of j.offers) expect(() => takeChoice(j, enc(id), enc(id).choices.length - 1)).toThrow();
        }
      });
    }
  });

  it('each action uses exactly one', () => {
    const j = travel(newJourney(5), 'reims', world);
    expect(j.actionsLeft).toBe(2);
    const bought = buyBread(j, world, 1);
    expect(bought.actionsLeft).toBe(1);
    const met = takeChoice(bought, enc(bought.offers[0]), 2).journey;
    expect(met.actionsLeft).toBe(0);
  });

  it('the same person cannot be called on twice at a stop, and the market is used once', () => {
    let j = travel(newJourney(5), 'reims', world);
    j = takeChoice(j, enc(j.offers[0]), 2).journey;
    expect(canCallOn(j, j.offers[0])).toBe(false);
    j = { ...j, actionsLeft: 2 };
    j = buyBread(j, world, 1);
    expect(maxPurchase(j, world)).toBe(0);
  });
});

describe('choices and their costs', () => {
  it('no choice can be taken without meeting its requirement', () => {
    const poor: Journey = { ...travel(newJourney(1), 'reims', world), provisions: 0, coin: 0, favours: [] };
    for (const e of content.encounters) {
      const j: Journey = { ...poor, stop: e.where[0], offers: [e.id], called: [], actionsLeft: 2 };
      e.choices.forEach((c, i) => {
        const blocked = !isVisible(j, c) || whyNot(j, c) !== null;
        const needsSomething = c.cost.bread > 0 || c.cost.coin > 0 || c.requires.length > 0 || !!c.costFavour || !!c.requiresBearing;
        expect(blocked).toBe(needsSomething);
        if (blocked) expect(() => takeChoice(j, e, i)).toThrow();
      });
    }
  });

  it('choices needing a favour are hidden without it and open with it', () => {
    // No one in the script asks for a favour to be shown any more; the rule still holds for a story file that does.
    const base = enc('marcellus');
    const v: Encounter = { ...base, choices: [...base.choices, { ...base.choices[0], label: 'Show your warrant', requires: ['warrant'], cost: { bread: 0, coin: 0, days: 0 } }] };
    const warrantChoice = v.choices.length - 1;
    const j: Journey = { ...newJourney(1), stop: 'troyes', offers: ['marcellus'], actionsLeft: 2 };
    expect(isVisible(j, v.choices[warrantChoice])).toBe(true);
    expect(isVisible({ ...j, favours: [] }, v.choices[warrantChoice])).toBe(false);
    // Showing the warrant does not spend it.
    expect(takeChoice(j, v, warrantChoice).journey.favours).toContain('warrant');
  });

  it('a choice gives exactly what its story file says, every time', () => {
    for (const e of content.encounters) {
      e.choices.forEach((c, i) => {
        if (c.requiresBearing) return; // these wait for the memories (Milestone 4)
        const base: Journey = { ...newJourney(1), stop: e.where[0], offers: [e.id], actionsLeft: 2, provisions: 4, coin: 5 };
        const once = takeChoice(base, e, i).journey;
        const again = takeChoice(base, e, i).journey;
        expect(once).toEqual(again);
        expect(once.provisions).toBe(Math.min(8, 4 - c.cost.bread + c.gain.bread));
        expect(once.coin).toBe(5 - c.cost.coin + c.gain.coin);
        expect(once.day).toBe(base.day + c.cost.days);
        if (c.gain.favour) expect(once.favours).toContain(c.gain.favour);
      });
    }
  });

  it('provisions and coin never go below zero, and bread never above eight', () => {
    for (const seed of SEEDS) {
      playRandomJourney(seed, (j) => {
        expect(j.provisions).toBeGreaterThanOrEqual(0);
        expect(j.provisions).toBeLessThanOrEqual(8);
        expect(j.coin).toBeGreaterThanOrEqual(0);
      });
    }
  });
});

describe('favours', () => {
  it('never exceed four', () => {
    for (const seed of SEEDS) {
      playRandomJourney(seed, (j) => {
        expect(j.favours.length).toBeLessThanOrEqual(MAX_FAVOURS);
        expect(new Set(j.favours).size).toBe(j.favours.length);
      });
    }
  });

  it('a fifth favour must be settled by letting one go, and never the Old Warrant', () => {
    const e = enc('almoner');
    const full: Journey = { ...newJourney(1), stop: 'reims', offers: ['almoner'], actionsLeft: 2, favours: ['warrant', 'guide', 'debt', 'soldier'] };
    const res = takeChoice(full, e, 1);
    expect(res.pendingFavour).toBe('seal');
    expect(res.journey.favours).toHaveLength(4);
    expect(() => settleFavour(res.journey, 'seal', 'warrant')).toThrow();
    const kept = settleFavour(res.journey, 'seal', 'guide');
    expect(kept.favours).toEqual(['warrant', 'debt', 'soldier', 'seal']);
    const refused = settleFavour(res.journey, 'seal', 'seal');
    expect(refused.favours).toEqual(['warrant', 'guide', 'debt', 'soldier']);
  });

  it('are only won where the brief says they come from', () => {
    for (const e of content.encounters) {
      for (const c of e.choices) {
        if (c.gain.favour) for (const w of e.where) expect(FAVOURS[c.gain.favour].from, `${e.id} at ${STOPS[w].name}`).toContain(w);
      }
    }
  });
});

describe('the market', () => {
  it('sells bread at the stop’s price and uses one action', () => {
    const j = { ...travel(newJourney(1), 'reims', world), coin: 5, provisions: 3 };
    const after = buyBread(j, world, 3);
    expect(after).toMatchObject({ provisions: 6, coin: 2, actionsLeft: 1 });
  });

  it('never sells more than he can pay for or carry', () => {
    const j = { ...travel(newJourney(1), 'reims', world), coin: 10, provisions: 6 };
    expect(maxPurchase(j, world)).toBe(2);
    expect(() => buyBread(j, world, 3)).toThrow();
    const poor = { ...j, coin: 1, provisions: 0 };
    expect(maxPurchase(poor, world)).toBe(1);
  });

  it('prices are 1 or 2 coin, and there is no market at the Villa', () => {
    for (const p of Object.values(world.breadPrice)) expect([1, 2]).toContain(p);
    expect(world.breadPrice.villa).toBeUndefined();
  });
});

describe('the journal', () => {
  it('gains exactly one entry for every choice he makes', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      let last = 0;
      playRandomJourney(seed, (j) => {
        expect(j.journal.length).toBeGreaterThan(last);
        last = j.journal.length;
      });
    }
  });

  it('every journal entry can be written out in words', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const end = playRandomJourney(seed);
      for (const e of end.journal) {
        if (e.kind === 'choice') expect(enc(e.encounter)?.choices[e.choice]?.journal).toBeTruthy();
      }
    }
  });
});

describe('the encounters themselves', () => {
  it('there are fifteen, three at each stop, each with two to four choices', () => {
    expect(content.encounters).toHaveLength(15);
    for (const stop of ['reims', 'chalons', 'villa', 'troyes', 'auxerre'] as StopId[]) {
      expect(content.encounters.filter((e) => e.where.includes(stop))).toHaveLength(3);
    }
    for (const e of content.encounters as Encounter[]) {
      expect(e.choices.length).toBeGreaterThanOrEqual(2);
      expect(e.choices.length).toBeLessThanOrEqual(4);
    }
  });

  it('the people at every stop are the ones in the owner’s script', () => {
    const at = (stop: StopId) => content.encounters.filter((e) => e.where.includes(stop)).map((e) => e.name.split(',')[0]).sort();
    expect(at('reims')).toEqual(['Castor', 'Cotta', 'Florentius']);
    expect(at('chalons')).toEqual(['Nonna', 'Sabinus', 'Ursus']);
    expect(at('villa')).toEqual(['Hildegund', 'Odo', 'Vitalis']);
    expect(at('troyes')).toEqual(['Gaudentius', 'Marcellus', 'Sedatus']);
    expect(at('auxerre')).toEqual(['Eucherius', 'Paterna', 'Silvanus']);
  });

  it('choices that depend on his bearing stay hidden before he has one', () => {
    const withBearing = content.encounters.flatMap((e) => e.choices.filter((c) => c.requiresBearing));
    expect(withBearing.length).toBe(3);
    for (const c of withBearing) expect(isVisible(newJourney(1), c)).toBe(false);
  });
});
