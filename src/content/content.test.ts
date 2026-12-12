import { describe, expect, it } from 'vitest';
import { LEGS, STOP_ORDER } from '../game/road';
import { buildContent, content } from './content';
import { ContentError, parseDoc } from './parse';

describe('the story files', () => {
  it('all pass the content check, with text for every stop and every leg', () => {
    for (const id of STOP_ORDER) {
      const s = content.stops[id];
      expect(s.latin).toBeTruthy();
      expect(s.modern).toBeTruthy();
      expect(s.underRome.length).toBeGreaterThan(0);
      expect(s.now.length).toBeGreaterThan(0);
    }
    for (const leg of LEGS) expect(content.rumours.get(leg)).toBeTruthy();
    expect(content.messages.hungry.length).toBeGreaterThan(0);
  });
});

describe('the content check catches mistakes', () => {
  it('a missing section', () => {
    const doc = parseDoc('t.md', '# A\nModern name: B\n\n## Under Rome\nText.');
    expect(doc.sections['Under Rome']).toEqual(['Text.']);
    expect(() =>
      buildContent({ 'stops/soissons.md': '# A\nModern name: B\n\n## Under Rome\nText.' }),
    ).toThrow(ContentError);
  });

  it('a misspelled heading marker', () => {
    expect(() => parseDoc('t.md', '# A\n##Under Rome\nText.')).toThrow(/space after/);
  });

  it('paragraphs are split on blank lines and joined within', () => {
    const doc = parseDoc('t.md', '# A\n## S\nOne\ntwo.\n\nThree.');
    expect(doc.sections.S).toEqual(['One two.', 'Three.']);
  });
});
