# HurtDesk — Thesis Defense Report

**Title:** Building an Internal Enterprise Helpdesk System
**Student:** Lam Thanh An — B2205970 — Class K48 (DI22V7F1)
**Advisor:** Dr. Bui Vo Quoc Bao
**College:** College of Information and Communication Technology, Can Tho University

> How to use this document: it is a ready-to-deliver defense report in English. Text in quotation marks is what you say to the committee. Blocks marked **Demo cue** tell you what to open or click while you are speaking. Keep the demo moving at roughly 10–12 minutes and leave time for the conclusion.

---

## PART 1 — INTRODUCTION (opening, about 2–3 minutes)

"Good morning, respected members of the committee. My name is Lam Thanh An, student ID B2205970, class DI22V7F1 of the High-Quality Program, under the supervision of Dr. Bui Vo Quoc Bao. Today I am presenting my graduation thesis: **Building an Internal Enterprise Helpdesk System**."

"In many organizations, internal support requests still arrive through scattered channels — email, chat, spreadsheets, or informal conversations. This makes ownership unclear, slows down assignment, and causes the same questions to be answered again and again. Managers cannot easily see status, response time, or SLA compliance, and some agents become overloaded while others stay idle."

"The goal of this thesis is to design, implement, and evaluate a centralized web-based helpdesk for internal enterprise support. The system provides role-based access for requesters, technicians, and administrators; group- and category-based routing; a controlled ticket lifecycle; SLA tracking with escalation; dashboards; an internal mail workspace; a knowledge base; and two intelligent components: a **capacity-aware automatic assignment** mechanism and a **source-grounded LLM assistant** called HelpBot that answers only from the knowledge base and approved resolved tickets."

"The thesis is guided by one main question: *How can an internal helpdesk combine capacity-aware ticket assignment with source-grounded conversational support for consistent and transparent request handling?* This is broken into three research questions: how to design the role-based workflow, routing, SLA, and knowledge management (RQ1); how manual, round-robin, and load-based assignment compare in workload distribution (RQ2); and to what extent a retrieval-augmented chatbot can answer without producing unsupported responses (RQ3)."

"The main contributions are: a complete self-hosted helpdesk; capacity-aware assignment with manual, round-robin, and load-based modes; a grounding-first assistant with an explicit fallback; and a reproducible evaluation covering 100 automated cases."

**Demo cue.** Before moving on, open the login page on the web application at `localhost:5173` and leave it visible. While it loads, say: "In the second part I will demonstrate the running system role by role — requester, technician, and administrator — and then report the evaluation results."

---

## PART 2 — BODY (system demonstration, about 10–12 minutes)

### 2.1 System architecture (brief, no clicking)

"The system follows a three-tier architecture. The presentation tier is a single-page application built with **Vue 3 and Vite**, using Pinia for state, vue-router for navigation, and axios for HTTP. The application tier is a **REST API on Node.js and Express**, organized into modules such as tickets, groups, users, comments, notifications, mail, knowledge base, chat, settings, and email. The data tier is a **PostgreSQL** database. Security uses **JWT and bcrypt**, role-based access is enforced at both the API and the interface, and rich-text content is edited with **Quill** and sanitized with **DOMPurify**. Two external services are integrated: an OpenAI-compatible LLM endpoint for HelpBot, and an SMTP server for email, with **Mailpit** used as the local test target."

### 2.2 Requester (end-user) experience

**Demo cue.** Log in as `user@company.com` (password `123456`). On the home page, point to the personal statistics and recent tickets, and say: "This is the requester's home page. It summarizes their own requests and shows the latest public reply, so the user can see at a glance whether an agent has responded."

**Demo cue.** Open **New Ticket**, type a subject and description (for example a Wi-Fi problem), and pause. When the category suggestion appears as a faded hint, say: "When the requester types, the system suggests a category grounded in the knowledge base. It is only a hint — the requester must explicitly accept it — and if no reliable source exists the system says so instead of guessing." Accept the suggestion, attach a file, and submit.

**Demo cue.** Open **My Tickets** and then a ticket detail. Say: "The requester sees the lifecycle status, the public conversation, attachments, and the history. After the ticket is resolved, they can rate the support with positive, neutral, or negative feedback, which feeds the CSAT metric." If a resolved ticket is available, submit a rating to show the flow.

