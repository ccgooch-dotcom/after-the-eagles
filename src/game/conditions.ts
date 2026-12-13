// Paragraphs that appear only in some journeys. In a story file such a paragraph starts with a
// condition in square brackets, for example:
//   [if his bearing is grief] "Someone who was meant to be watching over all of us."
//   [if he knows: saw who lives on the estate] There is a hearth on the dining-room mosaic...
//   [if he does not hold the Old Warrant] You have no warrant now.
//   [if the guide is Maro] On the far side Maro points down at the road.
import { BEARINGS } from './encounters';
import { favourByName } from './favours';
import { dominantBearing, type Journey } from './rules';
import { KNOWLEDGE } from './story';

export const GUIDE_NAMES = ['Cotta', 'Maro', 'Silvanus'];

const MARK = /^\[if ([^\]]+)\]\s+/;

/** The condition at the start of a paragraph, if any, and the paragraph without it. */
export function splitCondition(p: string): { condition?: string; text: string } {
  const m = MARK.exec(p);
  return m ? { condition: m[1], text: p.slice(m[0].length) } : { text: p };
}

/** Why a condition cannot be understood, or null if it can. */
export function conditionProblem(condition: string): string | null {
  let m;
  if ((m = /^his bearing is (.+)$/.exec(condition))) return (BEARINGS as string[]).includes(m[1]) ? null : 'a bearing is pride, shame or grief';
  if ((m = /^he (?:knows|does not know): (.+)$/.exec(condition))) {
    return (KNOWLEDGE as string[]).includes(m[1]) ? null : `what he can know is one of: ${KNOWLEDGE.join('; ')}`;
  }
  if ((m = /^he (?:holds|does not hold) (.+)$/.exec(condition))) return favourByName(m[1]) ? null : `"${m[1]}" is not a favour's name`;
  if ((m = /^the guide is (.+)$/.exec(condition))) return GUIDE_NAMES.includes(m[1]) ? null : `the guide is one of ${GUIDE_NAMES.join(', ')}`;
  return 'write "his bearing is ...", "he knows: ...", "he does not know: ...", "he holds ...", "he does not hold ..." or "the guide is ..."';
}

/** Does the condition hold for this journey? (With no bearing yet, he counts as carrying things with grief.) */
export function holds(j: Journey, condition: string): boolean {
  let m;
  if ((m = /^his bearing is (.+)$/.exec(condition))) return (dominantBearing(j) ?? 'grief') === m[1];
  if ((m = /^he knows: (.+)$/.exec(condition))) return j.knowledge.includes(m[1]);
  if ((m = /^he does not know: (.+)$/.exec(condition))) return !j.knowledge.includes(m[1]);
  if ((m = /^he holds (.+)$/.exec(condition))) return j.favours.includes(favourByName(m[1])!);
  if ((m = /^he does not hold (.+)$/.exec(condition))) return !j.favours.includes(favourByName(m[1])!);
  if ((m = /^the guide is (.+)$/.exec(condition))) return j.guide === m[1];
  return false;
}

/** A passage as this journey reads it: paragraphs whose condition does not hold are left out. */
export function passage(j: Journey, paras: string[]): string[] {
  return paras.flatMap((p) => {
    const { condition, text } = splitCondition(p);
    return !condition || holds(j, condition) ? [text] : [];
  });
}
