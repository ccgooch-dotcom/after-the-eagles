// Milestone 4: memories and bearing, the letters' fates and deliveries, the unsent letter, and the ending.
import { describe, expect, it } from 'vitest';
import { content, world } from '../content/content';
import { journalText } from '../screens/journalText';
import { LETTER_IDS, type LetterId } from './crossings';
import { BEARINGS, type Bearing } from './encounters';
import { assembleEnding, letterLine } from './ending';
import { END, type StopId } from './road';
import {
  canDeliver,
  carryMemory,
  chooseFates,
  chooseOwnLetter,
  dayBand,
  deliver,
  deliveryChoices,
  dominantBearing,
  isVisible,
  letterHere,
  newJourney,
  nextAtEnd,
  pendingMemory,
  takeChoice,
  travel,
  type Journey,
  type LetterState,
} from './rules';
import { deserialise, serialise } from './save';

/** A journey that has just arrived at a stop (by walking there from the stop before it). */
function arrivedAt(stop: StopId, holds: Partial<Journey> = {}, seed = 7): Journey {
  const before: Record<StopId, StopId> = {
    soissons: 'soissons',
    reims: 'soissons',
    chalons: 'reims',
    villa: 'reims',
    troyes: 'chalons',
    auxerre: 'troyes',
    autun: 'auxerre',
  };
  const j = { ...newJourney(seed), stop: before[stop], provisions: 6, coin: 10, ...holds };
  return travel(j, stop, world);
}

const withBearing = (j: Journey, ...bearings: Bearing[]): Journey => ({
  ...j,
  memories: bearings.map((bearing, i) => ({ id: `m${i}`, bearing })),
});

describe('letters have fates', () => {
  it('two journeys can give the same letter different fates', () => {
    for (const l of LETTER_IDS) {
      const seen = new Set(Array.from({ length: 40 }, (_, s) => chooseFates(s + 1)[l]));
      expect(seen.size, l).toBe(2);
    }
  });

  it('the same journey keeps the same fates', () => {
    expect(newJourney(12).fates).toEqual(newJourney(12).fates);
  });

  it('each letter offers different choices in its two fates, and its scene differs', () => {
    for (const l of LETTER_IDS) {
      const story = world.letterStories[l];
      const [a, b] = [0, 1].map((f) => deliveryChoices({ ...newJourney(1), fates: { ...newJourney(1).fates, [l]: f } }, world, l));
      expect(a.map((c) => c.label)).not.toEqual(b.map((c) => c.label));
      expect(story.scenes[story.fates[0]]).not.toEqual(story.scenes[story.fates[1]]);
    }
  });
});

