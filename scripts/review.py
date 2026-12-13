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
            m = re.match(r'^(Cost|Gain|Requires|Journal|Called|Needs|Price|Learn|Group|Deadly):\s*(.*)$', l)
            if m and not cur['text']: cur['fields'][m.group(1)] = m.group(2)
            else: cur['text'].append(l)
    for s in sections:
        s['paras'] = [p.strip() for p in '\n'.join(s['text']).strip().split('\n\n') if p.strip()]
        s['paras'] = [' '.join(p.split('\n')) for p in s['paras']]
    return title, fields, sections

out = ['# Story text for review', '',
       'Everything the game shows that is not yet approved in `docs/STORY.md`. It is all a first draft by Claude Code, and yours to change.',
       '',
       'Read it here or in the game. To change something, tell Claude Code what you want, or edit this file and say so. Once you approve a section, it is copied word for word into `docs/STORY.md`, and the draft mark comes off.',
       '',
       '**How to read it:** "Costs" is shown on the button before the choice is taken. "Gains" is not shown, so it comes as a surprise. "Journal" is the line added to the journal.',
       '']

# Crossings (newest first)
out += ['## Part 1: The crossings (Milestone 3)', '',
        'Each way through is a button. "Needs" is what he must hold; each thing needed gets its own short paragraph, played one tap at a time, then the last paragraph says what happens. "Price" is shown on the button. "Heard by asking" is what he learns when he asks about the road; ways without it are always shown.', '']
for i, cid in enumerate(['marne', 'march'], 1):
    title, f, secs = parse(os.path.join(C, 'crossings', cid + '.md'))
    out += [f'### {i}. {title}', '']
    if 'Warning' in f: out += [f'*Warning, heard when asking about the road at Reims:* "{f["Warning"]}"', '']
    for s in secs:
        if s['name'].startswith('Way: '):
            fx = s['fields']
            out += [f'**[{s["name"][5:]}]**  ']
            meta = []
            if 'Needs' in fx: meta.append(f'Needs: {fx["Needs"]}')
            if 'Price' in fx: meta.append(f'Price: {fx["Price"]}')
            if 'Deadly' in fx: meta.append(f'Deadly {fx["Deadly"]}')
            if meta: out += ['*' + ' · '.join(meta) + '*  ']
            if 'Learn' in fx: out += [f'*Heard by asking:* "{fx["Learn"]}"  ']
            out += [f'*Journal:* "{fx.get("Journal","")}"', '']
            out += [x for p in s['paras'] for x in ('> ' + p, '>')][:-1] + ['']
        else:
            out += [f'**{s["name"]}.**', ''] + [p for para in s['paras'] for p in (para, '')]
out += ['*{letter} is filled in by the game with the letter he chose, for example "the will".*', '']

# Encounters, in road order
order = ['almoner', 'milestone', 'culvert', 'hearth', 'deserter', 'emperor', 'veteran', 'steward']
out += ['## Part 2: People on the road (Milestone 2)', '']
for i, eid in enumerate(order, 1):
    title, f, secs = parse(os.path.join(C, 'encounters', eid + '.md'))
    out += [f'### {i}. {title}', '', f'*Met at:* {f.get("Where")}  ', f'*Hint shown at the stop:* {f.get("Hint")}', '']
    for s in secs:
        if s['name'] == 'Scene':
            out += [p for para in s['paras'] for p in (para, '')]
        else:
            label = s['name'].replace('Choice: ', '')
            fx = s['fields']
            out += [f'**[{label}]**  ']
            meta = []
            if 'Requires' in fx: meta.append(f'Appears only with: {fx["Requires"]}')
            if 'Cost' in fx: meta.append(f'Costs: {fx["Cost"]}')
            if 'Gain' in fx: meta.append(f'Gains: {fx["Gain"]}')
            if meta: out += ['*' + ' · '.join(meta) + '*  ']
            out += [f'*Journal:* "{fx.get("Journal","")}"', '']
            out += ['> ' + p for p in s['paras'] for _ in [0]]
            out[-len(s['paras']):] = [x for p in s['paras'] for x in ('> ' + p, '>')][:-1]
            out += ['']

title, f, secs = parse(os.path.join(C, 'favours.md'))
out += ['## Part 3: Favours (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'letters.md'))
out += ['## Part 4: Letters (shown in the satchel)', '']
for s in secs: out += [f'**{s["name"]}** (called "{s["fields"].get("Called", "")}" in a sentence). ' + ' '.join(s['paras']), '']

out += ['## Part 5: Stops (from Milestone 1)', '']
for sid in ['reims', 'chalons', 'villa', 'troyes', 'auxerre', 'autun']:
    title, f, secs = parse(os.path.join(C, 'stops', sid + '.md'))
    price = f.get('Bread price')
    out += [f'### {title} ({f["Modern name"]})', '']
    if price: out += [f'*Market: bread at {price} coin a loaf.*', '']
    else: out += ['*No market.*', '']
    for s in secs:
        out += [f'**{s["name"]}.** ' + s['paras'][0], ''] + [p for para in s['paras'][1:] for p in (para, '')]

title, f, secs = parse(os.path.join(C, 'legs.md'))
out += ['## Part 6: Rumours of the road (shown with each leg)', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']
title, f, secs = parse(os.path.join(C, 'messages.md'))
out += ['## Part 7: Other passages', '', 'Words in {curly brackets} are filled in by the game.', '']
for s in secs: out += [f'**{s["name"]}.** ' + ' '.join(s['paras']), '']

open(os.path.join(root, 'docs', 'REVIEW.md'), 'w', encoding='utf8').write('\n'.join(out).rstrip() + '\n')
print('docs/REVIEW.md written')
