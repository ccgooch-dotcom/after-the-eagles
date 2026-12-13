// Loads every story file and checks it against what the game needs.
// The automated tests run this, and the game is not built if anything is wrong.
import { LETTER_IDS, type Crossing, type LetterId, type Need, type Way } from '../game/crossings';
import { BEARINGS, type Amounts, type Bearing, type Choice, type Encounter } from '../game/encounters';
import { FAVOURS, FAVOUR_IDS, favourByName, type FavourId } from '../game/favours';
import { CROSSINGS, END, LEGS, START, STOPS, STOP_ORDER, legName, nextCrossing, type CrossingId, type Leg, type StopId } from '../game/road';
import type { World } from '../game/rules';
import { ContentError, expectSections, parseDoc, type Doc } from './parse';
import { KNOWLEDGE, type DeliveryChoice, type EndingText, type LetterStory, type Memory, type OwnLetterChoice } from '../game/story';
import { hasActions } from '../game/rules';

export interface StopPage {
  paragraphs: string[];
  /** Read instead when he no longer carries this letter. */
  ifLost?: { letter: LetterId; paragraphs: string[] };
}

export interface StopText {
  latin: string;
  modern: string;
  /** Arrival pages, one screen each (from the owner's script). */
  pages: StopPage[];
  /** Older drafts are told in two layers instead of pages. */
  underRome: string[];
  now: string[];
  /** What asking about the road tells him here, and the way through it reveals. */
  ask?: { reveals: string; text: string[] };
  /** A line about the market (or, where there is none, about its absence). */
  market?: string[];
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
  /** How the letter is named in a sentence: "the will". */
  called: string;
}

export interface Content {
  intro: IntroPage[];
  stops: Record<StopId, StopText>;
  rumours: Map<Leg, string>;
  messages: {
    hungry: string[];
    journalArrive: string;
    journalArriveHungry: string;
    /** The arrival lines in the voice of his bearing. */
    journalArriveAs: Record<Bearing, { arrive: string; hungry: string }>;
    journalBuy: string;
    journalDrop: string;
    journalAsk: string;
    journalAskNothing: string;
    askNothing: string;
    crossingAhead: string;
    letterGivenUp: string;
  };
  encounters: Encounter[];
  favours: Record<FavourId, string>;
  /** The satchel's four letters, in order: the three he carries for others, then his own. */
  letters: Letter[];
  crossings: Record<CrossingId, Crossing>;
  memories: Memory[];
  letterStories: Record<LetterId, LetterStory>;
  ending: EndingText;
  /** The way through each stop's asking tells of (by group). */
  asks: Partial<Record<StopId, string>>;
  breadPrice: Partial<Record<StopId, number>>;
  /** Files whose "Status:" line says Draft (not yet approved by the owner). */
  drafts: string[];
}

const MESSAGE_SECTIONS = [
  'Arriving hungry',
  'Journal: arriving',
  'Journal: arriving hungry',
  'Journal: arriving, with pride',
  'Journal: arriving, with shame',
  'Journal: arriving, with grief',
  'Journal: arriving hungry, with pride',
  'Journal: arriving hungry, with shame',
  'Journal: arriving hungry, with grief',
  'Journal: buying bread',
  'Journal: letting a favour go',
  'Journal: asking about the road',
  'Journal: asking, nothing new',
  'Asking, nothing new',
  'Map: a crossing ahead',
  'Satchel: a letter given up',
];

/** The placeholders each message may use. */
const PLACEHOLDERS: Record<string, string[]> = {
  'Journal: arriving': ['place'],
  'Journal: arriving hungry': ['place'],
  'Journal: arriving, with pride': ['place'],
  'Journal: arriving, with shame': ['place'],
  'Journal: arriving, with grief': ['place'],
  'Journal: arriving hungry, with pride': ['place'],
  'Journal: arriving hungry, with shame': ['place'],
  'Journal: arriving hungry, with grief': ['place'],
  'Journal: buying bread': ['bread', 'coin'],
  'Journal: letting a favour go': ['favour'],
  'Journal: asking about the road': ['crossing', 'way'],
  'Journal: asking, nothing new': ['crossing'],
  'Asking, nothing new': ['crossing'],
  'Map: a crossing ahead': ['crossing'],
  'Satchel: a letter given up': ['crossing'],
};

