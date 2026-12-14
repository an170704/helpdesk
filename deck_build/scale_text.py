from pptx import Presentation
from pptx.util import Pt

PPT = r"C:\Project\helpdesk\BC_LV_B2205970_defense.pptx"
prs = Presentation(PPT)

def scale_run(run):
    if not run.text:
        return
    if run.font.size is None:
        return
    s = float(run.font.size.pt)
    if s <= 9.5:
        ns = s + 1.0
    elif s <= 14:
        ns = s + 1.5
    elif s <= 20:
        ns = s + 1.0
    else:
        ns = s + 2.0
    ns = round(ns * 2) / 2
    run.font.size = Pt(ns)
    name = run.font.name or ""
    if "Consolas" in name:
        return
    run.font.name = "Segoe UI Bold" if run.font.bold else "Segoe UI Semibold"

for slide in prs.slides:
    for shape in slide.shapes:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                for r in p.runs:
                    scale_run(r)
        if getattr(shape, "has_table", False) and shape.has_table:
            for row in shape.table.rows:
                for cell in row.cells:
                    for p in cell.text_frame.paragraphs:
                        for r in p.runs:
                            scale_run(r)

prs.save(PPT)
print("scaled text")
