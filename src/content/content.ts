// Loads every story file and checks it against what the game needs.
// The automated tests run this, and the game is not built if anything is wrong.
import type { Amounts, Choice, Encounter } from '../game/encounters';
import { FAVOURS, FAVOUR_IDS, favourByName, type FavourId } from '../game/favours';
import { LEGS, START, STOPS, STOP_ORDER, legName, type Leg, type StopId } from '../game/road';
import type { World } from '../game/rules';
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

export interface Letter {
  title: string;
  text: string;
}

export interface Content {
  intro: IntroPage[];
  stops: Record<StopId, StopText>;
  rumours: Map<Leg, string>;
  messages: {
    hungry: string[];
    roadSoFar: string[];
    journalArrive: string;
    journalArriveHungry: string;
    journalBuy: string;
    journalDrop: string;
  };
  encounters: Encounter[];
  favours: Record<FavourId, string>;
  letters: Letter[];
  breadPrice: Partial<Record<StopId, number>>;
  /** Files whose "Status:" line says Draft (not yet approved by the owner). */
  drafts: string[];
}

const MESSAGE_SECTIONS = [
  'Arriving hungry',
  'The road so far',
  'Journal: arriving',
  'Journal: arriving hungry',
  'Journal: buying bread',
  'Journal: letting a favour go',
];

/** The placeholders each message may use. */
const PLACEHOLDERS: Record<string, string[]> = {
  'The road so far': ['days'],
  'Journal: arriving': ['place'],
  'Journal: arriving hungry': ['place'],
  'Journal: buying bread': ['bread', 'coin'],
  'Journal: letting a favour go': ['favour'],
};

function stopByName(file: string, name: string): StopId {
  const n = name.trim().toLowerCase().replace(/^the /, '');
  const id = STOP_ORDER.find((s) => STOPS[s].name.toLowerCase().replace(/^the /, '') === n);
  if (!id) throw new ContentError(`${file}: "${name}" is not a stop (use: ${STOP_ORDER.map((s) => STOPS[s].name).join(', ')})`);
  return id;
}

/** Reads "2 bread, 1 coin, 1 day" and favour names. */
function readAmounts(file: string, where: string, text: string | undefined, allowFavour: boolean) {
  const amounts: Amounts = { bread: 0, coin: 0, days: 0 };
  let favour: FavourId | undefined;
  if (!text) return { amounts, favour };
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = /^(\d+)\s+(bread|coins?|days?)$/i.exec(part);
    if (m) {
      const n = Number(m[1]);
      const unit = m[2].toLowerCase();
      if (unit === 'bread') amounts.bread += n;
      else if (unit.startsWith('coin')) amounts.coin += n;
      else amounts.days += n;
      continue;
    }
    const f = favourByName(part);
    if (f && allowFavour) {
      if (favour) throw new ContentError(`${file}, ${where}: only one favour per line`);
      favour = f;
      continue;
    }
    throw new ContentError(
      `${file}, ${where}: "${part}" is not understood (write amounts like "2 bread", "1 coin", "1 day", or a favour's exact name: ${FAVOUR_IDS.map((id) => FAVOURS[id].name).join(', ')})`,
    );
  }
  return { amounts, favour };
}

function readEncounter(file: string, text: string): Encounter {
  const doc = parseDoc(file, text, ['Cost', 'Gain', 'Requires', 'Journal']);
  const id = file.replace(/^encounters\//, '').replace(/\.md$/, '');
  const hint = doc.fields['Hint'];
  if (!hint) throw new ContentError(`${file}: missing the line "Hint: ..."`);
  if (!doc.fields['Where']) throw new ContentError(`${file}: missing the line "Where: ..."`);
  const where = doc.fields['Where'].split(',').map((w) => stopByName(file, w));
  for (const w of where) if (w === START || w === 'autun') throw new ContentError(`${file}: nobody can be called on at ${STOPS[w].name}`);
  const sectionNames = Object.keys(doc.sections);
  if (sectionNames[0] !== 'Scene') throw new ContentError(`${file}: the first section must be "## Scene"`);
  const scene = doc.sections['Scene'];
  if (!scene.length) throw new ContentError(`${file}: "## Scene" is empty`);
  if (Object.keys(doc.sectionFields['Scene']).length) throw new ContentError(`${file}: "## Scene" cannot have Cost, Gain, Requires or Journal lines`);
  checkWords(file, 'Scene', scene);
  const choices: Choice[] = sectionNames.slice(1).map((name) => {
    const m = /^Choice: (.+)$/.exec(name);
    if (!m) throw new ContentError(`${file}: "## ${name}" should be "## Choice: ..." (the button label)`);
    const f = doc.sectionFields[name];
    const where_ = `"## ${name}"`;
    const cost = readAmounts(file, where_ + ' Cost', f['Cost'], true);
    const gain = readAmounts(file, where_ + ' Gain', f['Gain'], true);
    if (gain.amounts.days) throw new ContentError(`${file}, ${where_}: a choice cannot gain days`);
    const requires = (f['Requires'] ?? '')
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => {
        const id = favourByName(r);
        if (!id) throw new ContentError(`${file}, ${where_}: "Requires: ${r}" is not a favour's exact name`);
        return id;
      });
    if (!f['Journal']) throw new ContentError(`${file}, ${where_}: missing the line "Journal: ..." (every choice adds a line to the journal)`);
    const outcome = doc.sections[name];
    if (!outcome.length) throw new ContentError(`${file}, ${where_}: there is no text for what happens`);
    checkWords(file, name, outcome);
    if (gain.favour) {
      const allowed = FAVOURS[gain.favour].from;
      const bad = where.filter((w) => !allowed.includes(w));
      if (bad.length) {
        throw new ContentError(
          `${file}, ${where_}: ${FAVOURS[gain.favour].name} can only be won at ${allowed.map((a) => STOPS[a].name).join(' or ')}, but this person can be met at ${bad.map((b) => STOPS[b].name).join(', ')}`,
        );
      }
    }
    return {
      label: m[1].trim(),
      cost: cost.amounts,
      costFavour: cost.favour,
      gain: { bread: gain.amounts.bread, coin: gain.amounts.coin, favour: gain.favour },
      requires,
      journal: f['Journal'],
      outcome,
    };
  });
  if (choices.length < 2 || choices.length > 3) throw new ContentError(`${file}: an encounter needs two or three choices (found ${choices.length})`);
  return { id, name: doc.title, hint, where, scene, choices };
}