/** Crossing files may name the letter he gives up, in a way's Journal line and its text. */
const CROSSING_PLACEHOLDERS = ['letter'];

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

const CHOICE_KEYS = ['Cost', 'Gain', 'Requires', 'Requires bearing', 'Requires knowledge', 'Sets knowledge', 'Journal'];

/** Reads one "## Choice: ..." section. Favours may only be won at the stops given. */
function readChoice(file: string, name: string, label: string, doc: Doc, where: StopId[]): Choice {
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
  const bearing = f['Requires bearing']?.trim().toLowerCase();
  if (bearing !== undefined && !(BEARINGS as string[]).includes(bearing)) {
    throw new ContentError(`${file}, ${where_}: "Requires bearing: ${f['Requires bearing']}" should be pride, shame or grief`);
  }
  for (const key of ['Requires knowledge', 'Sets knowledge']) {
    if (f[key] !== undefined && !(KNOWLEDGE as string[]).includes(f[key])) {
      throw new ContentError(`${file}, ${where_}: "${key}: ${f[key]}" should be one of: ${KNOWLEDGE.join('; ')}`);
    }
  }
  if (!f['Journal']) throw new ContentError(`${file}, ${where_}: missing the line "Journal: ..." (every choice adds a line to the journal)`);
  const outcome = doc.sections[name];
  if (!outcome.length) throw new ContentError(`${file}, ${where_}: there is no text for what happens`);
  checkWords(file, name, outcome);
  if (gain.favour) {
    const allowed = FAVOURS[gain.favour].from;
    const bad = where.filter((w) => !allowed.includes(w));
    if (bad.length) {
      throw new ContentError(
        `${file}, ${where_}: ${FAVOURS[gain.favour].name} can only be won at ${allowed.map((a) => STOPS[a].name).join(' or ')}, but this happens at ${bad.map((b) => STOPS[b].name).join(', ')}`,
      );
    }
  }
  return {
    label,
    cost: cost.amounts,
    costFavour: cost.favour,
    gain: { bread: gain.amounts.bread, coin: gain.amounts.coin, favour: gain.favour },
    requires,
    ...(bearing ? { requiresBearing: bearing as Bearing } : {}),
    ...(f['Requires knowledge'] ? { requiresKnowledge: f['Requires knowledge'] } : {}),
    ...(f['Sets knowledge'] ? { setsKnowledge: f['Sets knowledge'] } : {}),
    journal: f['Journal'],
    outcome,
  };
}

function readEncounter(file: string, text: string): Encounter {
  const doc = parseDoc(file, text, CHOICE_KEYS);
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
    if (doc.sectionFields[name]['Requires knowledge']) throw new ContentError(`${file}, "## ${name}": people's choices cannot depend on knowledge`);
    return readChoice(file, name, m[1].trim(), doc, where);
  });
  if (choices.length < 2 || choices.length > 4) throw new ContentError(`${file}: an encounter needs two to four choices (found ${choices.length})`);
  return { id, name: doc.title, hint, where, scene, choices };
}

