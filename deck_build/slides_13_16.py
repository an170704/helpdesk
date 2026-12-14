# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from build_deck import *

DECK = os.path.join(ROOT, "BC_LV_B2205970_defense.pptx")
prs = Presentation(DECK)

# =====================================================================
# S13 — LIMITATIONS / NEXT STEPS
# =====================================================================
s = new_slide(prs, "Limitations and next steps", "04 · NEXT STEPS", n=13)
add_text(s, 0.98, 1.55, 5.6, 0.25, "LIMITATIONS", size=9, bold=True, color=MUTED2)
add_text(s, 6.85, 1.55, 5.6, 0.25, "NEXT STEPS", size=9, bold=True, color=BLUE_MID)
lims = [
    "Demo dataset, not production data",
    "Single-instance deployment",
    "External LLM dependency",
    "Fixed-hour SLA, not business hours",
    "Email relies on polling (≤ 20 s)",
    "Keyword retrieval, no embeddings",
]
futs = [
    "Production data migration",
    "Monitoring and backup",
    "Local / self-hosted model option",
    "Business-hour-aware SLA",
    "IMAP / webhooks, SPF and DKIM",
    "Embedding retrieval and SSO",
]
for i in range(6):
    y = 1.90 + i * 0.72
    add_rect(s, 0.95, y, 5.55, 0.60, fill=WHITE if i % 2 == 0 else GREY_SOFT, line=BLUE_LINE, radius=0.05)
    add_text(s, 1.12, y, 5.2, 0.60, "·  " + lims[i], size=9.8, color=MUTED, anchor=MSO_ANCHOR.MIDDLE)
    add_rect(s, 6.82, y, 5.55, 0.60, fill=BLUE_SOFT if i % 2 == 0 else WHITE, line=BLUE_LINE, radius=0.05)
    add_text(s, 6.99, y, 5.2, 0.60, "→  " + futs[i], size=9.8, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.25, 11.6, 0.25,
         "A demo deployment, not an enterprise rollout — the next steps are practical and scoped.",
         size=8.6, italic=True, color=MUTED2)
add_notes(s, """
[07:30-08:05 · S13]
Say: The boundaries are practical. This is a demo deployment with a demo dataset, a single instance, an external model, fixed-hour SLA, polling for mail and keyword retrieval. The next steps are production data, monitoring, a local model option, business-hour SLA, IMAP or webhooks, and embedding retrieval with SSO.
Cue: one line per row; do not over-explain.
VI: Nói thẳng đây là demo, không phải production; mỗi hạn chế đi kèm hướng làm tiếp.
""")

# =====================================================================
# S14 — CONCLUSION
# =====================================================================
s = new_slide(prs, "Conclusion", "05 · CONCLUSION", n=14)
rqs = [
    ("RQ1", "A complete, role-based helpdesk with routing, lifecycle, SLA and knowledge management.", BLUE),
    ("RQ2", "Capacity-aware auto-assignment removes the manual backlog and balances load; the guard prevents overload.", TEAL),
    ("RQ3", "Grounding plus a deterministic fallback makes the assistant safe; the category hint follows the same rule.", AMBER),
]
yy = 1.62
for tag, body, accent in rqs:
    add_rect(s, 0.95, yy, 11.85, 0.98, fill=WHITE, line=BLUE_LINE, radius=0.06)
    add_text(s, 1.15, yy, 0.65, 0.98, tag, size=10, bold=True, color=accent, anchor=MSO_ANCHOR.MIDDLE)
    add_text(s, 1.95, yy, 10.5, 0.98, body, size=10.8, color=INK, spacing=1.02, anchor=MSO_ANCHOR.MIDDLE)
    yy += 1.14