describe('memories and bearing', () => {
  it('a memory waits at each stop on the road, and plays once', () => {
    for (const stop of ['reims', 'chalons', 'villa', 'troyes', 'auxerre'] as StopId[]) {
      const j = arrivedAt(stop);
      const memory = pendingMemory(j, world);
      expect(memory?.where, stop).toBe(stop);
      const after = carryMemory(j, world, memory!.id, 'shame');
      expect(pendingMemory(after, world)).toBeUndefined();
      expect(after.memories).toEqual([{ id: memory!.id, bearing: 'shame' }]);
      expect(after.actionsLeft).toBe(j.actionsLeft);
      expect(journalText(after.journal[after.journal.length - 1])).toBe(memory!.closings.shame.journal);
    }
    expect(pendingMemory(arrivedAt('autun'), world)).toBeUndefined();
  });

  it('each memory offers three ways to carry it, and each closing passage differs', () => {
    expect(content.memories).toHaveLength(5);
    for (const m of content.memories) {
      const texts = BEARINGS.map((b) => m.closings[b].text.join(' '));
      expect(new Set(texts).size, m.id).toBe(3);
      expect(new Set(BEARINGS.map((b) => m.closings[b].journal)).size, m.id).toBe(3);
      expect(m.pages[m.pages.length - 1].at(-1)).toMatch(/How do you carry this\?$/);
    }
  });

  it('his bearing is the one chosen most, with ties going to the most recent', () => {
    const j = newJourney(1);
    expect(dominantBearing(j)).toBeUndefined();
    expect(dominantBearing(withBearing(j, 'pride'))).toBe('pride');
    expect(dominantBearing(withBearing(j, 'pride', 'shame'))).toBe('shame');
    expect(dominantBearing(withBearing(j, 'pride', 'shame', 'pride'))).toBe('pride');
    expect(dominantBearing(withBearing(j, 'grief', 'grief', 'shame', 'pride'))).toBe('grief');
  });

  it('choices that need a bearing appear only with that bearing', () => {
    const cotta = content.encounters.find((e) => e.id === 'cotta')!;
    const ferry = cotta.choices.find((c) => c.requiresBearing === 'grief')!;
    const j = newJourney(1);
    expect(isVisible(j, ferry)).toBe(false);
    expect(isVisible(withBearing(j, 'pride'), ferry)).toBe(false);
    expect(isVisible(withBearing(j, 'grief'), ferry)).toBe(true);
  });

  it('arrivals in the journal take on his bearing', () => {
    const j = withBearing(arrivedAt('reims'), 'pride');
    const next = travel({ ...j, stop: 'chalons', provisions: 6 }, 'troyes', world);
    const entry = next.journal[next.journal.length - 1];
    expect(entry).toMatchObject({ kind: 'arrive', bearing: 'pride' });
    expect(journalText(entry)).toBe(content.messages.journalArriveAs.pride.arrive.replace('{place}', content.stops.troyes.latin));
  });
});

describe('knowledge', () => {
  it('visiting the Villa means he saw who lives on the estate', () => {
    expect(arrivedAt('villa').knowledge).toContain('saw who lives on the estate');
    expect(arrivedAt('chalons').knowledge).toEqual([]);
  });

  it('asking the family how they came by the house tells him the old master left of his own accord', () => {
    const hearth = content.encounters.find((e) => e.id === 'hearth')!;
    const i = hearth.choices.findIndex((c) => c.setsKnowledge);
    const j = { ...arrivedAt('villa'), offers: ['hearth'] };
    expect(takeChoice(j, hearth, i).journey.knowledge).toContain('the old master left of his own accord');
  });

  it("the will's choices that need knowledge appear only with it", () => {
    const gated = world.letterStories.will.choices.filter((c) => c.requiresKnowledge);
    expect(gated.length).toBeGreaterThan(0);
    const j = newJourney(1);
    for (const c of gated) {
      expect(isVisible(j, c)).toBe(false);
      expect(isVisible({ ...j, knowledge: [c.requiresKnowledge!] }, c)).toBe(true);
    }
  });
});