function readMemory(file: string, text: string): Memory {
  const doc = parseDoc(file, text, ['Journal']);
  const id = file.replace(/^memories\//, '').replace(/\.md$/, '');
  if (!doc.fields['Where']) throw new ContentError(`${file}: missing the line "Where: ..."`);
  const where = stopByName(file, doc.fields['Where']);
  if (!hasActions(where)) throw new ContentError(`${file}: memories happen at stops on the road, not at ${STOPS[where].name}`);
  const pages: string[][] = [];
  const closings = {} as Memory['closings'];
  for (const [name, paras] of Object.entries(doc.sections)) {
    if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
    checkWords(file, name, paras, 100);
    const page = /^Page (\d+)$/.exec(name);
    const bearing = /^With (pride|shame|grief)$/.exec(name);
    if (page) {
      if (Number(page[1]) !== pages.length + 1) throw new ContentError(`${file}: "## ${name}" is out of order`);
      pages.push(paras);
    } else if (bearing) {
      const journal = doc.sectionFields[name]['Journal'];
      if (!journal) throw new ContentError(`${file}, "## ${name}": missing the line "Journal: ..."`);
      closings[bearing[1] as Bearing] = { journal, text: paras };
    } else {
      throw new ContentError(`${file}: "## ${name}" should be "## Page 1", "## Page 2"..., or "## With pride", "## With shame", "## With grief"`);
    }
  }
  if (!pages.length) throw new ContentError(`${file}: a memory needs at least "## Page 1"`);
  for (const b of BEARINGS) if (!closings[b]) throw new ContentError(`${file}: missing "## With ${b}"`);
  return { id, title: doc.title, where, pages, closings };
}

const LETTER_FILES: Record<LetterId, number> = { summons: 0, mother: 1, will: 2 };

function readLetter(file: string, id: LetterId, text: string, title: string): LetterStory {
  const doc = parseDoc(file, text, [...CHOICE_KEYS, 'Ending']);
  if (doc.title !== title) throw new ContentError(`${file}: the title should be "# ${title}", as in letters.md`);
  if (!doc.fields['Where']) throw new ContentError(`${file}: missing the line "Where: ..."`);
  const where = stopByName(file, doc.fields['Where']);
  const addressee = doc.fields['Addressee'];
  if (!addressee) throw new ContentError(`${file}: missing the line "Addressee: ..."`);
  const fates = (doc.fields['Fates'] ?? '').split(',').map((f) => f.trim()).filter(Boolean);
  if (fates.length !== 2) throw new ContentError(`${file}: "Fates: ..." should name exactly two fates, like "Fates: alive, dead"`);
  const scenes: Record<string, string[]> = {};
  const choices: DeliveryChoice[] = [];
  const endings: Partial<LetterStory['endings']> = {};
  for (const [name, paras] of Object.entries(doc.sections)) {
    const scene = /^Scene: (.+)$/.exec(name);
    const choice = /^Choice: ([^:]+): (.+)$/.exec(name);
    const ending = /^Ending: (given up at the Marne|left at the frontier|never delivered)$/.exec(name);
    if (scene) {
      if (!fates.includes(scene[1])) throw new ContentError(`${file}: "## ${name}" names a fate not in "Fates:"`);
      if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
      checkWords(file, name, paras);
      scenes[scene[1]] = paras;
    } else if (choice) {
      if (!fates.includes(choice[1])) throw new ContentError(`${file}: "## ${name}" names a fate not in "Fates:"`);
      const c = readChoice(file, name, choice[2].trim(), doc, [where]);
      if (c.gain.favour || c.costFavour) throw new ContentError(`${file}, "## ${name}": a delivery cannot give or take favours`);
      const end = doc.sectionFields[name]['Ending'];
      if (!end) throw new ContentError(`${file}, "## ${name}": missing the line "Ending: ..." (what the last pages say became of the letter)`);
      choices.push({ ...c, fate: choice[1], ending: end });
    } else if (ending) {
      if (paras.length !== 1) throw new ContentError(`${file}: "## ${name}" should be a single paragraph`);
      const key = ending[1] === 'given up at the Marne' ? 'marne' : ending[1] === 'left at the frontier' ? 'march' : 'undelivered';
      endings[key] = paras[0];
    } else {
      throw new ContentError(`${file}: "## ${name}" should be "## Scene: <fate>", "## Choice: <fate>: <label>" or "## Ending: ..."`);
    }
  }
  for (const fate of fates) {
    if (!scenes[fate]) throw new ContentError(`${file}: missing "## Scene: ${fate}"`);
    const own = choices.filter((c) => c.fate === fate);
    const always = own.filter((c) => !c.requiresKnowledge && !c.requiresBearing && !c.cost.bread && !c.cost.coin && !c.cost.days);
    if (own.length < 2 || own.length > 5) throw new ContentError(`${file}: the fate "${fate}" needs two to five choices`);
    if (always.length < 2) throw new ContentError(`${file}: the fate "${fate}" needs at least two choices that are always open and cost nothing`);
    if (new Set(own.map((c) => c.label)).size !== own.length) throw new ContentError(`${file}: two choices for "${fate}" have the same label`);
  }
  if (!endings.marne) throw new ContentError(`${file}: missing "## Ending: given up at the Marne"`);
  if (!endings.march) throw new ContentError(`${file}: missing "## Ending: left at the frontier"`);
  // A letter for Autun is always handed over there; one for a stop on the road can be passed by.
  if (where !== END && !endings.undelivered) throw new ContentError(`${file}: missing "## Ending: never delivered"`);
  if (where === END && endings.undelivered) throw new ContentError(`${file}: a letter for Autun is always taken to its addressee there, so it needs no "## Ending: never delivered"`);
  return { id, title, where, addressee, fates: [fates[0], fates[1]], scenes, choices, endings: endings as LetterStory['endings'] };
}

const BANDS = ['17 or fewer', '18 to 22', '23 or more'];

function readEnding(file: string, text: string): EndingText {
  const doc = parseDoc(file, text, ['Journal']);
  const own = doc.sections['Your own letter'];
  if (!own?.length) throw new ContentError(`${file}: missing "## Your own letter"`);
  checkWords(file, 'Your own letter', own);
  const ownChoices: OwnLetterChoice[] = [];
  const opening = {} as EndingText['opening'];
  const days: string[][] = [];
  const afterwards: EndingText['afterwards'] = {};
  let lastLine = '';
  for (const [name, paras] of Object.entries(doc.sections)) {
    if (name === 'Your own letter') continue;
    if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
    checkWords(file, name, paras);
    const choice = /^Choice: (.+)$/.exec(name);
    const open = /^Opening: (pride|shame|grief)$/.exec(name);
    const band = /^Days: (.+)$/.exec(name);
    const after = /^Afterwards: (.+), with (pride|shame|grief)$/.exec(name);
    if (choice) {
      const journal = doc.sectionFields[name]['Journal'];
      if (!journal) throw new ContentError(`${file}, "## ${name}": missing the line "Journal: ..."`);
      ownChoices.push({ label: choice[1].trim(), journal, outcome: paras });
    } else if (open) {
      opening[open[1] as Bearing] = paras;
    } else if (band) {
      const i = BANDS.indexOf(band[1]);
      if (i < 0) throw new ContentError(`${file}: "## ${name}" should be one of ${BANDS.map((b) => `"## Days: ${b}"`).join(', ')}`);
      if (!paras.join(' ').includes('{days}')) throw new ContentError(`${file}: "## ${name}" must include {days}`);
      days[i] = paras;
    } else if (after) {
      (afterwards[after[1]] ??= {} as Record<Bearing, string[]>)[after[2] as Bearing] = paras;
    } else if (name === 'The last line') {
      if (paras.length !== 1) throw new ContentError(`${file}: "## The last line" should be one line`);
      lastLine = paras[0];
    } else {
      throw new ContentError(`${file}: unexpected section "## ${name}"`);
    }
  }
  if (ownChoices.length < 2) throw new ContentError(`${file}: "## Your own letter" needs at least two choices`);
  for (const b of BEARINGS) if (!opening[b]) throw new ContentError(`${file}: missing "## Opening: ${b}"`);
  BANDS.forEach((b, i) => {
    if (!days[i]) throw new ContentError(`${file}: missing "## Days: ${b}"`);
  });
  for (const c of ownChoices) {
    for (const b of BEARINGS) {
      if (!afterwards[c.label]?.[b]) throw new ContentError(`${file}: missing "## Afterwards: ${c.label}, with ${b}"`);
    }
  }
  for (const label of Object.keys(afterwards)) {
    if (!ownChoices.some((c) => c.label === label)) throw new ContentError(`${file}: "## Afterwards: ${label}, ..." does not match a choice`);
  }
  if (!lastLine) throw new ContentError(`${file}: missing "## The last line"`);
  for (const [name, paras] of Object.entries(doc.sections)) {
    for (const m of paras.join(' ').matchAll(/\{([^}]*)\}/g)) {
      if (m[1] !== 'days' || !name.startsWith('Days: ')) throw new ContentError(`${file}: "## ${name}" uses {${m[1]}}, which the game does not fill in here`);
    }
  }
  return { ownLetter: own, ownChoices, opening, days: days as EndingText['days'], afterwards, lastLine };
}

