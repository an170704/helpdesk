# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from build_deck import *

prs = Presentation(TEMPLATE)

# remove template slides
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
# 1 — TITLE (no advisor, no class, no ID recital)
# =====================================================================
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.left = Inches(0.54); s.shapes.title.top = Inches(2.10)
s.shapes.title.width = Inches(12.25); s.shapes.title.height = Inches(1.95)
tf = s.shapes.title.text_frame; tf.clear()
tf.vertical_anchor = MSO_ANCHOR.BOTTOM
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
r = p.add_run(); r.text = "Lam Thanh An  ·  B2205970"
r.font.name = FONT_SEMI; r.font.size = Pt(13); r.font.color.rgb = RGBColor(0xE8, 0xF1, 0xFF)

add_text(s, 0.54, 6.45, 12.25, 0.28,
         "College of Information and Communication Technology  ·  Can Tho University",
         size=10, font=FONT_SEMI, color=RGBColor(0xC9, 0xDD, 0xF7), align=PP_ALIGN.CENTER)
add_notes(s, """
[00:00-00:10]
Say: "Good afternoon, members of the committee. My name is Lam Thanh An. The thesis I am presenting is Building an Internal Enterprise Helpdesk System. I will begin with the problem and the system design, then demonstrate the running application."
VI: Mở đầu buổi chiều, ngắn gọn; không đọc MSSV, khóa hay GVHD.
""")

# =====================================================================
# 2 — PROBLEM + GOAL
# =====================================================================
s = content("The problem, and the goal", "01 · THE PROBLEM", 2)
add_text(s, 0.95, 1.55, 6.3, 0.25, "Requests arrive through four channels", size=10.5, font=FONT_SEMI, color=MUTED2)
channels = ["Chat", "Email", "Spreadsheet", "Walk-in"]
for i, c in enumerate(channels):
    x = 0.95 + i * 1.62
    add_rect(s, x, 1.85, 1.5, 0.42, fill=WHITE, line=BLUE_LINE, radius=0.25)
    add_text(s, x, 1.93, 1.5, 0.25, c, size=10, font=FONT_SEMI, color=BLUE_DARK, align=PP_ALIGN.CENTER)
bullets = [
    "No clear owner, no reliable status.",
    "No SLA, no visibility for managers.",
    "The same answer is written again.",
]
yy = 2.55
for b in bullets:
    add_bullet(s, 0.98, yy, 6.1, b, size=15, dot=BLUE_MID, gap=0.24)
    yy += 0.72
add_rect(s, 0.95, 5.10, 6.25, 0.70, fill=RED_SOFT, line=RGBColor(0xF3, 0xC7, 0xC7), radius=0.06)
add_text(s, 1.15, 5.22, 5.9, 0.45, "Result: slow response and duplicated work.", size=12.5, bold=True, color=RED, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.15, 6.2, 0.25, "One helpdesk replaces the four channels.", size=10, italic=True, color=MUTED2)

add_rect(s, 7.40, 1.55, 5.40, 4.40, fill=BLUE, line=None, radius=0.05)
add_text(s, 7.70, 1.80, 4.8, 0.25, "GOAL", size=10, bold=True, color=RGBColor(0xBF, 0xD8, 0xFF))
add_text(s, 7.70, 2.20, 4.8, 1.55, "One helpdesk for every internal request.", size=19, bold=True, color=WHITE, spacing=1.05)
add_text(s, 7.70, 3.95, 4.8, 0.95, "Routing  ·  SLA  ·  Knowledge\nReporting  ·  One record", size=12.5, color=RGBColor(0xDF, 0xEC, 0xFF), spacing=1.2)
add_text(s, 7.70, 5.25, 4.7, 0.30, "This is what I will demonstrate.", size=9.5, italic=True, color=RGBColor(0xBF, 0xD8, 0xFF))
add_notes(s, """
The problem is fragmentation: four channels, no owner, no SLA, no visibility. The goal is one record and one workflow. Keep this to two sentences per column.
VI: Bốn kênh rời rạc; mục tiêu là một helpdesk duy nhất.
""")

