import json, re, sys
IN, OUT, SUB, FOOT = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

src = json.load(open('research/sources.json'))
md = open(IN).read()

order = []
for k in re.findall(r'\[@([a-z0-9-]+)\]', md):
    if k not in src:
        raise SystemExit('missing key ' + k)
    if k not in order:
        order.append(k)
num = {k: i + 1 for i, k in enumerate(order)}

# merge adjacent markers like [@a] [@b] -> [1][2]
md_r = re.sub(r'\[@([a-z0-9-]+)\]', lambda m: f"[[{num[m.group(1)]}]]({src[m.group(1)]['url']})", md)
md_r = re.sub(r'\)\s+\[\[', ')[[', md_r)
sources_md = "\n".join(f"{num[k]}. [{src[k]['title']}]({src[k]['url']}) -- Published {src[k]['date']}, Tier {src[k]['tier']}" for k in order)
md_r = md_r.replace('{{SOURCES}}', sources_md).replace('{{SOURCE_COUNT}}', str(len(order)))
assert '[@' not in md_r
open(OUT + '.md', 'w').write(md_r)
print('sources cited:', len(order))

# ---------- DOCX ----------
INK = RGBColor(0x0B, 0x0D, 0x12)
ACCENT = RGBColor(0x4B, 0x48, 0xD6)
MUTED = RGBColor(0x55, 0x5B, 0x6B)

doc = Document()
sec = doc.sections[0]
sec.left_margin = sec.right_margin = Cm(2.0)
sec.top_margin = sec.bottom_margin = Cm(1.8)
st = doc.styles['Normal']
st.font.name = 'Calibri'
st.font.size = Pt(10.5)
st.element.rPr.rFonts.set(qn('w:eastAsia'), 'Calibri')
st.paragraph_format.space_after = Pt(6)
st.paragraph_format.line_spacing = 1.15
for lvl, size in [(1, 20), (2, 15), (3, 12)]:
    h = doc.styles[f'Heading {lvl}']
    h.font.name = 'Calibri'
    h.font.size = Pt(size)
    h.font.bold = True
    h.font.color.rgb = INK if lvl != 2 else ACCENT
    h.element.rPr.rFonts.set(qn('w:eastAsia'), 'Calibri')
    h.paragraph_format.space_before = Pt(14 if lvl < 3 else 10)
    h.paragraph_format.space_after = Pt(6)


def add_hyperlink(paragraph, url, text, size=None, color=ACCENT, superscript=False):
    part = paragraph.part
    r_id = part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True)
    hl = OxmlElement('w:hyperlink')
    hl.set(qn('r:id'), r_id)
    r = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')
    c = OxmlElement('w:color'); c.set(qn('w:val'), '%02X%02X%02X' % (color[0], color[1], color[2])); rPr.append(c)
    if size:
        s = OxmlElement('w:sz'); s.set(qn('w:val'), str(int(size * 2))); rPr.append(s)
    if superscript:
        v = OxmlElement('w:vertAlign'); v.set(qn('w:val'), 'superscript'); rPr.append(v)
    r.append(rPr)
    t = OxmlElement('w:t'); t.text = text; t.set(qn('xml:space'), 'preserve'); r.append(t)
    hl.append(r)
    paragraph._p.append(hl)

TOKEN = re.compile(r'(\[\[(\d+)\]\]\(([^)]+)\)|\[([^\]]+)\]\((https?://[^)]+)\)|\*\*(.+?)\*\*|`([^`]+)`)')

