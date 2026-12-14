# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from build_deck import *

prs = Presentation(TEMPLATE)
xml_slides = prs.slides._sldIdLst
for sld in list(xml_slides):
    rId = sld.get(qn('r:id'))
    prs.part.drop_rel(rId)
    xml_slides.remove(sld)

def content(title, kicker, n, demo=False):
    slide = prs.slides.add_slide(prs.slide_layouts[5])
    for ph in list(slide.placeholders):
        if ph.placeholder_format.idx != 0:
            ph._element.getparent().remove(ph._element)
    add_kicker(slide, kicker, demo=demo)
    add_title(slide, title, size=32)
    add_footer(slide, n)
    return slide

# =====================================================================
# 1 — TITLE
# =====================================================================
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.left = Inches(0.54); s.shapes.title.top = Inches(2.10)
s.shapes.title.width = Inches(12.25); s.shapes.title.height = Inches(1.95)
tf = s.shapes.title.text_frame; tf.clear(); tf.vertical_anchor = MSO_ANCHOR.BOTTOM
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.line_spacing = 0.95
r = p.add_run(); r.text = "Building an Internal\nEnterprise Helpdesk System"
r.font.name = FONT_BOLD; r.font.size = Pt(40); r.font.bold = True; r.font.color.rgb = WHITE

sub = s.placeholders[1]
sub.left = Inches(0.54); sub.top = Inches(4.16); sub.width = Inches(12.25); sub.height = Inches(0.55)
tf = sub.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Graduation Thesis Defense  ·  December 2026"
r.font.name = FONT_SEMI; r.font.size = Pt(18); r.font.color.rgb = RGBColor(0xDF, 0xEC, 0xFF)

pres = s.placeholders[12]
pres.left = Inches(0.54); pres.top = Inches(5.38); pres.width = Inches(12.25); pres.height = Inches(0.55)
tf = pres.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Lam Thanh An"
r.font.name = FONT_SEMI; r.font.size = Pt(14); r.font.color.rgb = RGBColor(0xE8, 0xF1, 0xFF)

add_text(s, 0.54, 6.45, 12.25, 0.28,
         "College of Information and Communication Technology  ·  Can Tho University",
         size=10, font=FONT_SEMI, color=RGBColor(0xC9, 0xDD, 0xF7), align=PP_ALIGN.CENTER)
add_notes(s, """
[00:00-00:10]
Say: "Good afternoon, members of the committee. My name is Lam Thanh An. The thesis I am presenting is Building an Internal Enterprise Helpdesk System. I will cover four parts: the problem and scope; the architecture and main workflows; what was verified; and a live demonstration. I will start with the problem."
VI: Mở đầu buổi chiều, có roadmap 4 phần; không đọc MSSV/khóa/GVHD.
""")

# =====================================================================
# 2 — PROBLEM + OBJECTIVE
# =====================================================================
s = content("The problem and the objective", "01 · PROBLEM", 2)
add_text(s, 0.95, 1.55, 6.3, 0.25, "Requests arrive through four channels", size=10.5, font=FONT_SEMI, color=MUTED2)
for i, c in enumerate(["Chat", "Email", "Spreadsheet", "Walk-in"]):
    x = 0.95 + i * 1.62
    add_rect(s, x, 1.85, 1.5, 0.42, fill=WHITE, line=BLUE_LINE, radius=0.25)
    add_text(s, x, 1.93, 1.5, 0.25, c, size=10, font=FONT_SEMI, color=BLUE_DARK, align=PP_ALIGN.CENTER)
bullets = ["No clear owner, no reliable status.", "No SLA, no visibility for managers.", "The same answer is written again."]
yy = 2.55
for b in bullets:
    add_bullet(s, 0.98, yy, 6.1, b, size=15, dot=BLUE_MID, gap=0.24)
    yy += 0.72
add_rect(s, 0.95, 5.10, 6.25, 0.70, fill=RED_SOFT, line=RGBColor(0xF3, 0xC7, 0xC7), radius=0.06)
add_text(s, 1.15, 5.22, 5.9, 0.45, "Result: slow response and duplicated work.", size=12.5, bold=True, color=RED, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.10, 6.2, 0.45,
         "Objective: one record, clear ownership, measurable SLA, reusable knowledge.",
         size=9.8, italic=True, color=MUTED2, spacing=1.1)