# =====================================================================
# 3 — ARCHITECTURE
# =====================================================================
s = content("System at a glance", "02 · SYSTEM DESIGN", 3)
bands = [
    ("PRESENTATION", "Vue 3 SPA", 1.50, 1.14, BLUE, BLUE_SOFT,
     ["Vue 3 + Vite", "Pinia + Router", "Quill + DOMPurify"]),
    ("APPLICATION", "Express API", 2.88, 1.42, TEAL, TEAL_SOFT,
     ["Tickets · Groups", "JWT + RBAC", "Assignment + SLA", "Mail + HelpBot"]),
    ("DATA", "PostgreSQL", 4.54, 0.98, RGBColor(0x6B, 0x3F, 0x9E), RGBColor(0xF3, 0xEF, 0xFA),
     ["Core records", "18 tables", "Audit + migrations"]),
]
for label, sublabel, y, h, accent, tint, cols in bands:
    add_rect(s, 0.95, y, 11.85, h, fill=tint, line=BLUE_LINE, radius=0.04)
    tabw = 1.85
    add_rect(s, 0.95, y, tabw, h, fill=accent, line=None, radius=0.04)
    add_text(s, 1.08, y + 0.10, tabw - 0.2, 0.22, label, size=9.5, bold=True, color=WHITE)
    add_text(s, 1.08, y + 0.36, tabw - 0.2, 0.32, sublabel, size=14, bold=True, color=WHITE)
    n = len(cols)
    avail = 11.85 - tabw - 0.20
    cw = avail / n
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
         "External: LLM · SMTP / Mailpit      |      Security: JWT + bcrypt · role checks in the API",
         size=11.2, font=FONT_SEMI, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.45, 11.6, 0.22, "A conventional stack: the demo runs on the same three tiers.", size=8.8, italic=True, color=MUTED2)
add_notes(s, """
Three tiers: Vue 3 on the front, Express in the middle, PostgreSQL at the back. JWT and RBAC in the API. LLM for the assistant, SMTP for mail; Mailpit locally. Do not read every module name.
VI: 3 tầng; nhấn mạnh JWT/RBAC và Mailpit.
""")

# =====================================================================
# 4 — ROLES + LIFECYCLE
# =====================================================================
s = content("Roles, and one ticket flow", "02 · ROLES & FLOW", 4)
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
states = ["Pending", "In progress", "Resolved", "Closed"]
for i, st in enumerate(states):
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
# 5 — ASSIGNMENT + SLA
# =====================================================================
s = content("Assignment and SLA", "02 · ASSIGNMENT & SLA", 5)
add_label(s, 0.95, 1.52, 5.7, "ASSIGNMENT")
modes = [
    ("Manual", "Admin chooses; capacity checked.", BLUE),
    ("Round-robin", "Oldest assignment first.", TEAL),
    ("Load-based", "Fewest open tickets first.", AMBER),
]
yy = 1.82
for name, body, accent in modes:
    add_rect(s, 0.95, yy, 5.75, 0.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, yy, 0.06, 0.72, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 1.15, yy + 0.10, 1.55, 0.28, name, size=11.5, bold=True, color=accent)
    add_text(s, 2.75, yy + 0.08, 3.8, 0.54, body, size=12.2, font=FONT_SEMI, color=INK, anchor=MSO_ANCHOR.MIDDLE)
    yy += 0.84
add_rect(s, 0.95, 4.48, 5.75, 0.85, fill=AMBER_SOFT, line=AMBER_LINE, radius=0.05)
add_text(s, 1.15, 4.58, 5.35, 0.60,
         "Guards: active · under capacity · not overdue\nNo candidate → stays unassigned.",
         size=11.8, font=FONT_SEMI, color=AMBER, spacing=1.12)
add_text(s, 0.95, 5.55, 5.7, 0.22, "The same capacity check is enforced in the API.", size=8.8, italic=True, color=MUTED2)