function checkWords(file: string, section: string, paras: string[]) {
  const words = paras.join(' ').split(/\s+/).length;
  if (words > 90) throw new ContentError(`${file}: "## ${section}" has ${words} words; a page is 90 words or fewer`);
}

/** Builds the content from file texts, keyed by their path inside content/ (e.g. "stops/reims.md"). */
export function buildContent(files: Record<string, string>): Content {
  const stops = {} as Record<StopId, StopText>;
  const breadPrice: Partial<Record<StopId, number>> = {};
  const drafts: string[] = [];
  for (const [f, text] of Object.entries(files)) if (/^Status:\s*Draft\s*$/im.test(text)) drafts.push(f);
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
    const price = doc.fields['Bread price'];
    if (price !== undefined) {
      if (price !== '1' && price !== '2') throw new ContentError(`${file}: "Bread price: ${price}" should be 1 or 2`);
      breadPrice[id] = Number(price);
    }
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
  expectSections(msgFile, msg, MESSAGE_SECTIONS, { maxWords: 90 });
  for (const name of MESSAGE_SECTIONS) {
    const text = msg.sections[name].join(' ');
    const allowed = PLACEHOLDERS[name] ?? [];
    for (const m of text.matchAll(/\{([^}]*)\}/g)) {
      if (!allowed.includes(m[1])) {
        throw new ContentError(`${msgFile}: "## ${name}" uses {${m[1]}}, which the game does not fill in here${allowed.length ? ` (it can use ${allowed.map((a) => `{${a}}`).join(', ')})` : ''}`);
      }
    }
    for (const a of allowed) {
      if (!text.includes(`{${a}}`)) throw new ContentError(`${msgFile}: "## ${name}" must include {${a}}`);
    }
  }
  // Catch placeholders in any other file, which would show up as raw text.
  for (const [f, text] of Object.entries(files)) {
    if (f === msgFile) continue;
    const odd = /\{[^}]*\}/.exec(text);
    if (odd) throw new ContentError(`${f}: "${odd[0]}" is not something the game fills in`);
  }

  const encounters = Object.keys(files)
    .filter((f) => f.startsWith('encounters/'))
    .sort()
    .map((f) => readEncounter(f, files[f]));

  const favFile = 'favours.md';
  if (!(favFile in files)) throw new ContentError(`${favFile} is missing`);
  const favDoc = parseDoc(favFile, files[favFile]);
  expectSections(favFile, favDoc, FAVOUR_IDS.map((id) => FAVOURS[id].name), { maxWords: 40 });
  const favours = Object.fromEntries(FAVOUR_IDS.map((id) => [id, favDoc.sections[FAVOURS[id].name].join(' ')])) as Record<FavourId, string>;

  const letFile = 'letters.md';
  if (!(letFile in files)) throw new ContentError(`${letFile} is missing`);
  const letDoc = parseDoc(letFile, files[letFile]);
  const letterNames = ['I. The Commander\'s Summons', 'II. A Mother\'s Letter', 'III. The Will', 'Your own letter'];
  expectSections(letFile, letDoc, letterNames, { maxWords: 40 });
  const letters = letterNames.map((title) => ({ title, text: letDoc.sections[title].join(' ') }));

  return {
    intro,
    stops,
    rumours,
    messages: {
      hungry: msg.sections['Arriving hungry'],
      roadSoFar: msg.sections['The road so far'],
      journalArrive: msg.sections['Journal: arriving'].join(' '),
      journalArriveHungry: msg.sections['Journal: arriving hungry'].join(' '),
      journalBuy: msg.sections['Journal: buying bread'].join(' '),
      journalDrop: msg.sections['Journal: letting a favour go'].join(' '),
    },
    encounters,
    favours,
    letters,
    breadPrice,
    drafts: drafts.sort(),
  };
}

const raw = import.meta.glob('/content/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const files = Object.fromEntries(
  Object.entries(raw)
    .map(([path, text]) => [path.replace(/^\/content\//, ''), text] as const)
    .filter(([path]) => path !== 'README.md'),
);

export const content: Content = buildContent(files);

export const world: World = { encounters: content.encounters, breadPrice: content.breadPrice };

export function encounterById(id: string): Encounter | undefined {
  return content.encounters.find((e) => e.id === id);
}
