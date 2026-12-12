// Loads every story file and checks it against what the game needs.
// The automated tests run this, and the game is not built if anything is wrong.
import { LEGS, STOP_ORDER, legName, type Leg, type StopId } from '../game/road';
import { ContentError, expectSections, parseDoc } from './parse';

export interface StopText {
  latin: string;
  modern: string;
  underRome: string[];
  now: string[];
}

export interface Content {
  stops: Record<StopId, StopText>;
  rumours: Map<Leg, string>;
  messages: { hungry: string[]; roadSoFar: string[] };
}

/** Builds the content from file texts, keyed by their path inside content/ (e.g. "stops/reims.md"). */
export function buildContent(files: Record<string, string>): Content {
  const stops = {} as Record<StopId, StopText>;
  const stopFiles = Object.keys(files).filter((f) => f.startsWith('stops/'));
  for (const f of stopFiles) {
    const id = f.slice('stops/'.length).replace(/\.md$/, '');
    if (!(STOP_ORDER as string[]).includes(id)) {
      throw new ContentError(`${f}: there is no stop called "${id}" (expected one of: ${STOP_ORDER.join(', ')})`);
    }
  }
  for (const id of STOP_ORDER) {
    const file = `stops/${id}.md`;
    if (!(file in files)) throw new ContentError(`${file} is missing`);
    const doc = parseDoc(file, files[file]);
    const modern = doc.fields['Modern name'];
    if (!modern) throw new ContentError(`${file}: missing the line "Modern name: ..."`);
    expectSections(file, doc, ['Under Rome', 'Now'], { maxWords: 90 });
    stops[id] = { latin: doc.title, modern, underRome: doc.sections['Under Rome'], now: doc.sections['Now'] };
  }

  const legsFile = 'legs.md';
  if (!(legsFile in files)) throw new ContentError(`${legsFile} is missing`);
  const legsDoc = parseDoc(legsFile, files[legsFile]);
  expectSections(legsFile, legsDoc, LEGS.map(legName), { maxWords: 30 });
  const rumours = new Map<Leg, string>();
  for (const leg of LEGS) {
    const paras = legsDoc.sections[legName(leg)];
    if (paras.length !== 1) throw new ContentError(`${legsFile}: "## ${legName(leg)}" should be a single line of rumour`);
    rumours.set(leg, paras[0]);
  }

  const msgFile = 'messages.md';
  if (!(msgFile in files)) throw new ContentError(`${msgFile} is missing`);
  const msg = parseDoc(msgFile, files[msgFile]);
  expectSections(msgFile, msg, ['Arriving hungry', 'The road so far'], { maxWords: 90 });
  if (!msg.sections['The road so far'].join(' ').includes('{days}')) {
    throw new ContentError(`${msgFile}: "## The road so far" must include {days}, where the number of days goes`);
  }

  // Catch placeholders that would show up as raw text.
  for (const [f, text] of Object.entries(files)) {
    const odd = /\{(?!days\})[^}]*\}/.exec(text);
    if (odd) throw new ContentError(`${f}: "${odd[0]}" is not a placeholder the game knows`);
  }

  return {
    stops,
    rumours,
    messages: { hungry: msg.sections['Arriving hungry'], roadSoFar: msg.sections['The road so far'] },
  };
}

const raw = import.meta.glob('/content/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const files = Object.fromEntries(
  Object.entries(raw)
    .map(([path, text]) => [path.replace(/^\/content\//, ''), text] as const)
    .filter(([path]) => path !== 'README.md'),
);

export const content: Content = buildContent(files);