**Demo cue.** Open **FAQ** and browse a published article. Say: "Published knowledge-base articles are available for self-service, so users can solve common problems before opening a ticket."

### 2.3 Technician (agent) experience

**Demo cue.** Log out and log in as `tech1@company.com`. On **Assigned Tickets**, point to the summary tiles (Assigned, In progress, Resolved, Closed, My satisfaction). Say: "The technician only sees tickets assigned to them, with workload and satisfaction indicators."

**Demo cue.** Open any pending or in-progress ticket. Point to the header (status, priority, category, group) and the description with attachments. Say: "All context is on one page. The workflow is forward-only: pending to in progress to resolved, while closing is reserved for administrators."

**Demo cue.** Write a reply, tick **Internal note**, and send it. Say: "Agents can add an internal note that is hidden from the requester — useful for coordination between staff." Then use **Insert KB article** and attach an image, saying: "Agents can insert knowledge-base guidance and attachments directly into the reply."

**Demo cue.** Scroll to **HelpBot learning**, enable **Allow HelpBot to use this conversation**, and save. Say: "When the ticket is resolved, the agent can approve the public conversation for the assistant, so future similar questions can be answered from this real case." Point to the **History** timeline and say: "Every action is recorded for audit."

### 2.4 Administrator — queue, assignment, and escalation

**Demo cue.** Log out and log in as `admin@company.com`. Open **Dashboard**. Point to the KPI tiles (Unresolved, Due today, Overdue, In progress, Unassigned, Resolved), the SLA and response-time indicators, and the charts. Say: "The dashboard is the operations overview: workload per group and per technician, overdue tickets, top requesters, and customer satisfaction. The time filter — seven, thirty, ninety days, or all time — recomputes every indicator."

"This is also where the relationship between groups, agents, and tickets becomes visible. A ticket belongs to a category, a category belongs to a group, a group has technicians, and each technician has an open-ticket capacity. Automatic assignment uses exactly this chain: ticket → group → eligible agents → the one selected by the group's routing mode."

**Demo cue.** Open **Groups → Test → Assignment**, choose **Round-robin**, and save. Then open **Settings → Demo tools**, switch **Test data ON** to create twelve example tickets, and say: "This demo helper creates twelve example tickets in the Test group without touching the real data." Open **Tickets**, search for `Example`, and click **Auto-assign**. While the list updates, say: "Round-robin rotates through the eligible agents by their oldest last assignment, skipping anyone at capacity, so the work is distributed evenly."

**Demo cue.** Return to **Groups → Test → Assignment**, switch to **Load-based**, and save. Assign three example tickets to agent T1 manually, then click **Auto-assign** again. Say: "Load-based assignment chooses the agent with the fewest open tickets. Because T1 is now the most loaded, the system avoids T1 — and if an agent reaches capacity, they are excluded. Manual assignment is still possible, but the system rejects assigning beyond capacity."

**Demo cue.** Open **Settings → Demo tools** and click **Create overdue tickets**. Then go to **Tickets** and point to the enabled **Escalate overdue** icon with its count. Say: "These are overdue tickets that have not been escalated yet." Click the icon, and while it processes, say: "Escalation flags each overdue ticket, writes a history entry, and notifies the assigned agent and the administrators. It does not change the workflow status and it does not assign anyone." Show that the escalated tickets move to the top with an **Escalated** badge, then open **Inbox** in the sidebar and say: "The administrator receives an in-app notification here." Add: "A background scheduler also escalates overdue tickets automatically every five minutes, so nothing is missed."

### 2.5 Email integration and Mailpit (brief)

**Demo cue.** Open **Settings → Email notifications**. Say: "Every in-app notification is also queued as an email with the recipient, subject, HTML body, and a reply-to address that encodes the ticket identifier. A background worker sends the queue with retries, so a temporary mail failure never blocks ticket actions." Click **Send test email**, then open **Mailpit** at `http://127.0.0.1:8025` and show the delivered message. Say: "Mailpit is our local SMTP test server: it receives the mail so we can inspect it without sending to a real provider. In production, only the SMTP configuration changes — for example to the company mail server or a provider such as Gmail or SendGrid."