describe('deliveries', () => {
  it('the summons is delivered at Troyes, as one of the stop’s actions', () => {
    const j = arrivedAt('troyes');
    expect(letterHere(j, world)).toBe('summons');
    const label = deliveryChoices(j, world, 'summons')[0].label;
    const after = deliver(j, world, 'summons', label);
    expect(after.actionsLeft).toBe(j.actionsLeft - 1);
    expect(after.letters.summons).toBe('settled');
    expect(after.outcomes.summons).toBe(label);
    expect(letterHere(after, world)).toBeUndefined();
    expect(journalText(after.journal[after.journal.length - 1])).not.toBe('');
  });

  it('a letter cannot be delivered elsewhere, twice, after it is lost, or with no time left', () => {
    expect(canDeliver(arrivedAt('chalons'), world, 'summons')).toBe(false);
    expect(canDeliver(arrivedAt('troyes', { letters: { summons: 'marne', mother: 'carried', will: 'carried' } }), world, 'summons')).toBe(false);
    expect(canDeliver({ ...arrivedAt('troyes'), actionsLeft: 0 }, world, 'summons')).toBe(false);
    expect(canDeliver(arrivedAt('auxerre'), world, 'mother')).toBe(true);
  });

  it('every delivery choice can be taken when visible and affordable, and gives its ending', () => {
    for (const l of LETTER_IDS) {
      for (const fate of [0, 1] as const) {
        const base = arrivedAt(world.letterStories[l].where, { fates: { summons: fate, mother: fate, will: fate } });
        const j = { ...base, knowledge: ['saw who lives on the estate', 'the old master left of his own accord'] };
        for (const c of deliveryChoices(j, world, l)) {
          const after = deliver(j, world, l, c.label);
          expect(letterLine(world.letterStories[l], after)).toBe(c.ending);
        }
      }
    }
  });

  it('at Autun: the will first, then his own letter, then the ending; delivering there takes no action', () => {
    let j = arrivedAt('autun');
    expect(j.finished).toBe(true);
    expect(nextAtEnd(j, world)).toEqual({ step: 'deliver', letter: 'will' });
    j = deliver(j, world, 'will', deliveryChoices(j, world, 'will').find((c) => !c.requiresKnowledge)!.label);
    expect(nextAtEnd(j, world)).toEqual({ step: 'own letter' });
    j = chooseOwnLetter(j, world, world.ownLetterChoices[2]);
    expect(nextAtEnd(j, world)).toEqual({ step: 'ending' });
    expect(() => chooseOwnLetter(j, world, world.ownLetterChoices[0])).toThrow();
  });

  it('if the will was lost on the road, Autun goes straight to his own letter', () => {
    const j = arrivedAt('autun', { letters: { summons: 'carried', mother: 'carried', will: 'march' } });
    expect(nextAtEnd(j, world)).toEqual({ step: 'own letter' });
  });
});

describe('the ending', () => {
  /** Every way a letter's story can end: each choice in each fate, lost at either crossing, or never delivered. */
  function outcomes(l: LetterId): { state: LetterState; fate: 0 | 1; label?: string }[] {
    const story = world.letterStories[l];
    const list: { state: LetterState; fate: 0 | 1; label?: string }[] = [];
    for (const fate of [0, 1] as const) {
      for (const c of story.choices.filter((x) => x.fate === story.fates[fate])) list.push({ state: 'settled', fate, label: c.label });
    }
    list.push({ state: 'marne', fate: 0 }, { state: 'march', fate: 0 });
    if (story.where !== END) list.push({ state: 'carried', fate: 0 });
    return list;
  }

  const DAYS = [15, 20, 26];

  it('every combination of letter outcomes, bearing, days and his own letter gives a complete ending', () => {
    let count = 0;
    const base = arrivedAt('autun');
    for (const s of outcomes('summons'))
      for (const m of outcomes('mother'))
        for (const w of outcomes('will'))
          for (const bearing of BEARINGS)
            for (const days of DAYS)
              for (const unsent of world.ownLetterChoices) {
                const j: Journey = {
                  ...withBearing(base, bearing),
                  day: days + 1,
                  letters: { summons: s.state, mother: m.state, will: w.state },
                  fates: { summons: s.fate, mother: m.fate, will: w.fate },
                  outcomes: { ...(s.label ? { summons: s.label } : {}), ...(m.label ? { mother: m.label } : {}), ...(w.label ? { will: w.label } : {}) },
                  unsent,
                };
                const pages = assembleEnding(content.ending, content.letterStories, j);
                expect(pages).toHaveLength(3);
                expect(pages[1]).toHaveLength(3);
                for (const page of pages) {
                  expect(page.length).toBeGreaterThan(0);
                  for (const p of page) {
                    if (!p.trim() || p.includes('{') || p.includes('}')) {
                      throw new Error(`Missing text: ${JSON.stringify({ s, m, w, bearing, days, unsent, p })}`);
                    }
                  }
                }
                count++;
              }
    expect(count).toBeGreaterThan(10000);
  });

  it('the days fall into three bands', () => {
    const j = newJourney(1);
    expect(DAYS.map((d) => dayBand({ ...j, day: d + 1 }))).toEqual([0, 1, 2]);
    expect([17, 18, 22, 23].map((d) => dayBand({ ...j, day: d + 1 }))).toEqual([0, 1, 1, 2]);
  });

  it('reads differently for different bearings, and mentions what became of each letter', () => {
    const j = { ...arrivedAt('autun'), unsent: world.ownLetterChoices[0] };
    const endings = BEARINGS.map((b) => assembleEnding(content.ending, content.letterStories, withBearing(j, b)));
    expect(new Set(endings.map((e) => e[0].join(' '))).size).toBe(3);
    expect(new Set(endings.map((e) => e[2].join(' '))).size).toBe(3);
    // Still carrying the summons and the mother's letter: they were never delivered.
    expect(endings[0][1][0]).toBe(world.letterStories.summons.endings.undelivered);
    expect(endings[0][1][1]).toBe(world.letterStories.mother.endings.undelivered);
  });

  it('a journey with no memories met still ends, in grief', () => {
    const j = { ...arrivedAt('autun'), unsent: world.ownLetterChoices[1] };
    expect(assembleEnding(content.ending, content.letterStories, j)[0][0]).toBe(content.ending.opening.grief[0]);
  });
});