def add_inline(p, text, size=None, bold_all=False, color=None):
    pos = 0
    for m in TOKEN.finditer(text):
        if m.start() > pos:
            r = p.add_run(text[pos:m.start()]); r.bold = bold_all or None
            if size: r.font.size = Pt(size)
            if color: r.font.color.rgb = color
        if m.group(2):
            add_hyperlink(p, m.group(3), f'[{m.group(2)}]', size=(size or 10.5) - 1.5, superscript=True)
        elif m.group(4):
            add_hyperlink(p, m.group(5), m.group(4), size=size)
        elif m.group(6):
            r = p.add_run(m.group(6)); r.bold = True
            if size: r.font.size = Pt(size)
            if color: r.font.color.rgb = color
        elif m.group(7):
            r = p.add_run(m.group(7)); r.font.name = 'Consolas'
            r.font.size = Pt((size or 10.5) - 1)
        pos = m.end()
    if pos < len(text):
        r = p.add_run(text[pos:]); r.bold = bold_all or None
        if size: r.font.size = Pt(size)
        if color: r.font.color.rgb = color


def shade(cell, hex_):
    tcPr = cell._tc.get_or_add_tcPr()
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), hex_)
    tcPr.append(sh)


def add_table(rows):
    header = rows[0]
    body = rows[1:]
    t = doc.add_table(rows=1 + len(body), cols=len(header))
    t.style = 'Table Grid'
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]
        c.text = ''
        add_inline(c.paragraphs[0], h, size=9, bold_all=True, color=RGBColor(0xFF, 0xFF, 0xFF))
        shade(c, '2B2F3A')
    for ri, row in enumerate(body):
        for ci in range(len(header)):
            c = t.rows[ri + 1].cells[ci]
            c.text = ''
            add_inline(c.paragraphs[0], row[ci] if ci < len(row) else '', size=9)
            if ri % 2 == 1:
                shade(c, 'F3F4F8')
    for row in t.rows:
        for c in row.cells:
            for p in c.paragraphs:
                p.paragraph_format.space_after = Pt(2)
                p.paragraph_format.line_spacing = 1.0
    doc.add_paragraph().paragraph_format.space_after = Pt(2)

lines = md_r.split('\n')
i = 0
first_h1 = True
while i < len(lines):
    ln = lines[i]
    if ln.startswith('# '):
        p = doc.add_paragraph()
        r = p.add_run(ln[2:]); r.bold = True; r.font.size = Pt(22); r.font.color.rgb = INK
        p.paragraph_format.space_after = Pt(4)
        p2 = doc.add_paragraph()
        r2 = p2.add_run(SUB); r2.font.color.rgb = MUTED; r2.font.size = Pt(12)
    elif ln.startswith('## '):
        if ln[3:] in ('Sources', 'References'):
            doc.add_page_break()
        doc.add_heading(ln[3:], level=2)
    elif ln.startswith('### '):
        doc.add_heading(ln[4:], level=3)
    elif ln.startswith('|'):
        rows = []
        while i < len(lines) and lines[i].startswith('|'):
            cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r'-+', c) for c in cells):
                rows.append(cells)
            i += 1
        add_table(rows)
        continue
    elif re.match(r'^- ', ln):
        p = doc.add_paragraph(style='List Bullet')
        add_inline(p, ln[2:])
    elif re.match(r'^\d+\. ', ln):
        m = re.match(r'^(\d+)\. (.*)', ln)
        if any(l.startswith('## Sources') or l.startswith('## References') for l in lines[:i]):
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, f'{m.group(1)}. ' + m.group(2), size=9)
        else:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.9)
            p.paragraph_format.first_line_indent = Cm(-0.6)
            p.paragraph_format.space_after = Pt(4)
            add_inline(p, f'{m.group(1)}.  ' + m.group(2))
    elif ln.strip() == '':
        pass
    elif ln.startswith('**') and ':**' in ln[:40] and i < 8:
        p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(1)
        add_inline(p, ln, size=10, color=MUTED)
    else:
        p = doc.add_paragraph()
        add_inline(p, ln)
    i += 1

# footer page label
for s in doc.sections:
    fp = s.footer.paragraphs[0]
    fp.text = FOOT
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for r in fp.runs:
        r.font.size = Pt(8); r.font.color.rgb = MUTED

doc.save(OUT + '.docx')
print('docx saved')