/** "the Will", "the Summons", "the Mother's Letter", as the script names them. */
const LETTER_NAMES: Record<string, LetterId> = { 'the will': 'will', 'the summons': 'summons', "the mother's letter": 'mother' };

function letterByName(file: string, name: string): LetterId {
  const id = LETTER_NAMES[name.trim().toLowerCase()];
  if (!id) throw new ContentError(`${file}: "${name}" is not a letter (use the Summons, the Mother's Letter or the Will)`);
  return id;
}

function readStop(file: string, id: StopId, doc: ReturnType<typeof parseDoc>): StopText {
  const stop: StopText = { latin: doc.title, modern: doc.fields['Modern name'], pages: [], underRome: [], now: [] };
  const extra = ['Asking about the road', 'At the market'];
  for (const [name, paras] of Object.entries(doc.sections)) {
    if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
    const page = /^Page (\d+)(?: \(if (.+) was lost at the bridge\))?$/.exec(name);
    if (page) {
      checkWords(file, name, paras);
      const n = Number(page[1]);
      if (page[2]) {
        const p = stop.pages[n - 1];
        if (!p) throw new ContentError(`${file}: "## ${name}" must come after "## Page ${n}"`);
        p.ifLost = { letter: letterByName(file, page[2]), paragraphs: paras };
      } else {
        if (n !== stop.pages.length + 1) throw new ContentError(`${file}: "## ${name}" is out of order; expected Page ${stop.pages.length + 1}`);
        stop.pages.push({ paragraphs: paras });
      }
    } else if (name === 'Under Rome' || name === 'Now') {
      checkWords(file, name, paras);
      if (name === 'Under Rome') stop.underRome = paras;
      else stop.now = paras;
    } else if (!extra.includes(name)) {
      throw new ContentError(`${file}: unexpected section "## ${name}" (expected Page 1, Page 2..., or Under Rome and Now, then ${extra.join(' and ')})`);
    }
  }
  if (!stop.pages.length && !(stop.underRome.length && stop.now.length)) {
    throw new ContentError(`${file}: needs arrival pages ("## Page 1", ...) or the two sections "## Under Rome" and "## Now"`);
  }
  if (stop.pages.length && stop.underRome.length + stop.now.length) {
    throw new ContentError(`${file}: use either arrival pages or "## Under Rome" and "## Now", not both`);
  }
  const ask = doc.sections['Asking about the road'];
  if (ask) {
    const reveals = doc.sectionFields['Asking about the road']['Reveals'];
    if (!reveals) throw new ContentError(`${file}: "## Asking about the road" needs a line "Reveals: ..." naming the way through it tells of`);
    // A little longer than a page is allowed here: the approved Châlons passage is 93 words.
    checkWords(file, 'Asking about the road', ask, 100);
    stop.ask = { reveals, text: ask };
  } else if (id !== END) {
    throw new ContentError(`${file}: missing "## Asking about the road"`);
  }
  if (doc.sections['At the market']) stop.market = doc.sections['At the market'];
  return stop;
}

