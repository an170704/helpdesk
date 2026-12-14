# DEFENSE PRESENTATION SCRIPT
**HurtDesk — Building an Internal Enterprise Helpdesk System**
Lam Thanh An

**PowerPoint presentation: 7:15 · Demo: separate script (DEMO.md)**

---

## 1. Opening — 0:00–0:10

Good afternoon, members of the committee. My name is Lam Thanh An. The thesis I am presenting is *Building an Internal Enterprise Helpdesk System*.

The presentation follows four steps: the problem and the scope; the architecture and the main workflows; what the system provides; and finally, the live demonstration. I will begin with the problem.

---

## 2. The problem — 0:10–0:45

To explain why this system exists, it is useful to start with how internal support usually works. Requests arrive through chat, e-mail, spreadsheets, and direct requests. Because these channels do not share a record, ownership is unclear, status is unreliable, and deadlines are invisible. Managers cannot see the backlog, and the same answer is written again and again.

The objective, therefore, is not simply to digitize a form. It is to create one record with clear ownership, a measurable SLA, and reusable knowledge.

That objective also defines the scope of the system.

---

## 3. Scope — 0:45–1:20

The scope is organized into four connected areas.

Ticketing provides the record itself: creation, assignment, comments, attachments, status, and reopening.

Routing and SLA provide ownership and deadlines: groups and categories, three assignment modes, capacity limits, and escalation.

Knowledge and AI provide reuse: articles, the FAQ, the grounded assistant, and the category hint.

Mail and reporting provide communication and oversight: the outbound queue, reply-by-email, the dashboard, and customer satisfaction.

Mobile access, single sign-on, and production deployment are outside the scope of this thesis.

With the scope defined, the next question is how the system is built.

---

## 4. Architecture — 1:20–2:05

The system follows a three-tier architecture.

The presentation tier is a Vue 3 application, built with Vite, Pinia, and Vue Router. It provides separate portals for requesters, technicians, and administrators.

The application tier is an Express API. It enforces authentication and role-based access with JWT and bcrypt, and implements routing, assignment, SLA, e-mail, and the assistant.

The data tier is PostgreSQL, with sixteen tables and versioned migrations.

This separation matters because the interface can evolve without changing the business rules, and those rules remain enforced in one place.

The assistant is an external API integration: the current configuration uses the DeepSeek API, model deepseek-flash, over HTTPS. It does not run a language model locally. E-mail uses SMTP, with Mailpit as the local mail server during the demonstration.

The next question is what those business rules are, starting with access.

---

## 5. Roles and ticket flow — 2:05–2:45

Access is defined by three roles.

A requester creates and tracks only their own tickets and can reopen one within seven days.

A technician works the assigned queue, writes public replies or internal notes, and can insert knowledge-base guidance.

An administrator manages users and groups, configures assignment and SLA, closes tickets, and uses the dashboard.

A ticket then follows four states: pending, in progress, resolved, and closed. Agents move forward only; only an administrator closes a ticket. Every transition writes a history entry, so the audit trail begins when the ticket is created.

The workflow is therefore not a free-text status field. It is a controlled state machine.

Once a ticket enters the queue, the next decision is who should handle it.

---

## 6. Assignment — 2:45–3:30

Assignment is a two-step decision: routing and selection.

Routing uses the ticket’s category to identify the responsible group.

Selection then uses the group’s assignment mode. In manual mode, the administrator chooses. In round-robin mode, the agent with the oldest last assignment is chosen. In load-based mode, the agent with the fewest open tickets is chosen.

All three modes apply the same capacity check: the selected agent must be a technician and below their open-ticket capacity. The automatic modes additionally require the agent to be active and skip overdue tickets. Manual assignment is still capacity-checked, but an administrator may assign an overdue ticket. For the automatic modes, if no candidate is available, the ticket remains unassigned.

The same capacity rule is enforced in the interface and in the API. The screenshot shows the live queue: T1 and T2 are at capacity and disabled, while T3 still has a free slot.

This is also where the live demonstration will begin later.

Once an agent is assigned, the SLA clock and escalation rules apply.

