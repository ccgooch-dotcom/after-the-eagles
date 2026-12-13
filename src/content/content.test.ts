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
      if (id === 'soissons') continue; // told by the introduction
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

describe('the introduction', () => {
  it('has six pages, the first titled, the last ending with [Set out]', () => {
    expect(content.intro).toHaveLength(6);
    expect(content.intro[0].title).toBe('Soissons, 486');
    expect(content.intro[5].button).toBe('Set out');
  });

  it('matches docs/STORY.md word for word', async () => {
    const { readFileSync } = await import('node:fs');
    const story = readFileSync(new URL('../../docs/STORY.md', import.meta.url), 'utf8');
    const intro = readFileSync(new URL('../../content/intro.md', import.meta.url), 'utf8');
    // The introduction runs from its first page to the next "## " section of the script (or the end).
    const rest = story.slice(story.indexOf('### Page 1'));
    const end = rest.search(/^## /m);
    const fromStory = (end === -1 ? rest : rest.slice(0, end)).replace(/^### /gm, '## ').trim();
    const fromGame = intro.slice(intro.indexOf('## Page 1')).trim();
    expect(fromGame).toBe(fromStory);
  });
});