"Reply-by-email closes the loop. The inbound worker polls the mailbox and matches a reply to its ticket through the reply-to token, the In-Reply-To header, or the subject, then checks that the sender is a participant. The reply is stored as a public comment, quoted text is stripped, and the conversation continues on the ticket."

### 2.6 HelpBot and category suggestion (brief)

**Demo cue.** Open **Chatbot** settings. Point to the provider, model, API key, the enable toggle, and the knowledge-base option. Say: "The assistant is configurable at runtime. It is grounded: it retrieves published knowledge-base articles and approved resolved-ticket conversations, redacts personal information, and never uses internal notes."

**Demo cue.** If a key is configured, open the chat widget and ask a knowledge-base question, then an off-topic question. Say: "A supported question is answered from the retrieved source; an unsupported one is refused with a fallback that directs the user to create a ticket. The no-source guard prevents invented answers." Finally open **Chat transcripts** and say: "Administrators can review every HelpBot session."

---

## PART 3 — CONCLUSION (about 2–3 minutes)

"The system was evaluated with a rigorous process. The final run covers **100 automated cases across 13 suites: 99 passed and one failed** — the failure is a deliberate stress case at 100 concurrent users where the 95th-percentile latency reached 243 milliseconds against a 200-millisecond target. The availability target was met at every level with a zero error rate."

"For assignment (RQ2), under an identical load of twelve tickets and three agents, **round-robin and load-based both produced a perfectly even split of four tickets per agent**, with a workload standard deviation of zero. For the assistant (RQ3), the probes showed that HelpBot answers from the knowledge base and from approved resolved tickets, and correctly falls back to ticket creation when no reliable source exists. Category suggestion classified all six labeled descriptions correctly with a median latency of about 559 milliseconds."

"The main limitations are that the dataset is synthetic and small, the deployment is a single instance, the assistant depends on an external language-model provider, and SLA deadlines currently use fixed hours rather than business hours. Future work includes production email integration with IMAP or provider webhooks and SPF/DKIM, business-hour-aware SLA calculation, chat-transcript analytics, learning-based assignment, a larger and stratified evaluation, and multilingual and single-sign-on support."

"In summary, HurtDesk shows that a complete internal helpdesk — workflow, routing, SLA, knowledge management, retrieval-grounded assistance, and mail integration — can be built on a conventional open-source stack and verified with reproducible, automated evidence. Thank you for your attention. I am happy to answer your questions."

---

## APPENDIX A — Demo checklist (run this 5 minutes before the session)

1. Start PostgreSQL 16 (port **5433**), Mailpit (`tools/mailpit/mailpit.exe`), the API (`apps/api`, port 3000), and the web app (`apps/web`, port 5173).
2. Open tabs: the web app (`localhost:5173`) and Mailpit (`localhost:8025`).
3. Demo accounts (password `123456`): admin `admin@company.com`, agent `tech1@company.com`, requester `user@company.com`.
4. Prepare the auto-assignment demo with **Settings → Demo tools → Test data ON**.
5. Keep the overdue escalation demo ready with **Settings → Demo tools → Create overdue tickets**.
6. If no LLM key is configured, skip the live chatbot answer and only present the configuration screen.

## APPENDIX B — Likely committee questions and short answers

- **Why a queue instead of sending email immediately?** So the user's action is not blocked by SMTP latency or failure; failed mail is retried and logged, and the ticket is saved regardless.
- **What does Mailpit do?** It is a local SMTP test server and inbox; it receives mail so we can inspect it, and is replaced by the real mail server in production with no code change.
- **Does escalation assign an agent?** No. Escalation only flags the ticket, writes history, and notifies participants; assignment is a separate mechanism.
- **How does auto-assignment choose an agent?** Ticket → category → group → eligible active technicians under capacity; round-robin picks the oldest last assignment, load-based picks the fewest open tickets.
- **What enforces permissions?** JWT authentication plus role middleware at the API, ownership and group checks in the services, and route guards in the interface.
- **Why is the assistant safe?** It answers only from retrieved sources, redacts personal data, excludes internal notes, and uses a deterministic fallback when no source exists.
- **Why is one test reported as failed?** It is an intentional stress case at 100 concurrent users that crossed the p95 latency target; it is documented as an open performance incident rather than hidden.
