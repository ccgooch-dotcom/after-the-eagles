// Milestone 5: the balance pass. Thousands of journeys are played by the real rules, carefully and
// carelessly, to check the brief's promises for the finished journey.
import { describe, expect, it } from 'vitest';
import { world } from '../content/content';
import { LETTER_IDS } from './crossings';
import { allDelivered, playAtRandom, playCarefully, randomSource } from './sim';
import { dayBand, newJourney, rememberJourney, travel, type Journey } from './rules';
import { STOPS, type StopId } from './road';

const JOURNEYS = 1000;

describe('the balance of a journey', () => {
  it('lets a careful player arrive with all three letters delivered, every time', () => {
    const rnd = randomSource(1);
    for (let seed = 0; seed < JOURNEYS; seed++) {
      const j = playCarefully(seed, world, rnd);
      expect(j.finished, `journey ${seed}`).toBe(true);
      expect(allDelivered(j, world), `journey ${seed}`).toBe(true);
    }
  });

  it('almost never lets a careless player do the same', () => {
    const rnd = randomSource(2);
    let all = 0;
    for (let seed = 0; seed < JOURNEYS; seed++) if (allDelivered(playAtRandom(seed, world, rnd), world)) all++;
    expect(all / JOURNEYS).toBeLessThan(0.05);
  });

  it('gives careful journeys of every length band, mostly short ones', () => {
    const rnd = randomSource(3);
    const bands = [0, 0, 0];
    let hungry = 0;
    for (let seed = 0; seed < JOURNEYS; seed++) {
      const j = playCarefully(seed, world, rnd);
      bands[dayBand(j)]++;
      if (j.journal.some((e) => e.kind === 'arrive' && e.hungry)) hungry++;
    }
    // 17 days or fewer for most careful journeys; the longer bands still happen.
    expect(bands[0] / JOURNEYS).toBeGreaterThan(0.5);
    expect(bands[1]).toBeGreaterThan(0);
    // Bread is a real concern even for a careful player, but not a constant one.
    expect(hungry / JOURNEYS).toBeGreaterThan(0.05);
    expect(hungry / JOURNEYS).toBeLessThan(0.5);
  });

  it('lets a careless player take a long time', () => {
    const rnd = randomSource(4);
    const bands = [0, 0, 0];
    for (let seed = 0; seed < JOURNEYS; seed++) bands[dayBand(playAtRandom(seed, world, rnd))]++;
    expect(bands[2]).toBeGreaterThan(JOURNEYS / 20);
  });
});

describe('two journeys in a row', () => {
  /** Walk the same road with no choices, to see who is offered at each stop. */
  function walk(j: Journey, road: StopId[]): Record<string, string[]> {
    const offered: Record<string, string[]> = {};
    for (const to of road) {
      j = travel(j, to, world);
      if (to !== 'autun') offered[to] = j.offers;
    }
    return offered;
  }
  const ROADS: StopId[][] = [
    ['reims', 'chalons', 'troyes', 'auxerre', 'autun'],
    ['reims', 'villa', 'troyes', 'auxerre', 'autun'],
  ];

  it('always give at least one letter a different fate', () => {
    for (let seed = 0; seed < 500; seed++) {
      const first = newJourney(seed);
      const second = newJourney(seed + 1, rememberJourney(first));
      expect(LETTER_IDS.some((l) => first.fates[l] !== second.fates[l]), `seeds ${seed}`).toBe(true);
    }
  });

  it('offer someone new at every stop where only two of three are offered', () => {
    for (let seed = 0; seed < 300; seed++)
      for (const road of ROADS)
        for (const road2 of ROADS) {
          let first = newJourney(seed);
          for (const to of road) first = travel(first, to, world);
          const before = walk(newJourney(seed), road);
          const after = walk(newJourney(seed * 7 + 3, rememberJourney(first)), road2);
          for (const stop of road2.slice(1, -1)) {
            const fresh = after[stop].filter((p) => !Object.values(before).flat().includes(p));
            expect(fresh.length, `seed ${seed}, ${STOPS[stop].name}`).toBeGreaterThan(0);
          }
        }
  });

  it('still never offer anyone twice on one journey', () => {
    let j = newJourney(5, { fates: { summons: 0, mother: 0, will: 0 }, offered: ['culvert', 'sedatus', 'paterna'] });
    const seen: string[] = [];
    for (const to of ROADS[0]) {
      j = travel(j, to, world);
      expect(j.offers.some((p) => seen.includes(p))).toBe(false);
      seen.push(...j.offers);
    }
  });
});
