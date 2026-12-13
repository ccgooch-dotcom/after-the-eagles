# Gathers all story text that is not yet in docs/STORY.md into docs/REVIEW.md, in a readable form.
import os, re
root = os.path.join(os.path.dirname(__file__), '..')
C = os.path.join(root, 'content')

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
            m = re.match(r'^(Cost|Gain|Requires bearing|Requires|Journal|Called|Needs|Price|Group|Deadly|Reveals):\s*(.*)$', l)
            if m and not cur['text']: cur['fields'][m.group(1)] = m.group(2)
            else: cur['text'].append(l)
    for s in sections:
        s['paras'] = [p.strip() for p in '\n'.join(s['text']).strip().split('\n\n') if p.strip()]
        s['paras'] = [' '.join(p.split('\n')) for p in s['paras']]
    return title, fields, sections


def approved(f): return f.get('Status', '').startswith('Approved')
def quote(paras): return [x for p in paras for x in ('> ' + p, '>')][:-1] + ['']

out = ['# Story text for review', '',
       'Everything the game shows that is not yet approved in `docs/STORY.md`. It is all a first draft by Claude Code, and yours to change.',
       '',
       'Read it here or in the game. To change something, tell Claude Code what you want, or edit this file and say so. Once you approve a section, it is copied word for word into `docs/STORY.md`, and the draft mark comes off.',
       '']

# ---- Part 1: journal lines for the approved scenes ----
out += ['## Part 1: Journal lines for your approved scenes', '',
        'Your script gives the scenes but not the line each choice adds to the journal, so these are drafts. {letter} is filled in with the letter given up, for example "the will".', '']
for fid in ['almoner', 'cotta', 'florentius', 'culvert', 'ursus', 'hearth', 'vitalis']:
    title, f, secs = parse(os.path.join(C, 'encounters', fid + '.md'))
    out += [f'**{title}**', '']
    for s in secs:
        if s['name'].startswith('Choice: '):
            extra = ' *(appears once bearing exists, in Milestone 4)*' if 'Requires bearing' in s['fields'] else ''
            out += [f'- [{s["name"][8:]}]{extra}: "{s["fields"].get("Journal","")}"']
    out += ['']
title, f, secs = parse(os.path.join(C, 'crossings', 'marne.md'))
out += [f'**{title}**', '']
for s in secs:
    if s['name'].startswith('Way: '): out += [f'- [{s["name"][5:]}]: "{s["fields"].get("Journal","")}"']
out += ['', 'The question before the deadly choice is yours. Its two buttons are mine: **[I am certain]** and **[Think again]**.', '']

# ---- Part 2: the Burgundian march ----
out += ['## Part 2: The Burgundian march (Milestone 3)', '',
        '"Needs" is what he must hold. When a way needs two things, each gets its own paragraph, played one tap at a time, then the last paragraph says what happens. "Price" is shown on the button.', '']
title, f, secs = parse(os.path.join(C, 'crossings', 'march.md'))
for s in secs:
    if s['name'].startswith('Way: '):
        fx = s['fields']
        out += [f'**[{s["name"][5:]}]**  ']
        meta = [f'{k}: {fx[k]}' for k in ('Needs', 'Price') if k in fx]
        if meta: out += ['*' + ' · '.join(meta) + '*  ']
        out += [f'*Journal:* "{fx.get("Journal","")}"', ''] + quote(s['paras'])
    else:
        out += [f'**{s["name"]}.**', ''] + [p for para in s['paras'] for p in (para, '')]

# ---- Part 3: stops not yet in the script ----
out += ['## Part 3: Troyes, Auxerre and Autun', '',
        '"Asking about the road" names the way through it tells of. "At the market" is shown on the market page.', '']
for sid in ['troyes', 'auxerre', 'autun']:
    title, f, secs = parse(os.path.join(C, 'stops', sid + '.md'))
    price = f.get('Bread price')
    out += [f'### {title} ({f["Modern name"]})', '', f'*Market: bread at {price} coin a loaf.*' if price else '*No market.*', '']
    for s in secs:
        if s['name'] == 'Asking about the road':
            out += [f'**Asking about the road** *(tells of: {s["fields"].get("Reveals")})*', ''] + [p for para in s['paras'] for p in (para, '')]
        else:
            out += [f'**{s["name"]}.** ' + s['paras'][0], ''] + [p for para in s['paras'][1:] for p in (para, '')]

# ---- Part 4: people not yet in the script ----
out += ['## Part 4: People at Troyes and Auxerre (Milestone 2)', '',
        '"Costs" is shown on the button before the choice is taken. "Gains" is not shown, so it comes as a surprise.', '']
for i, eid in enumerate(['veteran', 'deserter', 'emperor', 'steward'], 1):
    title, f, secs = parse(os.path.join(C, 'encounters', eid + '.md'))
    out += [f'### {i}. {title}', '', f'*Met at:* {f.get("Where")}  ', f'*Hint shown at the stop:* {f.get("Hint")}', '']
    for s in secs:
        if s['name'] == 'Scene':
            out += [p for para in s['paras'] for p in (para, '')]
        else:
            fx = s['fields']
            out += [f'**[{s["name"].replace("Choice: ", "")}]**  ']
            meta = []
            if 'Requires' in fx: meta.append(f'Appears only with: {fx["Requires"]}')
            if 'Cost' in fx: meta.append(f'Costs: {fx["Cost"]}')
            if 'Gain' in fx: meta.append(f'Gains: {fx["Gain"]}')
            if meta: out += ['*' + ' · '.join(meta) + '*  ']
            out += [f'*Journal:* "{fx.get("Journal","")}"', ''] + quote(s['paras'])

title, f, secs = parse(os.path.join(C, 'favours.md'))
out += ['## Part 5: Favours (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'letters.md'))
out += ['## Part 6: Letters (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}** (called "{s["fields"].get("Called", "")}" in a sentence). ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'legs.md'))
out += ['## Part 7: Rumours of the road (shown with each leg)', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'messages.md'))
out += ['## Part 8: Other passages', '', 'Words in {curly brackets} are filled in by the game.', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']

open(os.path.join(root, 'docs', 'REVIEW.md'), 'w', encoding='utf8').write('\n'.join(out).rstrip() + '\n')
print('docs/REVIEW.md written')
