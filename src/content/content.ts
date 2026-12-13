// Loads every story file and checks it against what the game needs.
// The automated tests run this, and the game is not built if anything is wrong.
import { LEGS, START, STOP_ORDER, legName, type Leg, type StopId } from '../game/road';
import { ContentError, expectSections, parseDoc } from './parse';

export interface StopText {
  latin: string;
  modern: string;
  underRome: string[];
  now: string[];
}

export interface IntroPage {
  title?: string;
  paragraphs: string[];
  /** The button label given in [square brackets], if any. */
  button?: string;
}

export interface Content {
  intro: IntroPage[];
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
    if (id === START) {
      // Soissons is told by the introduction; its file only gives the names.
      expectSections(file, doc, []);
      stops[id] = { latin: doc.title, modern, underRome: [], now: [] };
      continue;
    }
    expectSections(file, doc, ['Under Rome', 'Now'], { maxWords: 90 });
    stops[id] = { latin: doc.title, modern, underRome: doc.sections['Under Rome'], now: doc.sections['Now'] };
  }

  const introFile = 'intro.md';
  if (!(introFile in files)) throw new ContentError(`${introFile} is missing`);
  const introDoc = parseDoc(introFile, files[introFile]);
  const intro: IntroPage[] = [];
  Object.entries(introDoc.sections).forEach(([heading, paras], i) => {
    const m = /^Page (\d+)(?::\s*(.+))?$/.exec(heading);
    if (!m) throw new ContentError(`${introFile}: "## ${heading}" should be "## Page ${i + 1}" (a title may follow a colon)`);
    if (Number(m[1]) !== i + 1) throw new ContentError(`${introFile}: "## ${heading}" is out of order; expected Page ${i + 1}`);
    const paragraphs = [...paras];
    let button: string | undefined;
    const last = paragraphs[paragraphs.length - 1];
    const b = last ? /^\[(.+)\]$/.exec(last) : null;
    if (b) {
      button = b[1].trim();
      paragraphs.pop();
    }
    if (paragraphs.some((p) => /^\[.*\]$/.test(p))) {
      throw new ContentError(`${introFile}: "## ${heading}": a [button label] must be the last line of its page`);
    }
    if (paragraphs.length === 0) throw new ContentError(`${introFile}: "## ${heading}" has no text`);
    const words = paragraphs.join(' ').split(/\s+/).length;
    if (words >= 90) throw new ContentError(`${introFile}: "## ${heading}" has ${words} words; pages stay under 90`);
    if ((paragraphs.join(' ').match(/\*/g) ?? []).length % 2) {
      throw new ContentError(`${introFile}: "## ${heading}" has an unclosed *italic* mark`);
    }
    intro.push({ title: m[2]?.trim(), paragraphs, button });
  });
  if (intro.length === 0) throw new ContentError(`${introFile} has no pages`);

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
    intro,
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