add_rect(s, 0.95, 5.20, 11.85, 0.82, fill=BLUE, line=None, radius=0.06)
add_text(s, 1.2, 5.32, 11.3, 0.55,
         "Transparent rules + source-grounded AI",
         size=16, bold=True, color=WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
add_text(s, 0.95, 6.22, 11.6, 0.25,
         "Built, demonstrated and verified end to end in the demo environment.",
         size=9, italic=True, color=MUTED2, align=PP_ALIGN.CENTER)
add_notes(s, """
[08:05-08:30 · S14]
Say: To conclude: RQ1, the system delivers a complete role-based helpdesk with routing, lifecycle, SLA and knowledge management. RQ2, capacity-aware auto-assignment removes the manual backlog and balances load, while the guard prevents overload. RQ3, grounding plus a deterministic fallback makes the assistant safe. The takeaway is transparent rules plus source-grounded AI. The report is finished; I will now show the running system.
Cue: slow down on the takeaway, then move to the Live demo slide.
VI: Chốt 1 câu: quy tắc minh bạch + AI có căn cứ; hết phần báo cáo, chuyển sang demo.
""")

# =====================================================================
# S15 — LIVE DEMO AGENDA
# =====================================================================
s = new_slide(prs, "Live demo", "06 · LIVE DEMO", n=15)
add_text(s, 0.95, 1.55, 11.8, 0.3,
         "The report is finished. Everything from here runs on the actual system.",
         size=10.5, color=MUTED)

demos = [
    ("01", "Assignment & capacity", "Admin", BLUE,
     "Auto-assign 12 tickets; full agents are disabled; assign a free agent."),
    ("02", "SLA & escalation", "Admin", AMBER,
     "Create overdue tickets; escalate; show pinned rows and the admin inbox."),
    ("03", "Email loop", "Admin + Mailpit", TEAL,
     "Send a test mail; reply from Mailpit; the reply becomes a ticket comment."),
    ("04", "Category hint & HelpBot", "User", RGBColor(0x6B, 0x3F, 0x9E),
     "Optional — needs an LLM key. Category hint, grounded answer, fallback."),
]
for i, (num, name, window, accent, body) in enumerate(demos):
    y = 2.05 + i * 0.90
    add_rect(s, 0.95, y, 11.85, 0.78, fill=WHITE, line=BLUE_LINE, radius=0.05)
    add_rect(s, 0.95, y, 0.06, 0.78, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_circle_num(s, 1.15, y + 0.15, 0.34, num, fill=accent, color=WHITE, size=8)
    add_text(s, 1.68, y + 0.10, 3.0, 0.28, name, size=10.8, bold=True, color=INK)
    add_text(s, 1.68, y + 0.40, 3.0, 0.22, window, size=8.2, bold=True, color=accent)
    add_text(s, 4.85, y + 0.12, 7.65, 0.52, body, size=9.4, color=MUTED, spacing=1.02)

add_text(s, 0.95, 5.72, 11.8, 0.22,
         "Order: assignment → escalation → email → AI. Return to PowerPoint afterwards for Q&A.",
         size=8.4, italic=True, color=MUTED2)
add_rect(s, 0.95, 6.08, 11.85, 0.42, fill=BLUE_SOFT, line=BLUE_LINE, radius=0.3)
add_text(s, 1.12, 6.15, 11.5, 0.28,
         "If the AI key is missing, skip step 04 — the slide already shows the recorded behavior, and A8 has the category hint.",
         size=8.6, color=BLUE_DARK, anchor=MSO_ANCHOR.MIDDLE)
add_notes(s, """
[08:30-14:20 · S15 + LIVE DEMO]
Say: The report is finished. I will now run the four flows on the actual system, in this order: assignment, escalation, email, then the assistant if the key is configured.
DEMO 1 — Assignment (1:30):
1. Admin window → Tickets. Search "Example".
2. Click Auto-assign (12). Say: load-based fills T1 to 1/1 and T2 to 3/3, then balances T3–T6.
3. Open a ticket currently assigned to T4 or T5. Point to T1 1/1 and T2 3/3, both red and disabled. T3 is 2/12.
4. Choose T3 → Apply changes. Say: the badge refreshes immediately.
DEMO 2 — Escalation (1:15):
1. Settings → Demo tools → Create overdue tickets.
2. Tickets → point to Escalate (3). Click it.
3. Show the three tickets pinned with the amber Escalated badge.
4. Open Inbox. Show the notification. Say: status unchanged, nobody assigned.
DEMO 3 — Email (1:15):
1. Settings → Email → Send test email. Show the green confirmation.
2. Switch to Mailpit. Show the test message and a ticket notification.
3. Point to Reply-To: reply+<id>@hurtdesk.local. Reply "Confirmed, the issue is resolved." and send.
4. Return to the ticket. Wait up to 20 s; the reply appears as a public comment.
DEMO 4 — AI (1:15, optional):
1. User window → New Ticket. Type the prepared description and pause; show the category hint.
2. Accept it. Open the chat: ask the password-reset question; then ask an off-topic question.
3. Point to the grounded answer and the fallback.
4. If the key is missing: skip this segment and refer to Figure 4.6 on the S10 slide. Do not debug on stage.
Close: return to PowerPoint, press → to the Thank you slide.
VI: Báo cáo xong mới demo; demo liền mạch 4 bước, không quay lại slide giữa chừng.
""")

# =====================================================================
# S16 — THANK YOU
# =====================================================================
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.left = Inches(0.54); s.shapes.title.top = Inches(2.05)
s.shapes.title.width = Inches(12.25); s.shapes.title.height = Inches(1.4)
tf = s.shapes.title.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Thank you"
r.font.name = FONT_SEMI; r.font.size = Pt(44); r.font.bold = True; r.font.color.rgb = WHITE

sub = s.placeholders[1]
sub.left = Inches(0.54); sub.top = Inches(3.62); sub.width = Inches(12.25); sub.height = Inches(0.55)
tf = sub.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = "Questions & discussion"
r.font.name = FONT; r.font.size = Pt(20); r.font.color.rgb = RGBColor(0xDF, 0xEC, 0xFF)

pres = s.placeholders[12]
pres.left = Inches(0.54); pres.top = Inches(5.38); pres.width = Inches(12.25); pres.height = Inches(0.85)
tf = pres.text_frame; tf.clear()
p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.line_spacing = 1.15
r = p.add_run(); r.text = "Lam Thanh An  ·  B2205970  ·  lamthanhan@company.com\nHurtDesk — Building an Internal Enterprise Helpdesk System"
r.font.name = FONT; r.font.size = Pt(11.5); r.font.color.rgb = RGBColor(0xE8, 0xF1, 0xFF)

add_text(s, 0.54, 6.45, 12.25, 0.28,
         "College of Information and Communication Technology  ·  Can Tho University  ·  December 2026",
         size=9.5, color=RGBColor(0xC9, 0xDD, 0xF7), align=PP_ALIGN.CENTER)
add_notes(s, """
[14:20-14:25 · S16]
Say: Thank you for your attention. I am happy to answer your questions.
Cue: stop, breathe, keep this slide up. Answer questions verbally; this deck has no appendix.
VI: Cảm ơn; giữ slide này; trả lời miệng, không có backup slide.
""")

prs.save(DECK)
print("saved main slides:", len(prs.slides))