add_rect(s, 7.40, 1.55, 5.40, 4.40, fill=BLUE, line=None, radius=0.05)
add_text(s, 7.70, 1.80, 4.8, 0.25, "GOAL", size=10, bold=True, color=RGBColor(0xBF, 0xD8, 0xFF))
add_text(s, 7.70, 2.20, 4.8, 1.55, "One helpdesk for every internal request.", size=19, bold=True, color=WHITE, spacing=1.05)
add_text(s, 7.70, 3.95, 4.8, 0.95, "Routing  ·  SLA  ·  Knowledge\nReporting  ·  One record", size=12.5, color=RGBColor(0xDF, 0xEC, 0xFF), spacing=1.2)
add_text(s, 7.70, 5.25, 4.7, 0.30, "This is what I will demonstrate.", size=9.5, italic=True, color=RGBColor(0xBF, 0xD8, 0xFF))
add_notes(s, """
Four fragmented channels; no owner, no SLA, no visibility. The objective is one record, clear ownership, measurable SLA, reusable knowledge. Keep this to two sentences per column.
VI: Bốn kênh rời rạc; mục tiêu một helpdesk duy nhất.
""")

# =====================================================================
# 3 — SCOPE
# =====================================================================
s = content("What the system covers", "01 · SCOPE", 3)
cards = [
    ("Ticketing", BLUE, ["Create, assign, comment, attach", "Status, priority, due date", "Close and reopen"]),
    ("Routing & SLA", TEAL, ["Groups and categories", "Manual / round-robin / load-based", "Deadlines and escalation"]),
    ("Knowledge & AI", AMBER, ["Articles and FAQ", "Grounded HelpBot", "Category hint"]),
    ("Mail & reporting", RGBColor(0x6B, 0x3F, 0x9E), ["Outbound queue and reply-by-email", "Dashboard and CSAT", "Internal mail"]),
]
for i, (name, accent, items) in enumerate(cards):
    x = 0.95 + (i % 2) * 5.95
    y = 1.55 + (i // 2) * 2.15
    add_rect(s, x, y, 5.70, 1.85, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, x, y, 0.06, 1.85, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, x + 0.22, y + 0.14, 5.2, 0.30, name, size=14, bold=True, color=INK)
    yy = y + 0.52
    for it in items:
        add_bullet(s, x + 0.24, yy, 5.1, it, size=9.8, dot=accent, gap=0.20)
        yy += 0.36
add_text(s, 0.95, 5.90, 11.8, 0.30,
         "Out of scope: mobile app  ·  single sign-on  ·  production deployment",
         size=9.8, italic=True, color=MUTED2)
add_notes(s, """
Scope: four modules. Ticketing covers the record; routing and SLA cover ownership and deadlines; knowledge and AI cover reuse; mail and reporting cover communication and oversight. Out of scope: mobile app, SSO, production rollout.
VI: 4 nhóm chức năng; nói rõ ngoài phạm vi.
""")

# =====================================================================
# 4 — ARCHITECTURE
# =====================================================================
s = content("System at a glance", "02 · SYSTEM DESIGN", 4)
bands = [
    ("PRESENTATION", "Vue 3 SPA", 1.50, 1.14, BLUE, BLUE_SOFT,
     ["Vue 3 + Vite", "Pinia + Router", "Quill + DOMPurify"]),
    ("APPLICATION", "Express API", 2.88, 1.42, TEAL, TEAL_SOFT,
     ["Tickets · Groups", "JWT + RBAC", "Assignment + SLA", "Mail + HelpBot"]),
    ("DATA", "PostgreSQL", 4.54, 0.98, RGBColor(0x6B, 0x3F, 0x9E), RGBColor(0xF3, 0xEF, 0xFA),
     ["Core records", "16 tables", "Audit + migrations"]),
]
for label, sublabel, y, h, accent, tint, cols in bands:
    add_rect(s, 0.95, y, 11.85, h, fill=tint, line=BLUE_LINE, radius=0.04)
    tabw = 1.85
    add_rect(s, 0.95, y, tabw, h, fill=accent, line=None, radius=0.04)
    add_text(s, 1.08, y + 0.10, tabw - 0.2, 0.22, label, size=9.5, bold=True, color=WHITE)
    add_text(s, 1.08, y + 0.36, tabw - 0.2, 0.32, sublabel, size=14, bold=True, color=WHITE)
    n = len(cols); avail = 11.85 - tabw - 0.20; cw = avail / n
    for i, c in enumerate(cols):
        cx = 0.95 + tabw + 0.10 + i * cw
        add_text(s, cx, y + 0.05, cw - 0.10, h - 0.10, c, size=15, font=FONT_SEMI, color=INK,
                 align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
for y in (2.66, 4.32):
    add_text(s, 6.35, y, 0.4, 0.2, "↓", size=14, bold=True, color=MUTED2)
add_text(s, 7.05, 2.70, 3.0, 0.2, "HTTPS · JSON + JWT", size=9.5, color=MUTED2)
add_text(s, 7.05, 4.36, 3.0, 0.2, "SQL / TCP", size=9.5, color=MUTED2)
add_rect(s, 0.95, 5.82, 11.85, 0.48, fill=GREY_SOFT, line=BLUE_LINE, radius=0.2)
add_text(s, 1.12, 5.90, 11.5, 0.32,
         "External: DeepSeek API / SMTP / Mailpit      |      Security: JWT + bcrypt / role checks in the API",
         size=11.2, font=FONT_SEMI, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.45, 11.6, 0.22, "A conventional stack: the demo runs on the same three tiers.", size=8.8, italic=True, color=MUTED2)
add_notes(s, """
Three tiers: Vue 3, Express, PostgreSQL. JWT and RBAC in the API; LLM for the assistant; SMTP for mail, Mailpit locally.
VI: 3 tầng; JWT/RBAC; Mailpit.
""")

# =====================================================================
# 5 — ROLES + FLOW
# =====================================================================
s = content("Roles, and one ticket flow", "02 · ROLES & FLOW", 5)
roles = [
    ("Requester", BLUE, ["Own tickets", "Replies + attachments", "Reopen ≤ 7 days"]),
    ("Technician", TEAL, ["Assigned queue", "Internal notes", "Insert KB"]),
    ("Administrator", AMBER, ["Users + groups", "Assignment + SLA", "Close + dashboard"]),
]
for i, (name, accent, items) in enumerate(roles):
    x = 0.95 + i * 3.98
    add_rect(s, x, 1.50, 3.72, 2.20, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, x, 1.50, 3.72, 0.06, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, x + 0.20, 1.68, 3.2, 0.32, name, size=16, bold=True, color=INK)
    yy = 2.12
    for it in items:
        add_bullet(s, x + 0.22, yy, 3.15, it, size=11.8, dot=accent, gap=0.20)
        yy += 0.46
add_rect(s, 0.95, 3.98, 11.85, 1.55, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.05)
for i, st in enumerate(["Pending", "In progress", "Resolved", "Closed"]):
    x = 1.20 + i * 2.78
    add_rect(s, x, 4.20, 2.20, 0.48, fill=WHITE, line=BLUE_LINE, radius=0.25)
    add_text(s, x, 4.29, 2.20, 0.28, st, size=12.5, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
    if i < 3:
        add_text(s, x + 2.22, 4.28, 0.5, 0.28, "→", size=14, bold=True, color=MUTED2, align=PP_ALIGN.CENTER)
add_text(s, 1.20, 4.88, 11.1, 0.30,
         "Agents move forward  ·  Admin closes  ·  Requester reopens ≤ 7 days  ·  Every move writes history",
         size=10.2, font=FONT_SEMI, color=MUTED, align=PP_ALIGN.CENTER)
add_text(s, 0.95, 5.85, 11.6, 0.3, "One ticket, one owner, one auditable trail.", size=13, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
add_notes(s, """
Three roles and one state machine. Agents move forward; only the admin closes; the requester can reopen within seven days. Every transition writes history.
VI: 3 vai trò; forward-only; admin close; audit.
""")

# =====================================================================
# 6 — ASSIGNMENT
# =====================================================================
s = content("Routing and capacity-aware assignment", "02 · ASSIGNMENT", 6)
add_label(s, 0.95, 1.52, 6.8, "ROUTING AND MODES")
modes = [
    ("Manual", "Admin chooses; capacity checked.", BLUE),
    ("Round-robin", "Oldest assignment first.", TEAL),
    ("Load-based", "Fewest open tickets first.", AMBER),
]
yy = 1.82
for name, body, accent in modes:
    add_rect(s, 0.95, yy, 6.65, 0.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, yy, 0.06, 0.72, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 1.15, yy + 0.10, 1.55, 0.28, name, size=11.5, bold=True, color=accent)
    add_text(s, 2.75, yy + 0.08, 4.7, 0.54, body, size=11.2, font=FONT_SEMI, color=INK, anchor=MSO_ANCHOR.MIDDLE)
    yy += 0.84
add_rect(s, 0.95, 4.48, 6.65, 0.88, fill=AMBER_SOFT, line=AMBER_LINE, radius=0.05)
add_text(s, 1.15, 4.58, 6.25, 0.68,
         "Auto: active / below capacity / not overdue\nManual: capacity check only\nNo candidate -> stays unassigned.",
         size=11.0, font=FONT_SEMI, color=AMBER, spacing=1.12)
add_text(s, 0.95, 5.55, 6.6, 0.22, "The same capacity check is enforced in the API and the queue.", size=8.8, italic=True, color=MUTED2)

add_label(s, 8.05, 1.52, 2.8, "LIVE QUEUE")
add_picture_fit(s, os.path.join(SHOT, "dropdown_seedcaps.png"), 8.35, 1.80, 2.55, 4.35, shadow=True)
add_text(s, 8.05, 6.25, 3.2, 0.50,
         "T1 and T2 are full and disabled; T3 has a free slot.",
         size=8.8, color=MUTED, spacing=1.05)
add_notes(s, """
Routing goes ticket → category → group. Then the group’s mode picks an agent. The guards are active, below capacity, not overdue. The screenshot shows T1/T2 disabled and T3 free.
VI: Routing + 3 mode + guard; full agent bị chặn.
""")

# =====================================================================
# 7 — SLA
# =====================================================================
s = content("SLA and escalation", "02 · SLA", 7)
deadlines = [("8 h", "High", RED), ("24 h", "Medium", AMBER), ("72 h", "Low", GREEN)]
for i, (big, label, color) in enumerate(deadlines):
    x = 0.95 + i * 2.10
    add_rect(s, x, 1.80, 1.95, 0.80, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_text(s, x + 0.15, 1.87, 0.80, 0.42, big, size=18, bold=True, color=color)
    add_text(s, x + 0.95, 1.98, 0.90, 0.24, label, size=9.0, bold=True, color=MUTED)
add_text(s, 0.95, 2.80, 6.4, 0.22, "Deadline from priority; recalculated when priority changes.", size=8.8, italic=True, color=MUTED2)
bullets = [
    "Overdue: past deadline, still open.",
    "Scheduler every 5 minutes.",
    "Flag once, write history, notify admins.",
    "Pinned to the top; excluded from auto-assign.",
    "No status change. No reassignment.",
]
yy = 3.20
for b in bullets:
    add_bullet(s, 0.98, yy, 6.3, b, size=11.2, dot=AMBER, gap=0.22)
    yy += 0.50

add_label(s, 7.55, 1.52, 5.2, "LIVE QUEUE · AFTER ESCALATION")
add_picture_fit(s, os.path.join(SHOT, "escalate_badge.png"), 7.55, 1.80, 4.95, 1.08, shadow=True)
add_picture_fit(s, os.path.join(SHOT, "escalated_rows.png"), 7.55, 3.05, 4.95, 1.80, shadow=True)
add_text(s, 7.55, 5.00, 4.9, 0.55, "The three overdue tickets are pinned and flagged.", size=9.4, font=FONT_SEMI, color=MUTED, spacing=1.05)
add_rect(s, 7.55, 5.65, 4.95, 0.42, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 7.70, 5.72, 4.7, 0.28, "Pinned · Notified · Not reassigned", size=9.2, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
add_notes(s, """
Deadlines are 8, 24, 72 hours. The scheduler flags overdue tickets every five minutes. Escalation pins, notifies, and writes history; it does not change status or assign anyone. The screenshots show the badge and the pinned rows.
VI: Deadline + escalation; không đổi status, không gán người.
""")

# =====================================================================
# 8 — KNOWLEDGE BASE
# =====================================================================
s = content("Knowledge base", "02 · KNOWLEDGE", 8)
bullets = [
    "Articles with group, category and published flag.",
    "Quill editor; HTML sanitized with DOMPurify.",
    "Drafts hidden; requesters search the FAQ.",
    "Agents insert KB guidance into replies.",
]
yy = 1.72
for b in bullets:
    add_bullet(s, 0.98, yy, 5.15, b, size=12.2, dot=BLUE_MID, gap=0.22)
    yy += 0.78
add_text(s, 0.95, 4.95, 5.2, 0.55,
         "The same group/category taxonomy as tickets keeps knowledge and routing aligned.",
         size=9.5, italic=True, color=MUTED2, spacing=1.08)
add_rect(s, 0.95, 5.70, 5.15, 0.52, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.10, 5.78, 4.9, 0.36,
         "Draft → Published → visible in FAQ and retrievable by HelpBot",
         size=8.4, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)

add_label(s, 6.45, 1.55, 5.9, "LIVE · QUILL EDITOR")
add_picture_fit(s, os.path.join(SHOT, "kb_editor_wide.png"), 6.45, 1.82, 6.10, 3.05, shadow=True)
add_text(s, 6.45, 5.02, 6.1, 0.55, "Title, group/category, toolbar and sanitized rich text.", size=9.2, font=FONT_SEMI, color=MUTED, spacing=1.05)
add_text(s, 6.45, 5.70, 6.1, 0.25, "Agents can insert an article directly into a ticket reply.", size=8.8, italic=True, color=MUTED2)
add_notes(s, """
Knowledge is stored as articles with a title, rich text, an owning group and category, and a published flag. The editor is Quill, and the HTML is sanitized with DOMPurify. Drafts are hidden from requesters, who can search published articles in the FAQ. Agents can insert an article directly into a reply.
The same taxonomy as tickets keeps knowledge, routing, and retrieval aligned.
""")

# =====================================================================
# 9 — HELPBOT
# =====================================================================
s = content("HelpBot: grounded or fallback", "02 · ASSISTANT", 9)
bullets = [
    "Published KB + resolved tickets approved for bot use.",
    "Personal data redacted; internal notes never used.",
    "No source → fixed fallback, no model call.",
    "Category hint follows the same grounding rule.",
]
yy = 1.72
for b in bullets:
    add_bullet(s, 0.98, yy, 5.0, b, size=11.8, dot=TEAL, gap=0.22)
    yy += 0.86
add_rect(s, 0.95, 5.35, 4.95, 0.55, fill=TEAL_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.10, 5.44, 4.65, 0.36, "Controlled assistant, not a general chatbot.", size=9.2, bold=True, color=TEAL, anchor=MSO_ANCHOR.MIDDLE)

add_label(s, 6.20, 1.52, 6.2, "DEEPSEEK API / RECORDED TRANSCRIPTS")
add_picture_fit(s, os.path.join(FIG, "fig_4_6.png"), 6.20, 1.80, 6.25, 3.91, shadow=True)
add_text(s, 6.20, 5.82, 6.2, 0.30, "deepseek-flash / external API / no local model", size=9.0, bold=True, color=TEAL)
add_notes(s, """
HelpBot answers only from published articles and resolved tickets that an agent has approved. Personal data is redacted, internal notes are never used, and when no source is found the system returns a fixed fallback without calling the model. The category hint applies the same principle at ticket creation.
""")

# =====================================================================
# 10 — EMAIL
# =====================================================================
s = content("Email closes the loop", "02 · EMAIL", 10)
add_text(s, 0.95, 1.55, 5.7, 0.28, "EMAIL LOOP", size=9.5, bold=True, color=MUTED2)
rows = [
    ("Outbox", "Worker every 15 s; up to 3 attempts.", BLUE),
    ("Reply-To", "Carries the ticket id.", TEAL),
    ("Inbound", "Poll every 20 s; participant check.", AMBER),
    ("Quoted text", "Stripped before the comment.", RGBColor(0x6B, 0x3F, 0x9E)),
]
yy = 1.90
for head, body, accent in rows:
    add_rect(s, 0.95, yy, 5.60, 0.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, yy, 0.06, 0.72, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 1.15, yy + 0.10, 1.55, 0.26, head, size=10.8, bold=True, color=accent)
    add_text(s, 2.58, yy + 0.06, 3.8, 0.60, body, size=10.6, font=FONT_SEMI, color=INK, anchor=MSO_ANCHOR.MIDDLE)
    yy += 0.86

add_label(s, 6.85, 1.55, 5.8, "MAILPIT · DELIVERED MESSAGE")
add_picture_fit(s, os.path.join(SHOT, "mailpit.png"), 6.85, 1.82, 5.75, 1.38, shadow=True)
add_rect(s, 6.85, 3.42, 5.75, 0.90, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
add_text(s, 7.02, 3.51, 5.4, 0.24, "REPLY-TO HEADER", size=7.8, bold=True, color=MUTED2)
add_text(s, 7.02, 3.76, 5.4, 0.28, "reply+199@hurtdesk.local", size=12, bold=True, color=BLUE_DARK)
add_text(s, 7.02, 4.06, 5.4, 0.22, "The ticket id travels with the address.", size=8.2, color=MUTED)
add_text(s, 6.85, 4.62, 5.7, 0.65,
         "Mailpit is the local SMTP test server. Production changes the configuration only.",
         size=9.2, font=FONT_SEMI, color=MUTED, spacing=1.1)
add_text(s, 6.85, 5.50, 5.7, 0.25, "One conversation, whether it starts in the app or in e-mail.", size=8.8, italic=True, color=MUTED2)

flow = ["Support event", "Outbox", "Mailpit", "Reply to comment"]
for i, label in enumerate(flow):
    x = 0.95 + i * 2.95
    add_rect(s, x, 5.98, 2.55, 0.42, fill=WHITE, line=BLUE_LINE, radius=0.3)
    add_text(s, x, 6.05, 2.55, 0.26, label, size=8.8, font=FONT_SEMI, color=BLUE_DARK, align=PP_ALIGN.CENTER)
    if i < 3:
        add_text(s, x + 2.57, 6.04, 0.35, 0.26, chr(8594), size=11, bold=True, color=MUTED2, align=PP_ALIGN.CENTER)
add_notes(s, """
Every in-app notification is also queued as an e-mail. A worker sends the queue every fifteen seconds and retries up to three times. The Reply-To address carries the ticket identifier. A second worker polls the mailbox every twenty seconds, checks the sender, removes quoted text, and adds the reply as a public comment.
Mailpit is the local test server; production only changes the SMTP configuration.
""")

# =====================================================================
# 11 — DASHBOARD
# =====================================================================
s = content("Dashboard for operations", "02 · OPERATIONS", 11)
add_text(s, 0.95, 1.52, 11.8, 0.30,
         "One screen for backlog, SLA, workload and customer satisfaction.",
         size=11.2, font=FONT_SEMI, color=MUTED)
add_picture_fit(s, os.path.join(SHOT, "dashboard.png"), 1.05, 1.90, 11.20, 4.58, shadow=True)
add_text(s, 1.05, 6.58, 11.2, 0.22,
         "Filter 7 / 30 / 90 days / all time  ·  workload by group and technician  ·  CSAT from requester ratings",
         size=8.2, color=MUTED2)
add_notes(s, """
The dashboard provides the operational view: backlog, SLA, workload, and customer satisfaction, filtered by seven, thirty, or ninety days. Every indicator is recalculated.
It is the screen a manager would use at the start of the day.
""")

# =====================================================================
# 11 — LIMITATIONS
# =====================================================================
s = content("Limitations and next steps", "03 · NEXT STEPS", 12)
add_text(s, 0.95, 1.55, 5.6, 0.25, "LIMITATIONS", size=9.5, bold=True, color=MUTED2)
add_text(s, 6.85, 1.55, 5.6, 0.25, "NEXT STEPS", size=9.5, bold=True, color=BLUE_MID)
lims = ["Demo data, not production", "External LLM dependency", "Fixed-hour SLA", "E-mail polling"]
futs = ["Production data migration", "Local / self-hosted model", "Business-hour-aware SLA", "IMAP / webhooks, SPF/DKIM"]
for i in range(4):
    y = 1.90 + i * 0.88
    add_rect(s, 0.95, y, 5.55, 0.68, fill=WHITE if i % 2 == 0 else GREY_SOFT, line=BLUE_LINE, radius=0.05)
    add_text(s, 1.15, y, 5.2, 0.68, "·  " + lims[i], size=10.5, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
    add_rect(s, 6.82, y, 5.55, 0.68, fill=BLUE_SOFT if i % 2 == 0 else WHITE, line=BLUE_LINE, radius=0.05)
    add_text(s, 7.02, y, 5.2, 0.68, "→  " + futs[i], size=10.5, font=FONT_SEMI, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 5.65, 11.6, 0.25, "A demo deployment, not an enterprise rollout.", size=9.2, italic=True, color=MUTED2)
add_notes(s, """
Four practical limitations and their next steps: demo data, external model, fixed-hour SLA, e-mail polling. Production data, local model, business-hour SLA, webhooks.
VI: 4 hạn chế + 4 hướng tiếp.
""")

# =====================================================================
# 12 — CONCLUSION
# =====================================================================
s = content("Conclusion", "04 · CONCLUSION", 13)
points = [
    ("Complete helpdesk", "Role-based workflow, routing, lifecycle, SLA and knowledge management.", BLUE),
    ("Capacity-aware assignment", "Manual, round-robin and load-based, with the same capacity guard.", TEAL),
    ("Grounded assistant", "Answers only from approved sources; deterministic fallback when none exists.", AMBER),
]
yy = 1.55
for name, body, accent in points:
    add_rect(s, 0.95, yy, 11.85, 1.00, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_text(s, 1.18, yy + 0.12, 3.1, 0.32, name, size=13.2, bold=True, color=accent)
    add_text(s, 4.35, yy + 0.10, 8.1, 0.75, body, size=10.8, font=FONT_SEMI, color=INK, spacing=1.05, anchor=MSO_ANCHOR.MIDDLE)
    yy += 1.12
add_rect(s, 0.95, 5.20, 11.85, 0.78, fill=BLUE, line=None, radius=0.06)
add_text(s, 1.2, 5.30, 11.3, 0.55, "Transparent rules + source-grounded AI", size=16.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.25, 11.6, 0.25, "Next: the live demo.", size=10.5, bold=True, color=BLUE_MID, align=PP_ALIGN.CENTER)
add_notes(s, """
Conclusion: a complete helpdesk, capacity-aware assignment, and a grounded assistant. The takeaway is transparent rules plus source-grounded AI. Then the live demo.
VI: 3 kết quả; chuyển demo.
""")

# =====================================================================
# 13 — LIVE DEMO HANDOFF
# =====================================================================
s = content("Live demo", "05 · LIVE DEMO", 14, demo=True)
add_text(s, 0.95, 2.05, 11.4, 0.40, "The presentation is complete.", size=18, font=FONT_SEMI, color=MUTED, align=PP_ALIGN.CENTER)
add_text(s, 0.95, 2.70, 11.4, 0.80, "I will now demonstrate the running system.", size=28, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
add_rect(s, 4.55, 3.95, 4.25, 0.55, fill=AMBER_SOFT, line=AMBER_LINE, radius=0.3)
add_text(s, 4.55, 4.05, 4.25, 0.35, "LIVE DEMO", size=11, bold=True, color=AMBER, align=PP_ALIGN.CENTER)
add_text(s, 0.95, 5.10, 11.4, 0.30, "Questions will be taken after the demonstration.", size=10, italic=True, color=MUTED2, align=PP_ALIGN.CENTER)
add_notes(s, "LIVE DEMO - HANDOFF. That concludes the presentation. I will now switch to the running system for the demonstration. The demo follows the separate demo script. After the demo, return to Slide 15.")
# =====================================================================
# 14 — THANK YOU
# =====================================================================
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.left = Inches(0.54); s.shapes.title.top = Inches(2.05)
s.shapes.title.width = Inches(12.25); s.shapes.title.height = Inches(1.4)
tf = s.shapes.title.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Thank you"
r.font.name = FONT_BOLD; r.font.size = Pt(46); r.font.bold = True; r.font.color.rgb = WHITE
sub = s.placeholders[1]
sub.left = Inches(0.54); sub.top = Inches(3.62); sub.width = Inches(12.25); sub.height = Inches(0.55)
tf = sub.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Questions & discussion"
r.font.name = FONT_SEMI; r.font.size = Pt(20); r.font.color.rgb = RGBColor(0xDF, 0xEC, 0xFF)
pres = s.placeholders[12]
pres.left = Inches(0.54); pres.top = Inches(5.38); pres.width = Inches(12.25); pres.height = Inches(0.55)
tf = pres.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Lam Thanh An  ·  lamthanhan@company.com"
r.font.name = FONT_SEMI; r.font.size = Pt(12); r.font.color.rgb = RGBColor(0xE8, 0xF1, 0xFF)
add_text(s, 0.54, 6.45, 12.25, 0.28,
         "College of Information and Communication Technology  ·  Can Tho University  ·  December 2026",
         size=9.5, font=FONT_SEMI, color=RGBColor(0xC9, 0xDD, 0xF7), align=PP_ALIGN.CENTER)
add_notes(s, "Thank you for your attention. I am ready to answer the committee questions.")

prs.save(os.path.join(ROOT, "BC_LV_B2205970_defense.pptx"))
print("saved full deck:", len(prs.slides))

