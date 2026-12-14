# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from build_deck import *

prs = Presentation(TEMPLATE)

# remove all existing slides
xml_slides = prs.slides._sldIdLst
for sld in list(xml_slides):
    rId = sld.get(qn('r:id'))
    prs.part.drop_rel(rId)
    xml_slides.remove(sld)

# =====================================================================
# S1 — TITLE
# =====================================================================
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.left = Inches(0.54); s.shapes.title.top = Inches(2.10)
s.shapes.title.width = Inches(12.25); s.shapes.title.height = Inches(1.95)
tf = s.shapes.title.text_frame
tf.clear()
tf.vertical_anchor = MSO_ANCHOR.BOTTOM
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.LEFT; p.line_spacing = 0.95
r = p.add_run(); r.text = "Building an Internal\nEnterprise Helpdesk System"
r.font.name = FONT_SEMI; r.font.size = Pt(38); r.font.bold = True; r.font.color.rgb = WHITE

sub = s.placeholders[1]
sub.left = Inches(0.54); sub.top = Inches(4.16); sub.width = Inches(12.25); sub.height = Inches(0.55)
tf = sub.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Graduation Thesis Defense  ·  December 2026"
r.font.name = FONT; r.font.size = Pt(17); r.font.color.rgb = RGBColor(0xDF, 0xEC, 0xFF)

pres = s.placeholders[12]
pres.left = Inches(0.54); pres.top = Inches(5.38); pres.width = Inches(12.25); pres.height = Inches(0.75)
tf = pres.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.line_spacing = 1.2
r = p.add_run(); r.text = "Lam Thanh An  ·  B2205970  ·  Class K48\nAdvisor: Dr. Bui Vo Quoc Bao"
r.font.name = FONT; r.font.size = Pt(12.5); r.font.color.rgb = RGBColor(0xE8, 0xF1, 0xFF)

add_text(s, 0.54, 6.45, 12.25, 0.28,
         "College of Information and Communication Technology  ·  Can Tho University",
         size=10, color=RGBColor(0xC9, 0xDD, 0xF7), align=PP_ALIGN.CENTER)
add_notes(s, """
[00:00-00:15 · S1]
Open formally: "Good morning, respected members of the committee. My name is Lam Thanh An. The thesis I am presenting is Building an Internal Enterprise Helpdesk System, completed under the supervision of Dr. Bui Vo Quoc Bao. The presentation has two parts: design and implementation, then a live demonstration."
Do not read the student ID or class aloud. They are on the slide for identification only.
Cue: pause, then advance to the problem slide.
VI: Mở đầu nghiêm túc; không đọc MSSV hay khóa. Slide 1 đã có thông tin nhận diện.
""")

# =====================================================================
# S2 — PROBLEM
# =====================================================================
s = new_slide(prs, "Internal support is scattered", "01 · THE PROBLEM", n=2)
add_text(s, 0.95, 1.62, 5.8, 0.3, "Four channels. No shared record.", size=12, bold=True, color=BLUE_MID)
items = [
    ("Requests arrive through four different channels.", "01"),
    ("No clear owner, no status, no SLA.", "02"),
    ("The same answer is written again and again.", "03"),
    ("Some agents are overloaded while others are idle.", "04"),
]
y = 2.08
for text, num in items:
    add_circle_num(s, 0.98, y, 0.30, num, fill=BLUE_SOFT, color=BLUE, size=8)
    add_text(s, 1.42, y - 0.03, 5.0, 0.55, text, size=15, color=INK, spacing=1.05)
    y += 0.78

add_rect(s, 0.95, 5.42, 5.55, 0.82, fill=RED_SOFT, line=RGBColor(0xF3, 0xC7, 0xC7), radius=0.08)
add_text(s, 1.15, 5.54, 5.2, 0.6,
         "Result: slow response, duplicated work,\nand no operational visibility.",
         size=11.5, bold=True, color=RED, spacing=1.1)

# right panel
add_rect(s, 7.05, 1.62, 5.35, 4.55, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.05)
add_label(s, 7.35, 1.82, 4.7, "Where requests arrive today")
channels = [("Chat", 7.35, 2.15), ("Email", 9.55, 2.15),
            ("Spreadsheet", 7.35, 2.95), ("Walk-in", 9.55, 2.95)]