const DEADLY_SECTIONS = ['Before the deadly choice', 'If not spared', 'Epitaph', 'If spared'];
const WAY_KEYS = ['Needs', 'Price', 'Journal', 'Group', 'Deadly'];

function readWay(file: string, name: string, doc: ReturnType<typeof parseDoc>): Way {
  const label = name.slice('Way: '.length).trim();
  const f = doc.sectionFields[name];
  const where = `"## ${name}"`;
  const needs: Need[] = (f['Needs'] ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => {
      const coin = /^(\d+) coins?$/i.exec(n);
      if (coin) return { coin: Number(coin[1]) };
      const favour = favourByName(n);
      if (!favour) throw new ContentError(`${file}, ${where}: "Needs: ${n}" should be a favour's exact name or an amount like "4 coin"`);
      return { favour };
    });
  const price = { days: 0, bread: 0, coin: 0, saved: 0, letter: false };
  for (const part of (f['Price'] ?? '').split(',').map((p) => p.trim()).filter(Boolean)) {
    const saved = /^(\d+) days? saved$/i.exec(part);
    const m = /^(\d+) (bread|coins?|days?)$/i.exec(part);
    if (/^a letter$/i.test(part)) price.letter = true;
    else if (saved) price.saved += Number(saved[1]);
    else if (m) {
      const unit = m[2].toLowerCase();
      if (unit === 'bread') price.bread += Number(m[1]);
      else if (unit.startsWith('coin')) price.coin += Number(m[1]);
      else price.days += Number(m[1]);
    } else {
      throw new ContentError(`${file}, ${where}: "Price: ${part}" is not understood (write "2 days", "1 bread", "3 coin", "1 day saved" or "a letter")`);
    }
  }
  let deadlyUnless: FavourId | undefined;
  if (f['Deadly'] !== undefined) {
    const m = /^unless (.+)$/i.exec(f['Deadly']);
    deadlyUnless = m ? favourByName(m[1]) : undefined;
    if (!deadlyUnless) throw new ContentError(`${file}, ${where}: write "Deadly: unless" and the exact name of the favour that saves him`);
  }
  if (!f['Journal']) throw new ContentError(`${file}, ${where}: missing the line "Journal: ..."`);
  const paras = doc.sections[name];
  if (!paras.length) throw new ContentError(`${file}, ${where}: there is no text for what happens`);
  checkWords(file, name, paras);
  for (const t of [f['Journal'], ...paras]) {
    for (const m of t.matchAll(/\{([^}]*)\}/g)) {
      if (!CROSSING_PLACEHOLDERS.includes(m[1]) || !price.letter) {
        throw new ContentError(`${file}, ${where}: "{${m[1]}}" is not something the game fills in here`);
      }
    }
  }
  if (price.letter && !f['Journal'].includes('{letter}')) throw new ContentError(`${file}, ${where}: the Journal line must name the letter, with {letter}`);
  return {
    label,
    group: f['Group'] ?? label,
    needs,
    price,
    journal: f['Journal'],
    deadlyUnless,
    // With a paragraph for each thing needed and more after, each piece gets its own beat.
    // Otherwise every piece settles at once with the whole passage.
    beats: paras.length > needs.length ? paras.slice(0, needs.length) : [],
    result: paras.length > needs.length ? paras.slice(needs.length) : paras,
  };
}