add_label(s, 6.95, 1.52, 5.7, "SLA & ESCALATION")
deadlines = [("8 h", "High", RED), ("24 h", "Medium", AMBER), ("72 h", "Low", GREEN)]
for i, (big, label, color) in enumerate(deadlines):
    x = 6.95 + i * 1.90
    add_rect(s, x, 1.82, 1.78, 0.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_text(s, x + 0.12, 1.88, 0.70, 0.40, big, size=17, bold=True, color=color)
    add_text(s, x + 0.82, 1.98, 0.90, 0.24, label, size=9.2, bold=True, color=MUTED)
add_text(s, 6.95, 2.78, 5.7, 0.22, "Deadline from priority; recalculated when priority changes.", size=8.8, italic=True, color=MUTED2)
sla = [
    "Scheduler every 5 minutes.",
    "Flag once, write history, notify admins.",
    "Pinned to the top; excluded from auto-assign.",
    "No status change. No reassignment.",
]
yy = 3.15
for b in sla:
    add_bullet(s, 6.98, yy, 5.65, b, size=12.3, dot=AMBER, gap=0.22)
    yy += 0.52
add_rect(s, 6.95, 5.45, 5.55, 0.52, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 7.10, 5.54, 5.3, 0.32, "Pinned · Notified · Not reassigned", size=9.5, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
add_notes(s, """
Assignment and SLA are separate. The three modes share the same guards. Overdue tickets are skipped by auto-assign. Escalation is visibility, not reassignment.
VI: Assignment + SLA; escalation không đổi status, không gán người.
""")

# =====================================================================
# 6 — KNOWLEDGE + HELPBOT
# =====================================================================
s = content("Knowledge and a grounded assistant", "02 · KNOWLEDGE & AI", 6)
add_rect(s, 0.95, 1.55, 5.75, 4.45, fill=WHITE, line=BLUE_LINE, radius=0.05)
add_text(s, 1.25, 1.75, 5.0, 0.34, "Knowledge base", size=17, bold=True, color=INK)
kb = [
    "Articles with group, category and published flag.",
    "Quill editor; HTML sanitized with DOMPurify.",
    "Drafts hidden; requesters search the FAQ.",
    "Agents insert KB guidance into replies.",
]
yy = 2.30
for b in kb:
    add_bullet(s, 1.28, yy, 5.0, b, size=11.8, dot=BLUE_MID, gap=0.22)
    yy += 0.78
add_text(s, 1.25, 5.45, 5.1, 0.22, "Same taxonomy as tickets → routing and retrieval stay aligned.", size=8.8, italic=True, color=MUTED2)

add_rect(s, 6.85, 1.55, 5.95, 4.45, fill=TEAL_SOFT, line=BLUE_LINE, radius=0.05)
add_text(s, 7.15, 1.75, 5.2, 0.34, "HelpBot", size=17, bold=True, color=TEAL)
steps = ["Retrieve", "Redact", "Answer", "Fallback"]
for i, st in enumerate(steps):
    x = 7.15 + i * 1.35
    add_rect(s, x, 2.25, 1.18, 0.42, fill=WHITE, line=BLUE_LINE, radius=0.3)
    add_text(s, x, 2.33, 1.18, 0.26, st, size=9.4, bold=True, color=TEAL, align=PP_ALIGN.CENTER)
ai = [
    "Published KB + approved resolved tickets.",
    "Personal data redacted; internal notes never used.",
    "No source → fixed fallback, no model call.",
    "Category hint follows the same grounding rule.",
]
yy = 2.95
for b in ai:
    add_bullet(s, 7.18, yy, 5.2, b, size=11.6, dot=TEAL, gap=0.22)
    yy += 0.70
add_text(s, 7.15, 5.55, 5.0, 0.22, "Recorded behavior; live AI is optional and needs a key.", size=8.8, italic=True, color=MUTED2)
add_notes(s, """
Knowledge is one article model, one taxonomy. HelpBot answers only from published KB and approved resolved tickets; no source means a fixed fallback, no model call. Category hint uses the same rule.
VI: KB + HelpBot; không nguồn thì fallback, không gọi model.
""")

# =====================================================================
# 7 — EMAIL + DASHBOARD
# =====================================================================
s = content("Email and the operations view", "02 · OPERATIONS", 7)
add_text(s, 0.95, 1.55, 5.7, 0.28, "EMAIL LOOP", size=9.5, bold=True, color=MUTED2)
rows = [
    ("Outbox", "Worker every 15 s; 3 retries.", BLUE),
    ("Reply-To", "Carries the ticket id.", TEAL),
    ("Inbound", "Poll every 20 s; participant check.", AMBER),
    ("Quoted text", "Stripped before the comment.", RGBColor(0x6B, 0x3F, 0x9E)),
]
yy = 1.90
for head, body, accent in rows:
    add_rect(s, 0.95, yy, 5.70, 0.72, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, yy, 0.06, 0.72, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 1.15, yy + 0.10, 1.55, 0.26, head, size=10.8, bold=True, color=accent)
    add_text(s, 2.60, yy + 0.06, 3.85, 0.60, body, size=10.8, font=FONT_SEMI, color=INK, anchor=MSO_ANCHOR.MIDDLE)
    yy += 0.86

add_label(s, 6.85, 1.55, 5.8, "DASHBOARD")
add_picture_fit(s, os.path.join(SHOT, "dashboard.png"), 6.85, 1.83, 5.85, 2.42, shadow=True)
add_text(s, 6.85, 4.40, 5.8, 0.55, "Backlog, SLA, workload and CSAT — filtered by 7 / 30 / 90 days or all time.", size=10.2, font=FONT_SEMI, color=MUTED, spacing=1.1)
add_text(s, 6.85, 5.10, 5.75, 0.22, "Filter: 7 / 30 / 90 / all  ·  CSAT from requester ratings", size=9.2, font=FONT_SEMI, color=BLUE_DARK)
add_text(s, 6.85, 5.48, 5.75, 0.22, "One screen for the manager's morning check.", size=8.8, italic=True, color=MUTED2)

add_rect(s, 0.95, 6.02, 11.85, 0.40, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.12, 6.10, 11.5, 0.25,
         "Mailpit is the local SMTP test server. Production changes the configuration only.",
         size=9.6, font=FONT_SEMI, color=BLUE_DARK, align=PP_ALIGN.CENTER)
add_notes(s, """
E-mail closes the loop: outbox, Reply-To with ticket id, inbound reply becomes a comment. Dashboard gives backlog, SLA, workload and CSAT.
VI: Email loop + dashboard; Mailpit chỉ là test server.
""")

# =====================================================================
# 8 — LIMITATIONS + CONCLUSION
# =====================================================================
s = content("What is next", "03 · WRAP-UP", 8)
add_text(s, 0.95, 1.55, 5.6, 0.25, "LIMITATIONS", size=9.5, bold=True, color=MUTED2)
add_text(s, 6.85, 1.55, 5.6, 0.25, "TAKEAWAYS", size=9.5, bold=True, color=BLUE_MID)
lims = ["Demo data, not production", "External LLM dependency", "Fixed-hour SLA + e-mail polling"]
futs = ["Complete helpdesk", "Capacity-aware assignment", "Grounded assistant"]
for i in range(3):
    y = 2.00 + i * 1.02
    add_rect(s, 0.95, y, 5.55, 0.78, fill=WHITE if i % 2 == 0 else GREY_SOFT, line=BLUE_LINE, radius=0.05)
    add_text(s, 1.15, y, 5.2, 0.78, "·  " + lims[i], size=11.2, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
    add_rect(s, 6.82, y, 5.55, 0.78, fill=BLUE_SOFT if i % 2 == 0 else WHITE, line=BLUE_LINE, radius=0.05)
    add_text(s, 7.02, y, 5.2, 0.78, "→  " + futs[i], size=11.2, font=FONT_SEMI, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)

add_rect(s, 0.95, 5.30, 11.85, 0.78, fill=BLUE, line=None, radius=0.06)
add_text(s, 1.2, 5.40, 11.3, 0.55, "Transparent rules + source-grounded AI", size=16.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.25, 11.6, 0.25, "Next: the live demo.", size=10.5, bold=True, color=BLUE_MID, align=PP_ALIGN.CENTER)
add_notes(s, """
Keep this short: three practical limitations, three takeaways. The main takeaway is transparent rules plus source-grounded AI. Then move to the live demo.
VI: 3 hạn chế, 3 kết quả; chuyển demo.
""")

# =====================================================================
# 9 — LIVE DEMO
# =====================================================================
s = content("Live demo", "04 · LIVE DEMO", 9, demo=True)
add_text(s, 0.95, 1.55, 11.8, 0.30,
         "The report is finished. Everything from here runs on the actual system.",
         size=11, font=FONT_SEMI, color=MUTED)
demos = [
    ("01", "Assignment & capacity", "Admin", BLUE,
     "Auto-assign 12 tickets; full agents disabled; assign a free agent."),
    ("02", "SLA & escalation", "Admin", AMBER,
     "Create overdue tickets; escalate; pinned rows and admin inbox."),
    ("03", "Email loop", "Admin + Mailpit", TEAL,
     "Send a test mail; reply from Mailpit; comment appears on the ticket."),
    ("04", "Category hint & HelpBot", "User", RGBColor(0x6B, 0x3F, 0x9E),
     "Optional; needs a key. Category hint, grounded answer, fallback."),
]
for i, (num, name, window, accent, body) in enumerate(demos):
    y = 2.00 + i * 0.94
    add_rect(s, 0.95, y, 11.85, 0.82, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, y, 0.06, 0.82, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_circle_num(s, 1.15, y + 0.18, 0.36, num, fill=accent, color=WHITE, size=8.5)
    add_text(s, 1.70, y + 0.11, 3.1, 0.30, name, size=12.2, bold=True, color=INK)
    add_text(s, 1.70, y + 0.44, 3.1, 0.22, window, size=8.8, bold=True, color=accent)
    add_text(s, 4.95, y + 0.13, 7.4, 0.58, body, size=10.8, font=FONT_SEMI, color=MUTED, spacing=1.05)

add_text(s, 0.95, 5.92, 11.8, 0.22, "Order: assignment → escalation → email → AI (optional). Return to PowerPoint for Q&A.", size=8.8, italic=True, color=MUTED2)
add_rect(s, 0.95, 6.18, 11.85, 0.34, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.10, 6.23, 11.5, 0.24, "If the AI key is missing, skip step 04; S6 already shows the recorded behavior.", size=8.6, color=BLUE_DARK, align=PP_ALIGN.CENTER)
add_notes(s, """
[LIVE DEMO · 5:15]
Say: The report is finished. I will run four flows: assignment, escalation, email, then the assistant if the key is configured.
1. Assignment (1:30): Admin → Tickets → search Example → Auto-assign → open a T4/T5 ticket → point T1/T2 disabled → choose T3 → Apply.
2. Escalation (1:15): Settings → Demo tools → Create overdue tickets → Tickets → Escalate (3) → pinned rows → Inbox.
3. Email (1:15): Settings → Email → Send test email → Mailpit → open ticket mail → Reply → back to ticket.
4. AI (1:15, optional): User → New Ticket → pause for hint → accept → chat password reset → off-topic. If no key, skip.
Return to PowerPoint, press →.
VI: Demo liền mạch 4 bước; báo cáo đã xong trước đó.
""")

# =====================================================================
# 10 — THANK YOU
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
add_notes(s, """
Say: Thank you for your attention. I am ready to answer the committee's questions.
VI: Cảm ơn; trả lời câu hỏi, không có appendix.
""")

prs.save(os.path.join(ROOT, "BC_LV_B2205970_defense.pptx"))
print("saved concise deck:", len(prs.slides))



