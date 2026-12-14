import re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

SRC = r"C:\Project\helpdesk\DEFENSE_SCRIPT.md"
OUT = r"C:\Project\helpdesk\DEFENSE_SCRIPT.docx"

doc = Document()
sec = doc.sections[0]
sec.top_margin = Cm(2.0)
sec.bottom_margin = Cm(2.0)
sec.left_margin = Cm(2.2)
sec.right_margin = Cm(2.2)

normal = doc.styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(11.5)
normal.paragraph_format.line_spacing = 1.15
normal.paragraph_format.space_after = Pt(6)

BLUE = RGBColor(0x1F, 0x5C, 0xAA)
DARK = RGBColor(0x1B, 0x2A, 0x41)
GREY = RGBColor(0x5B, 0x6B, 0x82)

header = sec.header.paragraphs[0]
header.text = "HurtDesk · Defense Presentation Script · B2205970"
header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
for r in header.runs:
    r.font.size = Pt(8)
    r.font.color.rgb = GREY

def clean(text):
    text = text.replace("**", "").replace("`", "")
    text = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", text)
    return text.strip()

for raw in open(SRC, encoding="utf-8").read().splitlines():
    line = raw.rstrip()
    if not line.strip() or line.strip() == "---":
        continue
    if line.startswith("# "):
        p = doc.add_paragraph()
        r = p.add_run(clean(line[2:]))
        r.bold = True
        r.font.size = Pt(20)
        r.font.color.rgb = BLUE
        p.paragraph_format.space_after = Pt(2)
    elif line.startswith("## "):
        text = line[3:].strip()
        if text.startswith("15.") or text.startswith("16."):
            doc.add_page_break()
        p = doc.add_paragraph()
        r = p.add_run(clean(text))
        r.bold = True
        r.font.size = Pt(14)
        r.font.color.rgb = BLUE
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(4)
    elif line.startswith("### "):
        p = doc.add_paragraph()
        r = p.add_run(clean(line[4:]))
        r.bold = True
        r.font.size = Pt(12)
        r.font.color.rgb = DARK
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
    elif line.startswith("> "):
        p = doc.add_paragraph()
        r = p.add_run(clean(line[2:]))
        r.italic = True
        r.font.size = Pt(10)
        r.font.color.rgb = GREY
        p.paragraph_format.left_indent = Cm(0.6)
        p.paragraph_format.space_after = Pt(8)
    elif line.startswith("- "):
        p = doc.add_paragraph(style="List Bullet")
        r = p.add_run(clean(line[2:]))
        r.font.size = Pt(10.5)
        p.paragraph_format.space_after = Pt(2)
    elif re.match(r"^\d+\.\s", line):
        p = doc.add_paragraph(style="List Number")
        r = p.add_run(clean(re.sub(r"^\d+\.\s", "", line)))
        r.font.size = Pt(11)
        p.paragraph_format.space_after = Pt(2)
    else:
        p = doc.add_paragraph()
        r = p.add_run(clean(line))
        r.font.size = Pt(11.5)
        p.paragraph_format.space_after = Pt(6)

doc.save(OUT)
print("wrote", OUT)