for name, cx, cy in channels:
    add_rect(s, cx, cy, 2.05, 0.62, fill=WHITE, line=BLUE_LINE, radius=0.15)
    add_circle_num(s, cx + 0.16, cy + 0.17, 0.27, "•", fill=BLUE_MID, color=WHITE, size=8)
    add_text(s, cx + 0.55, cy + 0.15, 1.4, 0.32, name, size=11.5, bold=True, color=INK)
add_text(s, 8.45, 3.68, 1.2, 0.4, "↓", size=20, bold=True, color=BLUE_MID, align=PP_ALIGN.CENTER)
add_rect(s, 7.35, 4.12, 4.35, 1.05, fill=WHITE, line=RGBColor(0xA9, 0xC4, 0xE8), radius=0.08)
add_text(s, 7.55, 4.25, 3.95, 0.8, "Who owns it?\nWhen is it due?", size=14, bold=True, color=BLUE_DARK, spacing=1.15)
add_text(s, 7.35, 5.55, 4.6, 0.3, "4 channels  ·  0 shared record", size=9, bold=True, color=MUTED2)
add_notes(s, """
[00:15-00:55 · S2]
Say: A password reset may be asked three times, in three channels, and nobody can tell who is handling it. There is no owner, no status and no SLA. Some agents are overloaded while others are idle, and managers have no operational visibility.
Cue: point to the four channel chips, then to the dashed box.
VI: Nhấn mạnh: 4 kênh rời rạc, không owner/SLA, tri thức lặp lại.
""")

# =====================================================================
# S3 — GOAL + RQs
# =====================================================================
s = new_slide(prs, "One goal, three research questions", "01 · OBJECTIVES", n=3)
add_rect(s, 0.95, 1.60, 11.85, 0.80, fill=BLUE, line=None, radius=0.05)
add_text(s, 1.18, 1.72, 11.35, 0.55,
         "Goal — a centralized, self-hosted helpdesk for internal enterprise support.",
         size=15, bold=True, color=WHITE)

