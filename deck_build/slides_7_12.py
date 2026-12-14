# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from build_deck import *

DECK = os.path.join(ROOT, "BC_LV_B2205970_defense.pptx")
prs = Presentation(DECK)

# =====================================================================
# S7 — ASSIGNMENT + DEMO 1
# =====================================================================
s = new_slide(prs, "Routing first, then capacity-aware assignment", "03 · ASSIGNMENT", demo=False, n=7)
chain = ["Ticket", "Category", "Group", "Agent pool"]
for i, c in enumerate(chain):
    x = 0.95 + i * 1.86
    add_rect(s, x, 1.55, 1.55, 0.44, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.25)
    add_text(s, x, 1.62, 1.55, 0.28, c, size=9.5, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
    if i < 3:
        add_text(s, x + 1.56, 1.63, 0.3, 0.25, "→", size=12, bold=True, color=MUTED2, align=PP_ALIGN.CENTER)

modes = [
    ("Manual", "Admin chooses the agent; assigning beyond capacity is rejected.", BLUE),
    ("Round-robin", "Oldest last assignment first; agents at capacity are skipped.", TEAL),
    ("Load-based", "Fewest open tickets first; ties by the oldest assignment.", AMBER),
]
yy = 2.30
for name, body, accent in modes:
    add_rect(s, 0.95, yy, 7.55, 0.66, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_rect(s, 0.95, yy, 0.06, 0.66, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 1.15, yy + 0.18, 1.55, 0.28, name, size=10.5, bold=True, color=accent)
    add_text(s, 2.72, yy + 0.16, 5.6, 0.34, body, size=9.8, color=INK)
    yy += 0.78

add_rect(s, 0.95, 4.78, 7.55, 1.18, fill=AMBER_SOFT, line=AMBER_LINE, radius=0.06)
add_text(s, 1.15, 4.90, 2.0, 0.2, "GUARDS", size=8, bold=True, color=AMBER)
add_text(s, 1.15, 5.14, 7.1, 0.4,
         "Active  ·  below capacity  ·  not overdue",
         size=11.2, bold=True, color=AMBER)
add_text(s, 1.15, 5.48, 7.1, 0.42,
         "No candidate → the ticket stays unassigned. Manual override goes through the same check.",
         size=9.5, color=RGBColor(0x7A, 0x45, 0x12), spacing=1.05)

add_label(s, 9.55, 1.55, 3.0, "LIVE · CAPACITY GUARD")
add_picture_fit(s, os.path.join(SHOT, "dropdown_clean2.png"), 9.55, 1.85, 2.50, 4.25, shadow=True)
add_text(s, 9.55, 6.18, 2.8, 0.4,
         "T1 1/1 and T2 3/3 are greyed out. T3 2/12 still has a free slot.",
         size=9, color=MUTED, spacing=1.05)
add_notes(s, """
[03:50-04:30 · S7]
Say: Routing decides the group; assignment decides the person. Manual, round-robin and load-based share the same guards: active, below capacity and not overdue. The queue shows full agents disabled in the dropdown; a free agent can still be selected. Auto-assign applies the same rule to every eligible ticket. The live demo at the end will show this on the real queue.
Cue: point to the mode rows, then the disabled T1/T2 options.
VI: Routing → group → agent; full agent bị chặn; auto-assign áp dụng cùng rule.
""")

# =====================================================================
# S8 — SLA + DEMO 2
# =====================================================================
s = new_slide(prs, "SLA and escalation", "03 · SLA", demo=False, n=8)
deadlines = [("8 h", "High", RED), ("24 h", "Medium", AMBER), ("72 h", "Low", GREEN)]
for i, (big, label, color) in enumerate(deadlines):
    x = 0.95 + i * 2.38
    add_rect(s, x, 1.55, 2.22, 0.82, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_text(s, x + 0.16, 1.62, 0.85, 0.50, big, size=19, bold=True, color=color)
    add_text(s, x + 1.02, 1.68, 1.1, 0.22, label, size=8.2, bold=True, color=MUTED)
    add_text(s, x + 1.02, 1.94, 1.1, 0.20, "priority", size=7.5, color=MUTED2)
add_text(s, 0.95, 2.48, 7.1, 0.22,
         "Deadline comes from priority and is recalculated when priority changes.",
         size=8.2, italic=True, color=MUTED2)

bullets = [
    ("Overdue", "past the deadline while still pending or in progress.", RED),
    ("Scheduler every 5 min", "flags once, writes history, notifies the agent and all admins.", BLUE),
    ("Escalated", "pinned to the top of the queue and excluded from auto-assign.", AMBER),
    ("No reassignment", "escalation does not change status and does not assign anyone.", AMBER),
]
yy = 2.85
for lead, body, color in bullets:
    add_circle_num(s, 0.98, yy + 0.03, 0.26, "•", fill=color, color=WHITE, size=8)
    add_text(s, 1.38, yy - 0.02, 6.8, 0.26, lead, size=10.5, bold=True, color=color)
    add_text(s, 1.38, yy + 0.23, 6.8, 0.36, body, size=9.0, color=INK)
    yy += 0.78

add_rect(s, 0.95, 6.08, 7.15, 0.26, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.1, 6.11, 6.9, 0.2, "Pinned  ·  Notified  ·  Not reassigned", size=8.5, bold=True, color=BLUE_DARK)

add_label(s, 8.45, 1.55, 4.0, "LIVE · BEFORE")
add_picture_fit(s, os.path.join(SHOT, "escalate_badge.png"), 8.45, 1.80, 4.00, 0.88, shadow=True)
add_label(s, 8.45, 2.86, 4.0, "AFTER · PINNED + FLAGGED")
add_picture_fit(s, os.path.join(SHOT, "escalated_rows.png"), 8.45, 3.12, 4.00, 1.46, shadow=True)
add_label(s, 8.45, 4.78, 4.0, "ADMIN INBOX")
add_picture_fit(s, os.path.join(SHOT, "inbox_short.png"), 8.45, 5.03, 2.20, 1.57, shadow=True)
add_text(s, 10.85, 5.12, 1.62, 1.2,
         "Every admin gets the notification — including the one who clicked.",
         size=8.2, color=MUTED, spacing=1.12)
add_notes(s, """
[04:30-05:10 · S8]
Say: Each ticket gets a deadline from its priority: eight, twenty-four or seventy-two hours. The scheduler runs every five minutes; it flags overdue tickets once, writes history and notifies the agent and every administrator. Escalated tickets are pinned to the top and excluded from auto-assignment. Escalation does not change status and does not assign anyone.
Cue: point to the three deadline cards, then the "No reassignment" row.
VI: Deadline theo priority; scheduler 5 phút; escalated pinned; không đổi status, không gán người.
""")

# =====================================================================
# S9 — KNOWLEDGE BASE
# =====================================================================
s = new_slide(prs, "Knowledge that is reusable and safe", "02 · KNOWLEDGE BASE", n=9)
bullets = [
    "Articles: title, rich text, group/category and a published flag.",
    "Quill editor; HTML is sanitized with DOMPurify before rendering.",
    "Drafts are hidden; requesters search published articles in the FAQ.",
    "Agents insert KB guidance directly into a ticket reply.",
]
yy = 1.70
for b in bullets:
    add_bullet(s, 0.98, yy, 5.2, b, size=11.2, dot=BLUE_MID, gap=0.22)
    yy += 0.64
add_text(s, 0.95, 4.48, 4.9, 0.6,
         "The same group/category taxonomy as tickets keeps knowledge and routing aligned.",
         size=9.3, italic=True, color=MUTED2, spacing=1.05)
for i, chip in enumerate(["Quill 2", "DOMPurify", "Draft → Published"]):
    add_rect(s, 0.98 + i * 1.62, 5.20, 1.5, 0.34, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
    add_text(s, 0.98 + i * 1.62, 5.25, 1.5, 0.22, chip, size=8, bold=True, color=BLUE, align=PP_ALIGN.CENTER)
add_rect(s, 0.95, 5.85, 4.9, 0.55, fill=GREY_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.10, 5.94, 4.6, 0.36,
         "Draft → Published → visible in FAQ and retrievable by HelpBot",
         size=8.2, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)

add_label(s, 6.45, 1.55, 5.9, "LIVE · RICH-TEXT ARTICLE")
add_picture_fit(s, os.path.join(SHOT, "kb_editor_wide.png"), 6.45, 1.82, 5.90, 2.95, shadow=True)
add_label(s, 6.45, 4.98, 3.2, "SELF-SERVICE · FAQ")
add_picture_fit(s, os.path.join(SHOT, "faq_wide.png"), 6.45, 5.24, 3.20, 1.60, shadow=True)

add_rect(s, 9.95, 4.95, 2.80, 1.58, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
steps = [("DRAFT", MUTED2), ("PUBLISHED", GREEN), ("FAQ + HelpBot", BLUE)]
for i, (txt, color) in enumerate(steps):
    y = 5.10 + i * 0.44
    add_rect(s, 10.10, y, 1.05, 0.26, fill=WHITE, line=BLUE_LINE, radius=0.3)
    add_text(s, 10.10, y + 0.03, 1.05, 0.20, txt, size=6.8, bold=True, color=color, align=PP_ALIGN.CENTER)
    if i < 2:
        add_text(s, 11.20, y + 0.01, 0.25, 0.2, "→", size=8.5, bold=True, color=MUTED2)
    add_text(s, 11.48, y + 0.02, 1.15, 0.2,
             ["only editors", "requesters", "same AI source"][i], size=6.8, color=MUTED)
add_notes(s, """
[05:10-05:40 · S9]
Say: Knowledge is not a separate wiki. An article has a title, rich text, a group and category, and a published flag. The editor is Quill, and the HTML is sanitized with DOMPurify before it is rendered. Drafts are hidden; requesters browse published articles in the FAQ. Agents can insert an article directly into a reply. The taxonomy is the same as tickets, so knowledge and routing stay aligned.
Cue: point to the Quill toolbar, then the FAQ card.
VI: Quill + DOMPurify; cùng taxonomy với ticket; draft ẩn với user.
""")

# =====================================================================
# S10 — HELPBOT + DEMO 3
# =====================================================================
s = new_slide(prs, "HelpBot answers only when grounded", "03 · HELPBOT", demo=False, n=10)
pipe = [("Question", "user asks"), ("Retrieve", "KB + approved cases"), ("Redact", "emails, phones"), ("Answer / fallback", "grounded or refuse")]
for i, (head, sub) in enumerate(pipe):
    x = 0.95 + i * 2.92
    add_rect(s, x, 1.55, 2.58, 0.78, fill=WHITE, line=BLUE_LINE, radius=0.08)
    add_text(s, x + 0.12, 1.62, 2.35, 0.25, head, size=10.2, bold=True, color=BLUE_DARK, align=PP_ALIGN.CENTER)
    add_text(s, x + 0.12, 1.88, 2.35, 0.2, sub, size=7.5, color=MUTED2, align=PP_ALIGN.CENTER)
    if i < 3:
        add_text(s, x + 2.60, 1.75, 0.3, 0.25, "→", size=12, bold=True, color=MUTED2, align=PP_ALIGN.CENTER)

bullets = [
    "Published KB articles + resolved tickets explicitly approved for bot use.",
    "Internal notes are never used; e-mails and phone numbers are redacted.",
    "No source → deterministic fallback, and the model is not called at all.",
    "Provider, model, key and toggles are configurable at runtime; transcripts are reviewable.",
]
yy = 2.72
for b in bullets:
    add_bullet(s, 0.98, yy, 4.85, b, size=9.9, dot=TEAL, gap=0.21)
    yy += 0.73

add_rect(s, 0.95, 5.78, 2.2, 0.38, fill=GREEN_SOFT, line=RGBColor(0xBF, 0xE3, 0xCB), radius=0.3)
add_text(s, 0.95, 5.83, 2.2, 0.22, "Grounded answers", size=8, bold=True, color=GREEN, align=PP_ALIGN.CENTER)
add_rect(s, 3.27, 5.78, 2.55, 0.38, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 3.27, 5.83, 2.55, 0.22, "Category hint · real catalog", size=8, bold=True, color=BLUE, align=PP_ALIGN.CENTER)

add_label(s, 6.0, 2.45, 6.35, "RECORDED FROM THE WORKING SYSTEM")
add_picture_fit(s, os.path.join(FIG, "fig_4_6.png"), 6.1, 2.62, 6.20, 3.87, shadow=True)
add_notes(s, """
[05:40-06:20 · S10]
Say: HelpBot retrieves only published KB articles and resolved tickets approved for bot use. It redacts personal data, never uses internal notes and never reveals the model. When no source exists, it returns a fixed fallback without calling the model. The category suggestion applies the same grounding rule at ticket creation. The slide shows recorded behavior; the live demo at the end is optional and needs an LLM key.
Cue: point to the pipeline, then the fallback panel.
VI: Chỉ trả lời khi có nguồn; không nguồn thì fallback, không gọi model; demo AI cần key.
""")

# =====================================================================
# S11 — EMAIL + DEMO 4
# =====================================================================
s = new_slide(prs, "Email closes the loop", "03 · EMAIL", demo=False, n=11)
add_label(s, 0.95, 1.55, 6.2, "OUTBOUND + INBOUND")
add_picture_fit(s, os.path.join(FIG, "fig_3_7.png"), 0.95, 1.82, 6.25, 3.74, border=True)
add_text(s, 0.95, 5.65, 6.2, 0.22, "Figure 3.7 — outbound queue and reply-by-email", size=7.5, color=MUTED2)
add_rect(s, 0.95, 5.95, 6.25, 0.53, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.12, 6.04, 5.95, 0.38,
         "Mailpit is the local SMTP test server. Production changes the SMTP configuration only.",
         size=8.2, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)

add_label(s, 7.55, 1.55, 4.9, "MAILPIT · REPLY-TO ENCODES THE TICKET")
add_picture_fit(s, os.path.join(SHOT, "mailpit.png"), 7.55, 1.82, 4.90, 1.18, shadow=True)
add_rect(s, 7.55, 3.15, 4.90, 0.98, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.06)
add_text(s, 7.72, 3.24, 4.6, 0.25, "HEADER ON THE DELIVERED MAIL", size=7, bold=True, color=MUTED2)
add_text(s, 7.72, 3.50, 4.6, 0.25, "Reply-To:  reply+199@hurtdesk.local", size=10.5, bold=True, color=BLUE_DARK)
add_text(s, 7.72, 3.78, 4.6, 0.22, "The ticket id travels with the address; no subject parsing needed.", size=7.5, color=MUTED)

rows = [
    ("Outbox", "worker every 15 s · 3 retries · status and manual retry", BLUE),
    ("Inbound", "worker every 20 s · participant check · quoted text stripped", TEAL),
    ("Mailpit", "local SMTP test server · production changes configuration only", AMBER),
]
yy = 4.38
for head, body, color in rows:
    add_rect(s, 7.55, yy, 4.90, 0.64, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_rect(s, 7.55, yy, 0.05, 0.64, fill=color, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(s, 7.72, yy + 0.08, 0.8, 0.22, head, size=8, bold=True, color=color)
    add_text(s, 8.50, yy + 0.08, 3.85, 0.50, body, size=8.2, color=INK, spacing=1.02)
    yy += 0.72
add_notes(s, """
[06:20-07:00 · S11]
Say: Every in-app notification is also queued in the e-mail outbox. A worker sends it every fifteen seconds and retries up to three times. The Reply-To address carries the ticket id. A second worker polls the mailbox every twenty seconds, checks that the sender is a participant and adds a public comment. Mailpit is the local SMTP target; production changes the configuration only.
Cue: point to the Reply-To callout, then the three worker rows.
VI: Outbox 15s/3 retries; Reply-To chứa ticket id; inbound 20s; Mailpit chỉ là test server.
""")

# =====================================================================
# S12 — DASHBOARD
# =====================================================================
s = new_slide(prs, "Dashboard for operations", "02 · OPERATIONS", n=12)
add_text(s, 0.95, 1.52, 11.8, 0.3,
         "One screen for backlog, SLA and workload — filterable by 7, 30, 90 days or all time.",
         size=10.5, color=MUTED)
add_picture_fit(s, os.path.join(SHOT, "dashboard.png"), 1.15, 1.92, 11.00, 4.53, shadow=True)
add_text(s, 1.00, 6.52, 11.4, 0.22,
         "KPIs  ·  overdue drill-down  ·  workload by group and technician  ·  CSAT from requester ratings",
         size=8.2, color=MUTED2)
add_notes(s, """
[07:00-07:30 · S12]
Say: This is the screen a manager opens every morning. It shows unresolved, due today, overdue, in progress, unassigned and resolved tickets. Below it: overdue drill-down, workload by group and by technician, top requesters, and CSAT from requester ratings. The time filter recomputes every indicator.
Cue: point to the red Overdue tile, then the workload chart.
VI: Màn hình vận hành: backlog, SLA, workload, CSAT; filter thời gian.
""")

prs.save(DECK)
print("saved through 12:", len(prs.slides))