function readCrossing(file: string, id: CrossingId, text: string): Crossing {
  const doc = parseDoc(file, text, WAY_KEYS);
  const pages: string[][] = [];
  const ways: Way[] = [];
  const ifGiven: Partial<Record<LetterId, string[]>> = {};
  for (const [name, paras] of Object.entries(doc.sections)) {
    const page = /^Page (\d+)$/.exec(name);
    const given = /^If he gives up (.+)$/.exec(name);
    if (page) {
      if (Number(page[1]) !== pages.length + 1 || ways.length) throw new ContentError(`${file}: "## ${name}" is out of order (pages come first, from Page 1)`);
      if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
      checkWords(file, name, paras);
      pages.push(paras);
    } else if (given) {
      if (!paras.length) throw new ContentError(`${file}: "## ${name}" is empty`);
      checkWords(file, name, paras);
      ifGiven[letterByName(file, given[1])] = paras;
    } else if (name.startsWith('Way: ')) {
      ways.push(readWay(file, name, doc));
    } else if (!DEADLY_SECTIONS.includes(name)) {
      throw new ContentError(`${file}: "## ${name}" should be "## Page 1", "## Way: ...", "## If he gives up the Will" (or another letter), or one of ${DEADLY_SECTIONS.map((d) => `"## ${d}"`).join(', ')}`);
    }
  }
  if (!pages.length) throw new ContentError(`${file}: the crossing needs at least "## Page 1"`);
  if (Object.keys(ifGiven).length && Object.keys(ifGiven).length !== 3) {
    throw new ContentError(`${file}: give a passage for each of the three letters, or for none`);
  }
  if (Object.keys(ifGiven).length && ways.filter((w) => w.price.letter).length !== 1) {
    throw new ContentError(`${file}: "## If he gives up ..." needs exactly one way through that takes a letter`);
  }
  if (!ways.some((w) => w.needs.length === 0 && !w.price.letter)) {
    throw new ContentError(`${file}: one way through must be open to a man with nothing (no Needs, and no letter to give)`);
  }
  for (const n of DEADLY_SECTIONS) if (n in doc.sections) checkWords(file, n, doc.sections[n]);
  const deadly = ways.filter((w) => w.deadlyUnless);
  if (deadly.length > 1) throw new ContentError(`${file}: only one way through a crossing can be deadly`);
  for (const n of DEADLY_SECTIONS) {
    if (deadly.length && !doc.sections[n]?.length) throw new ContentError(`${file}: a crossing with a deadly way needs "## ${n}"`);
    if (!deadly.length && n in doc.sections) throw new ContentError(`${file}: "## ${n}" belongs only with a deadly way`);
  }
  return {
    id,
    name: doc.title,
    pages,
    ways,
    ...(Object.keys(ifGiven).length ? { ifGiven } : {}),
    confirm: doc.sections['Before the deadly choice'],
    notSpared: doc.sections['If not spared'],
    spared: doc.sections['If spared'],
    epitaph: doc.sections['Epitaph'],
  };
}

