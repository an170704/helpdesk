import re
from pptx import Presentation

PPT = r"C:\Project\helpdesk\BC_LV_B2205970_defense.pptx"
OUT = r"C:\Project\helpdesk\BC_LV_B2205970_defense_full_notes.pptx"
SCRIPT = r"C:\Project\helpdesk\DEFENSE_SCRIPT.md"

text = open(SCRIPT, encoding="utf-8").read()
parts = re.split(r"^## ", text, flags=re.M)[1:]
sections = []
for part in parts:
    lines = part.splitlines()
    heading = lines[0].strip()
    body = "\n".join(lines[1:]).strip()
    sections.append((heading, body))

def clean(body):
    body = body.replace("**", "").replace("`", "")
    body = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", body)
    body = re.sub(r"^###\s*", "", body, flags=re.M)
    lines = []
    for line in body.splitlines():
        s = line.rstrip()
        if s.strip() == "---":
            continue
        if s.strip().startswith("[Slide"):
            continue
        lines.append(s)
    res = "\n".join(lines).strip()
    # strip one pair of wrapping curly quotes around the whole block
    res = re.sub(r"^“([\s\S]*)”$", r"\1", res).strip()
    res = re.sub(r"\n{3,}", "\n\n", res)
    return res

prs = Presentation(PPT)
print("slides:", len(prs.slides), "sections:", len(sections))
for i, slide in enumerate(prs.slides):
    if i >= len(sections):
        break
    heading, body = sections[i]
    slide.notes_slide.notes_text_frame.text = f"{heading}\n\n{clean(body)}"
prs.save(OUT)
print("saved", OUT)