describe('saving the satchel’s stories', () => {
  it('a journey with memories, deliveries and knowledge comes back exactly', () => {
    let j = arrivedAt('troyes');
    j = carryMemory(j, world, pendingMemory(j, world)!.id, 'grief');
    j = deliver(j, world, 'summons', deliveryChoices(j, world, 'summons')[0].label);
    j = { ...j, knowledge: ['saw who lives on the estate'] };
    const loaded = deserialise(serialise(j, { screen: 'delivery', letter: 'summons', choice: j.outcomes.summons! }));
    expect(loaded?.journey).toEqual(j);
    expect(loaded?.view).toEqual({ screen: 'delivery', letter: 'summons', choice: j.outcomes.summons });
  });

  it('the new screens are remembered', () => {
    const j = arrivedAt('autun');
    for (const view of [
      { screen: 'memory', id: 'flavia', page: 1 },
      { screen: 'memory', id: 'flavia', chosen: true },
      { screen: 'unsent' },
      { screen: 'unsent', chosen: true },
      { screen: 'ending', page: 2 },
    ] as const) {
      expect(deserialise(serialise(j, view))?.view).toEqual(view);
    }
  });

  it('a journey saved before this version carries on: fates from its seed, and the Villa remembered', () => {
    const j = arrivedAt('troyes');
    const { fates, memories, knowledge, outcomes, ...old } = j;
    const oldMilestone = { ...old, milestone: undefined };
    const text = JSON.stringify({ version: 3, journey: { ...old, route: ['soissons', 'reims', 'villa', 'troyes'], milestone: oldMilestone }, view: { screen: 'here' } });
    const loaded = deserialise(text)!;
    expect(loaded.journey.fates).toEqual(chooseFates(j.seed));
    expect(loaded.journey.memories).toEqual([]);
    expect(loaded.journey.knowledge).toEqual(['saw who lives on the estate']);
    expect(loaded.journey.outcomes).toEqual({});
    expect(loaded.journey.milestone?.fates).toEqual(chooseFates(j.seed));
    void [fates, memories, knowledge, outcomes];
  });

  it('a broken satchel story is not trusted', () => {
    const j = newJourney(3);
    for (const bad of [
      { ...j, fates: { summons: 2, mother: 0, will: 0 } },
      { ...j, memories: [{ id: 'station', bearing: 'joy' }] },
      { ...j, knowledge: [5] },
      { ...j, outcomes: { letterbox: 'Burn it' } },
    ]) {
      expect(deserialise(JSON.stringify({ version: 4, journey: bad, view: { screen: 'stop' } }))).toBeNull();
    }
  });
});