rqs = [
    ("RQ1", "Design", "How should roles, routing, SLA and knowledge management be structured?", BLUE),
    ("RQ2", "Assignment", "Manual, round-robin or load-based: which distributes work fairly?", TEAL),
    ("RQ3", "Assistant", "Can a retrieval-augmented bot answer without inventing?", AMBER),
]
for i, (tag, name, body, accent) in enumerate(rqs):
    x = 0.95 + i * 3.98
    add_rect(s, x, 2.72, 3.72, 2.28, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_rect(s, x, 2.72, 3.72, 0.06, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, x + 0.22, 2.92, 3.2, 0.22, tag, size=8.5, bold=True, color=accent)
    add_text(s, x + 0.22, 3.17, 3.2, 0.35, name, size=16, bold=True, color=INK)
    add_text(s, x + 0.22, 3.62, 3.25, 0.95, body, size=11.5, color=MUTED, spacing=1.08)
    add_text(s, x + 0.22, 4.58, 3.2, 0.25,
             ["Output: workflow + data model", "Output: measured load distribution", "Output: grounded answer policy"][i],
             size=7.8, italic=True, color=accent)

add_text(s, 0.95, 5.35, 2.0, 0.25, "CONTRIBUTIONS", size=9, bold=True, color=MUTED2)
contrib = ["Complete helpdesk", "Capacity-aware assignment", "Grounded HelpBot", "End-to-end delivery"]
for i, c in enumerate(contrib):
    x = 0.95 + i * 3.0
    add_rect(s, x, 5.68, 2.86, 0.52, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
    add_text(s, x + 0.14, 5.78, 2.6, 0.3, "✓  " + c, size=9.5, bold=True, color=BLUE_DARK)
add_text(s, 0.95, 6.36, 11.5, 0.25,
         "Design  →  implementation  →  live demo: the thesis delivers a working system.",
         size=9.5, italic=True, color=MUTED2)
add_notes(s, """
[00:55-01:45 · S3]
Say: The thesis answers three questions. RQ1 is design: how to structure roles, routing, SLA and knowledge. RQ2 is assignment: manual, round-robin or load-based, compared under the same load. RQ3 is the assistant: can it answer only when a real source exists? The contributions are a complete helpdesk, capacity-aware assignment, a grounded HelpBot, and an end-to-end working system.
Cue: one sentence per RQ card; do not read the small body text.
VI: Nói 3 câu RQ, rồi 4 đóng góp; không đọc chữ nhỏ.
""")

# =====================================================================
# S4 — ARCHITECTURE
# =====================================================================
s = new_slide(prs, "Three-tier architecture", "02 · SYSTEM DESIGN", n=4)
bands = [
    ("PRESENTATION", "Vue 3 SPA", 1.58, 1.18, BLUE, BLUE_SOFT,
     ["Vue 3 + Vite\nPinia + Router", "Requester · Agent\nAdmin portals", "Quill + DOMPurify"]),
    ("APPLICATION", "Express API", 3.03, 1.55, TEAL, TEAL_SOFT,
     ["Tickets · Groups\nKB · Mail · Stats", "JWT auth\nRBAC middleware", "Assignment engine\nSLA scheduler", "HelpBot RAG\nEmail workers"]),
    ("DATA", "PostgreSQL", 4.92, 1.02, RGBColor(0x6B, 0x3F, 0x9E), RGBColor(0xF3, 0xEF, 0xFA),
     ["tickets · comments\nhistory", "18 tables\nmigrations", "attachments\non disk"]),
]
for label, sublabel, y, h, accent, tint, cols in bands:
    add_rect(s, 0.95, y, 11.85, h, fill=tint, line=BLUE_LINE, radius=0.04)
    tabw = 1.95
    add_rect(s, 0.95, y, tabw, h, fill=accent, line=None, radius=0.04)
    add_text(s, 1.08, y + 0.12, tabw - 0.2, 0.24, label, size=9.2, bold=True, color=WHITE)
    add_text(s, 1.08, y + 0.38, tabw - 0.2, 0.32, sublabel, size=14, bold=True, color=WHITE)
    n = len(cols)
    avail = 11.85 - tabw - 0.25
    cw = avail / n
    for i, c in enumerate(cols):
        cx = 0.95 + tabw + 0.12 + i * cw
        add_text(s, cx, y + 0.06, cw - 0.12, h - 0.12, c, size=13.2, color=INK, spacing=1.05, anchor=MSO_ANCHOR.MIDDLE)

for y in (2.80, 4.60):
    add_text(s, 6.55, y, 0.5, 0.2, "↓", size=15, bold=True, color=MUTED2)
add_text(s, 7.08, 2.78, 2.6, 0.22, "HTTPS · JSON + JWT", size=9.5, color=MUTED2)
add_text(s, 7.08, 4.58, 2.6, 0.22, "SQL / TCP", size=9.5, color=MUTED2)

add_rect(s, 0.95, 6.12, 11.85, 0.40, fill=GREY_SOFT, line=BLUE_LINE, radius=0.2)
add_text(s, 1.12, 6.19, 11.5, 0.26,
         "External: LLM provider · SMTP / Mailpit · files      |      Security: JWT + bcrypt · role checks in the API",
         size=10.2, color=MUTED)
add_notes(s, """
[01:45-02:35 · S4]
Say: The system follows a three-tier architecture. The presentation tier is a Vue 3 single-page application. The application tier is an Express REST API with one module per domain. The data tier is PostgreSQL. Security uses JWT and bcrypt, and roles are checked in the API. Two external services are integrated: an OpenAI-compatible LLM endpoint and SMTP, with Mailpit as the local test target.
Cue: sweep the three bands top to bottom, then the external strip.
VI: 3 tầng; nhấn mạnh kiểm tra quyền ở API, không chỉ ẩn nút.
""")

# =====================================================================
# S5 — ROLES
# =====================================================================
s = new_slide(prs, "Three roles, enforced on the server", "02 · ACCESS CONTROL", n=5)
roles = [
    ("R", "Requester", BLUE, [
        "Create and track own tickets",
        "Public replies and attachments",
        "Reopen within 7 days",
        "Rate the resolution (CSAT)"]),
    ("T", "Technician", TEAL, [
        "Work the assigned queue",
        "Public replies; internal notes",
        "Insert KB articles into replies",
        "Approve resolved cases for HelpBot"]),
    ("A", "Administrator", AMBER, [
        "Users, groups and categories",
        "Assignment mode and capacity",
        "Escalate, close and override",
        "Dashboards and settings"]),
]
for i, (letter, name, accent, bullets) in enumerate(roles):
    x = 0.95 + i * 3.98
    add_rect(s, x, 1.58, 3.72, 3.35, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, x, 1.58, 3.72, 0.06, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_circle_num(s, x + 0.22, 1.78, 0.42, letter, fill=accent, color=WHITE, size=12)
    add_text(s, x + 0.78, 1.82, 2.7, 0.35, name, size=15, bold=True, color=INK)
    yy = 2.48
    for b in bullets:
        add_bullet(s, x + 0.24, yy, 3.15, b, size=10.4, dot=accent, gap=0.20)
        yy += 0.65

add_rect(s, 0.95, 5.12, 11.85, 0.78, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
add_text(s, 1.15, 5.22, 6.6, 0.55,
         "Enforced at the API — hiding a button is not security.",
         size=12.5, bold=True, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)
for i, chip in enumerate(["JWT", "RBAC middleware", "Ownership checks"]):
    cx = 7.75 + i * 1.65
    add_rect(s, cx, 5.33, 1.52, 0.34, fill=WHITE, line=BLUE_LINE, radius=0.3)
    add_text(s, cx, 5.38, 1.52, 0.22, chip, size=8, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
add_text(s, 0.95, 6.08, 11.5, 0.25,
         "Every request is checked twice: in the interface, and again on the server.",
         size=9.5, italic=True, color=MUTED2)
add_notes(s, """
[02:35-03:10 · S5]
Say: There are three roles. A requester creates and tracks only their own tickets. A technician works the assigned queue and can write internal notes. An administrator manages users, groups, assignment and escalation. Hiding a button is not security: every rule is checked again in the API, including ownership and group membership.
Cue: point to the bottom strip; do not read every bullet.
VI: Nhấn mạnh kiểm tra quyền ở server, không chỉ ẩn nút.
""")

# =====================================================================
# S6 — LIFECYCLE
# =====================================================================
s = new_slide(prs, "A controlled, auditable lifecycle", "02 · TICKET LIFECYCLE", n=6)
add_rect(s, 0.95, 1.58, 5.35, 4.32, fill=WHITE, line=BLUE_LINE, radius=0.04)
add_picture_fit(s, os.path.join(FIG, "fig_3_4.png"), 1.15, 1.78, 4.95, 3.93, border=False)
add_text(s, 0.95, 5.98, 5.35, 0.2, "Figure 3.4 — ticket state machine", size=7.5, color=MUTED2)

rows = [
    ("AGENT", "Forward only:  pending → in progress → resolved", BLUE),
    ("ADMIN", "Close a resolved ticket; override any status", AMBER),
    ("REQUESTER", "Reopen within 7 days of resolution", TEAL),
    ("SYSTEM", "Transaction + history row + notification", RGBColor(0x6B, 0x3F, 0x9E)),
]
yy = 1.62
for tag, text, accent in rows:
    add_rect(s, 6.62, yy, 6.18, 0.74, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_rect(s, 6.62, yy, 1.18, 0.74, fill=accent, line=None, radius=0.06)
    add_text(s, 6.62, yy + 0.22, 1.18, 0.25, tag, size=7.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER)
    add_text(s, 7.95, yy + 0.14, 4.65, 0.5, text, size=10.8, color=INK, spacing=1.02)
    yy += 0.88

add_rect(s, 6.62, 5.24, 6.18, 0.66, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
add_text(s, 6.82, 5.34, 5.9, 0.45,
         "Every transition is atomic and recorded with actor, time and note.",
         size=9.5, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.18, 11.6, 0.25,
         "The audit trail starts at creation, not at the first comment.",
         size=10.5, italic=True, color=MUTED2)
add_notes(s, """
[03:10-03:50 · S6]
Say: A ticket is a state machine, not a free-text field. Agents move forward only: pending, in progress, resolved. Only an administrator can close a ticket or override a status. A requester can reopen within seven days. Every transition runs in a transaction and writes a history row with actor and timestamp, so the audit trail starts at creation.
Cue: trace the four states on the diagram with the cursor.
VI: Nhấn mạnh forward-only, admin close, reopen 7 ngày, audit trail.
""")

prs.save(OUT)
print("saved part 1:", OUT, "slides:", len(prs.slides))




