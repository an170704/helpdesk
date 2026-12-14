from pptx import Presentation

PPT = r"C:\Project\helpdesk\BC_LV_B2205970_defense.pptx"
prs = Presentation(PPT)

def boldify(run):
    if not run.text:
        return
    if run.font.name and "Consolas" in run.font.name:
        return
    run.font.name = "Segoe UI Bold" if run.font.bold else "Segoe UI Semibold"

for slide in prs.slides:
    for shape in slide.shapes:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                for r in p.runs:
                    boldify(r)
        if getattr(shape, "has_table", False) and shape.has_table:
            for row in shape.table.rows:
                for cell in row.cells:
                    for p in cell.text_frame.paragraphs:
                        for r in p.runs:
                            boldify(r)

prs.save(PPT)
print("boldified")
