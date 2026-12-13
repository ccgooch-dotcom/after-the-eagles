import { splitCondition } from '../game/conditions';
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
      expect(s.pages.length > 0 || (s.underRome.length > 0 && s.now.length > 0)).toBe(true);
      if (id !== 'autun') expect(s.ask?.text.length, id).toBeGreaterThan(0);
    }
    // Reims, Châlons and the Villa are told in pages, from the owner's script.
    for (const id of ['reims', 'chalons', 'villa'] as const) expect(content.stops[id].pages).toHaveLength(2);
    expect(content.stops.villa.pages[1].ifLost?.letter).toBe('will');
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
    const fromStory = (end === -1 ? rest : rest.slice(0, end)).replace(/^### /gm, '## ').trim().replace(/\n+---$/, '');
    const fromGame = intro.slice(intro.indexOf('## Page 1')).trim();
    expect(fromGame).toBe(fromStory);
  });
});

describe('approved text', () => {
  it('every paragraph of an approved file, or one copied from the script for review, appears word for word in docs/STORY.md', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const story = readFileSync(new URL('../../docs/STORY.md', import.meta.url), 'utf8');
    const dir = new URL('../../content/', import.meta.url);
    const files = [
      ...['stops', 'encounters', 'crossings', 'memories', 'letters'].flatMap((d) => readdirSync(new URL(`${d}/`, dir)).map((f) => `${d}/${f}`)),
      'ending.md',
      'legs.md',
    ];
    let checked = 0;
    for (const f of files) {
      const text = readFileSync(new URL(f, dir), 'utf8');
      if (!/^Status: Approved/m.test(text) && !/^Source: docs\/STORY\.md/m.test(text)) continue;
      const doc = parseDoc(f, text, ['Cost', 'Gain', 'Requires', 'Requires bearing', 'Requires knowledge', 'Sets knowledge', 'Journal', 'Reveals', 'Needs', 'Price', 'Group', 'Deadly', 'Letter']);
      for (const [name, paras] of Object.entries(doc.sections)) {
        for (const p of paras.map((x) => splitCondition(x).text)) {
          expect(story.includes(p), `${f}, "## ${name}": "${p.slice(0, 60)}…"`).toBe(true);
          checked++;
        }
      }
      // the person's hint, as shown in the list
      if (doc.fields['Hint']) expect(story).toContain(`Hint shown in the list: ${doc.fields['Hint']}`);
    }
    expect(checked).toBeGreaterThan(300);
  });
});
