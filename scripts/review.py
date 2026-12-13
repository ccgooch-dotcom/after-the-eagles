# Gathers everything the game shows that is not word for word from docs/STORY.md into docs/REVIEW.md.
import os, re
root = os.path.join(os.path.dirname(__file__), '..')
C = os.path.join(root, 'content')
FIELDS = r'Cost|Gain|Requires bearing|Requires knowledge|Requires favour|Requires|Sets knowledge|Journal|Ending|Called|Needs|Price|Group|Deadly|Reveals|Letter|Guide'

def parse(path):
    title, fields, sections, cur = '', {}, [], None
    for line in open(path, encoding='utf8').read().splitlines():
        l = line.strip()
        if l.startswith('## '):
            cur = {'name': l[3:], 'fields': {}, 'text': []}; sections.append(cur)
        elif l.startswith('# '):
            title = l[2:]
        elif cur is None:
            m = re.match(r'^([^:]+):\s*(.*)$', l)
            if m: fields[m.group(1)] = m.group(2)
        else:
            m = re.match(rf'^({FIELDS}):\s*(.*)$', l)
            if m and not cur['text']: cur['fields'][m.group(1)] = m.group(2)
            else: cur['text'].append(l)
    for s in sections:
        s['paras'] = [' '.join(p.split('\n')) for p in '\n'.join(s['text']).strip().split('\n\n') if p.strip()]
    return title, fields, sections

def approved(f): return f.get('Status', '').startswith('Approved')
def files(sub): return sorted(os.listdir(os.path.join(C, sub)))

story = open(os.path.join(root, 'docs', 'STORY.md'), encoding='utf8').read()
examples = set(re.sub(r'^Day \d+\. [^.]+\. ', '', m) for m in re.findall(r'^- (Day \d+\..*)$', story, re.M))
def jline(text):
    return f'"{text}"' + (' *(from your script)*' if text in examples else '')

out = ['# Story text for review', '',
       'Everything the game shows that is **not** copied word for word from `docs/STORY.md`. All of it is a draft by Claude Code, and yours to change.',
       '',
       'To change something, tell Claude Code what you want, or edit this file and say so.',
       '']

out += ['## Part 1: Your script, waiting for your read-through', '',
        'These parts of `docs/STORY.md` are in the game word for word, but marked as Draft until you approve them. They are not repeated here: read them in `docs/STORY.md` or in the game.', '',
        '- Auxerre: the memory "The news of 476", the arrival, the road, the market, the people, and Letter II', '',
        '- Crossing 2: the Burgundian march', '',
        '- Autun: the arrival, Letter III, the emptied satchel, and his own letter', '',
        '- The last pages', '',
        '- The small texts: the rumour lines and "Arriving hungry"', '',
        '- The four people added in the final pass: Nonna (Châlons), Odo (the Villa), Sedatus (Troyes) and Paterna (Auxerre)', '']

out += ['## Part 2: Journal lines', '',
        'Your script gives the pattern and six examples. Every other line is my draft in that pattern. The game puts "Day N. Place." in front of each one, so the lines below start after that. {letter} is filled in with the letter given up, for example "the will".', '']
def choices(path, label, prefix='Choice: '):
    title, f, secs = parse(path)
    rows = []
    for s in secs:
        if s['name'].startswith(prefix) and 'Journal' in s['fields']:
            name = s['name'][len(prefix):]
            fx, extra = s['fields'], ''
            if 'Requires bearing' in fx: extra += f' *(only when his bearing is {fx["Requires bearing"]})*'
            if 'Requires knowledge' in fx: extra += f' *(only once he knows: {fx["Requires knowledge"]})*'
            rows.append(f'- [{name}]{extra}: {jline(fx["Journal"])}')
    if rows: out.extend([f'**{label or title}**' + ('' if approved(f) else ' *(draft scene)*'), ''] + rows + [''])
for e in files('encounters'): choices(os.path.join(C, 'encounters', e), None)
for c in files('crossings'): choices(os.path.join(C, 'crossings', c), None, 'Way: ')
for l in files('letters'): choices(os.path.join(C, 'letters', l), None)
choices(os.path.join(C, 'ending.md'), 'His own letter')
out += ['**The memories**', '']
for m in files('memories'):
    title, f, secs = parse(os.path.join(C, 'memories', m))
    for s in secs:
        if s['name'].startswith('With ') and 'Journal' in s['fields']:
            out += [f'- {title} ({f["Where"]}), [{s["name"]}]: {jline(s["fields"]["Journal"])}']
out += ['', '**Other moments**', '']
title, f, secs = parse(os.path.join(C, 'messages.md'))
for s in secs:
    if s['name'].startswith('Journal: '):
        out += [f'- {s["name"][9:].capitalize()}: {jline(" ".join(s["paras"]))}']
out += ['']

out += ['## Part 3: Other words of mine', '', 'Words in {curly brackets} are filled in by the game.', '']
for s in secs:
    if not s['name'].startswith('Journal: ') and s['name'] != 'Arriving hungry':
        out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'favours.md'))
out += ['### Favours (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'letters.md'))
out += ['### Letters (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}** (called "{s["fields"].get("Called", "")}" in a sentence). ' + ' '.join(s['paras']), '']
out += ['### Button labels the script does not give', '',
        '- [Deliver the commander\'s summons], [Deliver the mother\'s letter], [Deliver the will]: at the stop, with "To ..." underneath',
        '- [Next], [Back], [Go on], [Continue] and "Read the page before again": for turning pages',
        '- [Step back]: under a way through a crossing, to choose again',
        '- [I am certain] and [Think again]: under the deadly question at the Marne',
        '- [Begin a new journey] and [Title]: under the last page',
        '- [Settings] on the title page, and on the Settings page "Text size" with [Smaller], [Usual], [Larger] and [Largest]. The sample under them is a line from your Reims arrival.', '']

open(os.path.join(root, 'docs', 'REVIEW.md'), 'w', encoding='utf8').write('\n'.join(out).rstrip() + '\n')
print('docs/REVIEW.md written')