function checkWords(file: string, section: string, paras: string[], max = 90) {
  const words = paras.join(' ').split(/\s+/).length;
  if (words > max) throw new ContentError(`${file}: "## ${section}" has ${words} words; a page is ${max} words or fewer`);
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
    const doc = parseDoc(file, files[file], ['Reveals']);
    const modern = doc.fields['Modern name'];
    if (!modern) throw new ContentError(`${file}: missing the line "Modern name: ..."`);
    if (id === START) {
      // Soissons is told by the introduction; its file only gives the names.
      expectSections(file, doc, []);
      stops[id] = { latin: doc.title, modern, pages: [], underRome: [], now: [] };
      continue;
    }
    const price = doc.fields['Bread price'];
    if (price !== undefined) {
      if (price !== '1' && price !== '2') throw new ContentError(`${file}: "Bread price: ${price}" should be 1 or 2`);
      breadPrice[id] = Number(price);
    }
    stops[id] = readStop(file, id, doc);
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
    if (f === msgFile || f.startsWith('crossings/') || f === 'ending.md') continue;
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
  const letDoc = parseDoc(letFile, files[letFile], ['Called']);
  const letterNames = ['I. The Commander\'s Summons', 'II. A Mother\'s Letter', 'III. The Will', 'Your own letter'];
  expectSections(letFile, letDoc, letterNames, { maxWords: 40 });
  const letters = letterNames.map((title) => {
    const called = letDoc.sectionFields[title]['Called'];
    if (!called) throw new ContentError(`${letFile}: "## ${title}" needs a line "Called: ..." (how the letter is named in a sentence)`);
    return { title, called, text: letDoc.sections[title].join(' ') };
  });

  for (const f of Object.keys(files).filter((f) => f.startsWith('crossings/'))) {
    const id = f.slice('crossings/'.length).replace(/\.md$/, '');
    if (!CROSSINGS.some((c) => c.id === id)) {
      throw new ContentError(`${f}: there is no crossing called "${id}" (expected one of: ${CROSSINGS.map((c) => c.id).join(', ')})`);
    }
  }
  const crossings = Object.fromEntries(
    CROSSINGS.map((c) => {
      const file = `crossings/${c.id}.md`;
      if (!(file in files)) throw new ContentError(`${file} is missing`);
      return [c.id, readCrossing(file, c.id, files[file])];
    }),
  ) as Record<CrossingId, Crossing>;

  const memories = Object.keys(files)
    .filter((f) => f.startsWith('memories/'))
    .sort()
    .map((f) => readMemory(f, files[f]));
  for (const m of memories) {
    if (memories.filter((x) => x.where === m.where).length > 1) throw new ContentError(`memories/${m.id}.md: ${STOPS[m.where].name} has more than one memory`);
  }

  const letterStories = Object.fromEntries(
    LETTER_IDS.map((id) => {
      const file = `letters/${id}.md`;
      if (!(file in files)) throw new ContentError(`${file} is missing`);
      return [id, readLetter(file, id, files[file], letters[LETTER_FILES[id]].title)];
    }),
  ) as Record<LetterId, LetterStory>;
  for (const f of Object.keys(files).filter((f) => f.startsWith('letters/'))) {
    if (!LETTER_IDS.some((id) => f === `letters/${id}.md`)) throw new ContentError(`${f}: expected one of ${LETTER_IDS.map((id) => `letters/${id}.md`).join(', ')}`);
  }

  if (!('ending.md' in files)) throw new ContentError('ending.md is missing');
  const ending = readEnding('ending.md', files['ending.md']);

  // What asking about the road tells of, at each stop: a way through the next crossing.
  const asks: Partial<Record<StopId, string>> = {};
  for (const id of STOP_ORDER) {
    const ask = stops[id].ask;
    const next = nextCrossing(id);
    if (!ask || !next) continue;
    const way = crossings[next].ways.find((w) => w.label === ask.reveals || w.group === ask.reveals);
    if (!way) {
      throw new ContentError(
        `stops/${id}.md: "Reveals: ${ask.reveals}" is not a way through ${crossings[next].name} (its ways are: ${[...new Set(crossings[next].ways.map((w) => w.group))].join('; ')})`,
      );
    }
    if (!way.needs.length) throw new ContentError(`stops/${id}.md: "${ask.reveals}" needs nothing, so it is always known; reveal another way`);
    asks[id] = way.group;
  }

  return {
    intro,
    stops,
    rumours,
    messages: {
      hungry: msg.sections['Arriving hungry'],
      journalArriveAs: Object.fromEntries(
        BEARINGS.map((b) => [
          b,
          {
            arrive: msg.sections[`Journal: arriving, with ${b}`].join(' '),
            hungry: msg.sections[`Journal: arriving hungry, with ${b}`].join(' '),
          },
        ]),
      ) as Record<Bearing, { arrive: string; hungry: string }>,
      journalArrive: msg.sections['Journal: arriving'].join(' '),
      journalArriveHungry: msg.sections['Journal: arriving hungry'].join(' '),
      journalBuy: msg.sections['Journal: buying bread'].join(' '),
      journalDrop: msg.sections['Journal: letting a favour go'].join(' '),
      journalAsk: msg.sections['Journal: asking about the road'].join(' '),
      journalAskNothing: msg.sections['Journal: asking, nothing new'].join(' '),
      askNothing: msg.sections['Asking, nothing new'].join(' '),
      crossingAhead: msg.sections['Map: a crossing ahead'].join(' '),
      letterGivenUp: msg.sections['Satchel: a letter given up'].join(' '),
    },
    encounters,
    favours,
    letters,
    crossings,
    asks,
    memories,
    letterStories,
    ending,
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

export const world: World = {
  encounters: content.encounters,
  breadPrice: content.breadPrice,
  crossings: content.crossings,
  asks: content.asks,
  memories: content.memories,
  letterStories: content.letterStories,
  ownLetterChoices: content.ending.ownChoices.map((c) => c.label),
};

/** The letters he carries for others, by their id in the rules. */
export const LETTER_TEXT: Record<LetterId, Letter> = {
  summons: content.letters[0],
  mother: content.letters[1],
  will: content.letters[2],
};

export function encounterById(id: string): Encounter | undefined {
  return content.encounters.find((e) => e.id === id);
}
