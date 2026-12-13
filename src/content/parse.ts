// Reads the plain text story files in content/ and checks them.
// A file is laid out as:
//   # Title
//   Field name: value
//   ## Section name
//   Paragraph one.
//
//   Paragraph two.

export interface Doc {
  title: string;
  fields: Record<string, string>;
  /** Each section is a list of paragraphs. */
  sections: Record<string, string[]>;
  /** Lines like "Cost: 2 bread" at the start of a section, for the keys the caller allows. */
  sectionFields: Record<string, Record<string, string>>;
}

export class ContentError extends Error {}

export function parseDoc(file: string, text: string, sectionKeys: string[] = []): Doc {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  const fields: Record<string, string> = {};
  const sections: Record<string, string[]> = {};
  const sectionFields: Record<string, Record<string, string>> = {};
  let current: string | null = null;
  let para: string[] = [];

  const flush = () => {
    if (current && para.length) sections[current].push(para.join(' '));
    para = [];
  };

  lines.forEach((raw, i) => {
    const line = raw.trim();
    const where = `${file}, line ${i + 1}`;
    if (line.startsWith('## ')) {
      flush();
      current = line.slice(3).trim();
      if (current in sections) throw new ContentError(`${where}: the section "${current}" appears twice`);
      sections[current] = [];
      sectionFields[current] = {};
    } else if (line.startsWith('# ')) {
      if (title) throw new ContentError(`${where}: only one "# " title line is allowed`);
      if (current) throw new ContentError(`${where}: the "# " title must come before any section`);
      title = line.slice(2).trim();
    } else if (line.startsWith('#')) {
      throw new ContentError(`${where}: a heading needs a space after the # marks`);
    } else if (line === '') {
      flush();
    } else if (current === null) {
      const m = /^([^:]+):\s*(.+)$/.exec(line);
      if (!m) throw new ContentError(`${where}: text before the first "## " section must look like "Name: value"`);
      fields[m[1].trim()] = m[2].trim();
    } else {
      const f = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
      if (f && sectionKeys.includes(f[1]) && para.length === 0 && sections[current].length === 0) {
        if (f[1] in sectionFields[current]) throw new ContentError(`${where}: "${f[1]}:" appears twice in this section`);
        sectionFields[current][f[1]] = f[2].trim();
      } else {
        para.push(line);
      }
    }
  });
  flush();
  if (!title) throw new ContentError(`${file}: missing the "# " title line`);
  return { title, fields, sections, sectionFields };
}

/** Checks a document has exactly the expected sections, each with some text. */
export function expectSections(file: string, doc: Doc, names: string[], opts: { maxWords?: number } = {}): void {
  for (const name of names) {
    if (!(name in doc.sections)) throw new ContentError(`${file}: missing the section "## ${name}"`);
    if (doc.sections[name].length === 0) throw new ContentError(`${file}: the section "## ${name}" is empty`);
  }
  for (const name of Object.keys(doc.sections)) {
    if (!names.includes(name)) {
      throw new ContentError(`${file}: unexpected section "## ${name}" (expected: ${names.join(', ')})`);
    }
  }
  if (opts.maxWords) {
    for (const name of names) {
      const words = doc.sections[name].join(' ').split(/\s+/).length;
      if (words > opts.maxWords) {
        throw new ContentError(`${file}: "## ${name}" has ${words} words; keep it to ${opts.maxWords} or fewer`);
      }
    }
  }
}