---

## 7. SLA and escalation — 3:30–4:15

Each ticket receives a deadline from its priority: eight hours for high priority, twenty-four hours for medium, and seventy-two hours for low.

A ticket is overdue when the deadline has passed while it is still pending or in progress. A scheduler runs every five minutes. It flags an overdue ticket once, writes a history entry, and notifies the assigned agent and all administrators.

Escalated tickets are pinned to the top of the queue and excluded from automatic assignment.

It is important to distinguish escalation from assignment. Escalation raises visibility and records responsibility; it does not change the status and does not assign anyone.

The screenshots show the escalate action and the three pinned tickets.

With ownership and deadlines in place, the next layer is the knowledge the agent can reuse.

---

## 8. Knowledge base — 4:15–4:40

Knowledge is stored as articles with a title, rich text, an owning group and category, and a published flag. The editor is Quill, and the HTML is sanitized with DOMPurify. Drafts are hidden from requesters, who can search published articles in the FAQ.

The same group and category structure as tickets is used here. That keeps knowledge aligned with routing and retrieval, rather than turning the knowledge base into a separate, disconnected wiki.

Knowledge is only useful if it can be found and applied. That is the role of the assistant.

---

## 9. HelpBot — 4:40–5:15

HelpBot builds on the knowledge base. It answers only from published articles and resolved tickets that an agent has approved. Personal data is redacted, internal notes are never used, and when no source is found the system returns a fixed fallback without calling the model.

HelpBot is an API-based assistant. In this deployment it calls the DeepSeek API, model deepseek-flash, over HTTPS; it does not run a language model locally. The provider, base URL, model and key are configurable, but the configuration shown here is DeepSeek. Without an API key, the assistant does not call the model.

This is not a general-purpose chatbot. It is a controlled assistant with a deterministic escape path.

The same principle applies at ticket creation: the category hint is grounded in the real catalog and must be explicitly accepted.

The screenshots show a knowledge-base answer, a resolved-ticket answer, and the fallback.

Knowledge and the assistant support the agent, while e-mail closes the operational loop.

---

## 10. E-mail — 5:15–5:50

Every in-app notification is also queued as an e-mail. A worker sends the queue every fifteen seconds and makes up to three attempts. The Reply-To address carries the ticket identifier. A second worker polls the mailbox every twenty seconds, checks the sender, removes quoted text, and adds the reply as a public comment.

Mailpit is the local test server. In production, only the SMTP configuration changes; the application does not.

E-mail closes the conversation; the dashboard provides the operational view.

---

## 11. Dashboard — 5:50–6:15

The dashboard shows backlog, SLA, workload, and customer satisfaction, filtered by seven, thirty, or ninety days. Every indicator is recalculated when the filter changes.

It is the screen a manager would use at the start of the day to see where the backlog is, who is overloaded, and what is about to breach.

Taken together, these two views cover communication and oversight. The remaining question is where the current deployment stops.

---

## 12. Limitations and next steps — 6:15–6:45

The limitations are practical: demonstration data rather than production data, an external language-model dependency, fixed-hour SLA, and e-mail polling.

Each limitation has a concrete next step: production data migration, a local or self-hosted model, business-hour-aware SLA, and IMAP or webhooks with SPF and DKIM.

This is a demo deployment, not an enterprise rollout.

These boundaries lead to the conclusion.

---

## 13. Conclusion — 6:45–7:10

To conclude, the system delivers a complete, role-based helpdesk with routing, lifecycle, SLA, and knowledge management.

Capacity-aware assignment removes the manual backlog and balances load, while the capacity guard prevents overload.

Grounding and a deterministic fallback make the assistant safe.

The central idea is transparent rules combined with source-grounded assistance.

The report is complete. I will now switch to the running system for the demonstration.

---

## 14. Live demo — handoff

That concludes the presentation. I will now switch to the running system for the demonstration.

The demonstration follows the separate demo script. After the demo, return to Slide 15 for the closing.

---

## 15. Thank you — after the demo

Thank you for your attention. I am ready to answer the committee’s questions.
