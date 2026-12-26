"""The spreadsheet side of tools/text.mjs.
  python3 tools/text-sheet.py out game-text.xlsx            make the sheet
  python3 tools/text-sheet.py out new.xlsx --not old.json  only texts that are not in old.json (a list made by text.mjs)
  python3 tools/text-sheet.py in game-text.xlsx [--write]   check the edits, --write puts them in the game"""
import json, os, subprocess, sys, tempfile
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

HERE = os.path.dirname(os.path.abspath(__file__))
TABS = ['Talking', 'Bad drivers', 'Buttons and labels', 'Places, people, cars', 'Food', 'Road signs']
HELP = [
    ('How to edit', None),
    ('1', 'Type your wording in the yellow column, "Your version". Leave it empty if the text is fine.'),
    ('2', 'Keep words in { } as they are, for example {name}, {place} or {n}. The game fills them in.'),
    ('3', 'To remove a line, type DELETE. This works for talking lines and Chinese names.'),
    ('4', 'To add more talking lines, put them in the same yellow cell, each on its own line (Alt+Enter, or Option+Enter on Mac).'),
    ('5', 'Keep it about as long as the text now, or it may not fit on a phone.'),
    ('6', 'For cars, keep the numbers in "what the car does". They match what the car really does.'),
    ('7', 'Save it and send it back in the chat.'),
]

def cell(ws, r, c, v, **k):
    x = ws.cell(r, c); x.value = v
    if isinstance(v, str): x.data_type = 's'   # a text that starts with = or + stays text
    x.font = Font(name='Arial', size=k.get('size', 12), bold=k.get('bold', False), color=k.get('color', '222222'))
    x.alignment = Alignment(wrap_text=True, vertical='top'); x.number_format = '@'
    if k.get('fill'): x.fill = PatternFill('solid', fgColor=k['fill'])
    return x

def out(path, skip=None):
    tmp = tempfile.mktemp('.json'); subprocess.run(['node', f'{HERE}/text.mjs', 'out', tmp], check=True); texts = json.load(open(tmp, encoding='utf8')); os.remove(tmp)
    if skip: had = {x['text'] for x in json.load(open(skip, encoding='utf8'))}; texts = [x for x in texts if x['text'] not in had]
    wb = Workbook(); ws = wb.active; ws.title = 'Start here'; ws.sheet_view.showGridLines = False
    ws.column_dimensions['A'].width = 24; ws.column_dimensions['B'].width = 46; ws.column_dimensions['C'].width = 46
    cell(ws, 1, 1, 'Penang Drift: only the new words' if skip else 'Penang Drift: all the words', size=16, bold=True); ws.merge_cells('A1:C1'); r = 3
    for a, b in HELP:
        cell(ws, r, 1, a if b is None else f'Step {a}' if a in '17' else 'Tip', bold=True)
        if b: cell(ws, r, 2, b); ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); ws.row_dimensions[r].height = 34
        r += 1
    r += 1; cell(ws, r, 1, 'Example (not from the game)', bold=True); r += 1
    for i, h in enumerate(['Where you see it', 'Text now', 'Your version'], 1): cell(ws, r, i, h, bold=True, color='FFFFFF', fill='2A1C22')
    cell(ws, r + 1, 1, 'Start of the trip'); cell(ws, r + 1, 2, 'OK {name}, we go now!'); cell(ws, r + 1, 3, 'Eh {name}, gia liao!', fill='FFFF99'); r += 3
    cell(ws, r, 1, 'Tab', bold=True); cell(ws, r, 2, 'What is inside', bold=True)
    what = {'Talking': 'Everything people say, and the big text on screen', 'Bad drivers': 'Driver names and tips', 'Buttons and labels': 'Menus, buttons, help, clothes', 'Places, people, cars': 'Names and short lines', 'Food': 'Dish names, stall signs, food facts', 'Road signs': 'Signs along the road'}
    line = Side(style='thin', color='DDDDDD')
    for t in TABS:
        rows = [x for x in texts if x['tab'] == t]; r += 1; cell(ws, r, 1, t).hyperlink = f"#'{t}'!C2"; cell(ws, r, 2, f'{what[t]} ({len(rows)})')
        w = wb.create_sheet(t)
        for i, h in enumerate(['Where you see it', 'Text now', 'Your version', 'id (do not change)', 'original (do not change)'], 1): cell(w, 1, i, h, bold=True, color='FFFFFF', fill='2A1C22').alignment = Alignment(wrap_text=False, vertical='center')
        for n, x in enumerate(rows, 2):
            cell(w, n, 1, x['where'], size=11, color='777777'); cell(w, n, 2, x['text']); cell(w, n, 3, None, fill='FFFF99'); cell(w, n, 4, x['id']); cell(w, n, 5, x['text'])
            for c in (4, 5): w.cell(n, c).alignment = Alignment(wrap_text=False)   # hidden and narrow: wrapping here would make every row tall
            for c in (1, 2, 3): w.cell(n, c).border = Border(bottom=line)
        for c, width in zip('ABC', (40, 52, 52)): w.column_dimensions[c].width = width
        for c in 'DE': w.column_dimensions[c].hidden = True
        w.row_dimensions[1].height = 22; w.freeze_panes = 'A2'; w.auto_filter.ref = f'A1:C{len(rows) + 1}'
    wb.save(path); print(path)

def back(path, write):
    s = lambda v: '' if v is None else str(v).replace('\r\n', '\n').strip()
    edits, signs = [], []
    for ws in load_workbook(path).worksheets:
        head = [s(c.value) for c in ws[1]]
        if 'Your version' not in head or not any(h.startswith('id') for h in head): continue
        at = {k: next(i for i, h in enumerate(head) if h.startswith(k)) for k in ('Text now', 'Your version', 'id', 'original')}
        for row in ws.iter_rows(min_row=2, values_only=True):
            i, was, now, mine = s(row[at['id']]), row[at['original']] or '', s(row[at['Text now']]), s(row[at['Your version']])
            new = mine or (now if now != s(was) else '')   # someone who typed over "Text now" is understood too
            if i.startswith('SIGN.'): signs.append((int(i[5:]), was))
            if i and new and new != s(was): edits.append({'id': i, 'was': was, 'text': new})
    # sign ids are only a position in the file, so new signs move them. Text plus "the how-manyth one" still finds the right sign
    for e in edits:
        if e['id'].startswith('SIGN.'): e['nth'] = sum(1 for n, t in signs if t == e['was'] and n < int(e['id'][5:]))
    tmp = tempfile.mktemp('.json'); json.dump(edits, open(tmp, 'w', encoding='utf8'), ensure_ascii=False)
    code = subprocess.run(['node', f'{HERE}/text.mjs', 'in', tmp] + (['--write'] if write else [])).returncode; os.remove(tmp); sys.exit(code)

if len(sys.argv) < 3 or sys.argv[1] not in ('out', 'in'): sys.exit(__doc__)
out(sys.argv[2], sys.argv[4] if '--not' in sys.argv[3:4] else None) if sys.argv[1] == 'out' else back(sys.argv[2], '--write' in sys.argv)
