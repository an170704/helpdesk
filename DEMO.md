# HurtDesk — Demo Script

Lời nói tiếng Anh nằm trong ngoặc kép. Dòng thao tác không đọc.

IT chỉ là ví dụ. Hệ thống là helpdesk nội bộ, dùng được cho bộ phận khác.

---

## Trước khi demo

- Ba profile: Admin, Requester, Agent.
- Bật `Test data` ON nếu chưa có 12 ticket Example, rồi chạy `database/demo_defense_state.sql` một lần để tạo 3 view, assign ticket VPN `#42`, dọn ticket Test cũ và reset keyboard.
- Trước mỗi lượt auto-assign: Admin → Settings → Demo tools → Reset last assigned. Nút này set T4 oldest, rồi T1, T2, T3, T5, T6; T1 capacity 2, T3 capacity 3; Test group Round-robin.
- PgAdmin mở sẵn ba view sau khi chạy fixture.
- Nếu group `Facilities` còn từ lần chạy trước, xóa nó trong Groups trước khi demo.
- Mở sẵn Mailpit; phần email sẽ lọc theo `admin@company.com` cho escalation và `t1@company.com` cho assignment.
- Kiểm tra LLM API key trong Chatbot settings trước khi demo; D2/D3 cần key để chat trực tiếp.
- Mở terminal tại thư mục repo, chuẩn bị `node tools/create-overdue.js` cho phần escalation và `node tools/send-demo-reply.js <ticket-id> "I have started working on this ticket."` cho phần email.
- Tài khoản, mật khẩu `123456`: `admin@company.com`, `user@company.com`, `tech1@company.com`.

---

# PHẦN A — ADMIN

## A1. Dashboard — 0:40

Mở Dashboard.

> "The presentation covered the routing model. I'll start with the admin dashboard."

Chỉ hàng tile.

> "The top row has six tiles: Unresolved, Due today, Overdue, Open (in progress), Unassigned, and Resolved."

Chỉ dải SLA.

> "The strip below shows average first response, resolution within SLA, and average resolution time."

Chỉ các card bên dưới.

> "The cards below show overdue tickets, tickets by group, status per month, workload by agent, top requesters, unresolved by category, and customer satisfaction."

Bấm `7d`, `30d`, `90d`, `All time`.

> "Changing the time filter recalculates every tile and chart."

## A2. Groups, categories and routing — 1:20

Groups → `New group`. Name `Facilities`; Description `Workplace and facility requests`; bấm `Create`.

> "An admin can create a group without touching the database. Facilities is created here for workplace requests."

Mở `Facilities` → tab `Categories`. Nhập `Meeting room`, bấm `Add`.

> "A category belongs to exactly one group. Meeting room is added here, so it is owned by Facilities."

Xem nhanh tab `Agents`, rồi tab `Assignment`.

> "Agents can be added in the Agents tab, and the assignment mode is configured per group."

Tickets → `New ticket`. Mở dropdown `Group`, chỉ group `Facilities` và dòng `» Facilities > Meeting room`.

> "On the ticket form, the requester can choose either the group or the category. Both appear here: Facilities, and Facilities > Meeting room. Picking the category routes the ticket to its owning group; picking only the group leaves the category empty."

Bấm `Cancel`. Quay lại Groups → `Test`. Xem `Agents` (T1 capacity 2, T3 capacity 3) và `Assignment` (Round-robin).

> "This form is cancelled. For the auto-assignment demo, the Test group is used: T1 capacity 2, T3 capacity 3, the others 3, mode Round-robin."

## A3. Demo data and manual assignment — 1:00

Settings → Demo tools → bấm `Reset last assigned`.

> "I press Reset last assigned. This resets the demo timestamps and capacity for the Test group."

Tickets → search `Example`. Fixture đã có sẵn 12 ticket unassigned.

> "Twelve Example tickets are ready."

Đổi dropdown agent của 3 ticket đầu sang Agent T6, bấm `Apply changes (3)`.

> "Three tickets go to T6 manually."

Mở dropdown agent của một ticket còn lại.

> "T6 now shows 3/3. The dropdown disables T6, and the API rejects it too."

> "Manual assignment respects capacity: the admin chooses the agent, but a full agent cannot be selected."

## A4. Round-robin and PgAdmin — 1:20

PgAdmin: mở `last_assignment`.

> "Round-robin works like a rotation: the agent who has waited the longest takes the next ticket."

> "T4 has the oldest timestamp, so T4 starts. T6 already has three open tickets, so it sits out."

Tickets: bấm `Auto-assign (9)`.

> "I press Auto-assign, and the nine tickets go around the group."

PgAdmin: mở `assignment_order`.

> "The first three rows are the manual T6 assignments; the rest show the rotation."

> "The rotation stops at capacity: T1 reaches 2/2 and drops out; T4, T2 and T3 finish at 2/3; T5 at 1/3; T6 stays at 3/3."

> "If every agent is full, the ticket stays unassigned."

## A5. Load-based — 1:00

Settings → Demo tools: tắt `Test data` rồi bật lại để tạo 12 Example mới; bấm `Reset last assigned`.

> "Now load-based. No manual assignment this time."

> "The test data and timestamps are reset first."

Groups → Test → Assignment. Chọn Load-based, bấm `Save assignment mode`.

> "Load-based asks a different question: who is least busy right now? It picks the agent with the fewest open tickets; if several are tied, the oldest last assignment breaks the tie."

PgAdmin: mở `last_assignment`. T4 có last_assigned_at cũ nhất, rồi T1, T2, T3, T5, T6; tất cả open = 0.

> "Everyone starts at zero, so T4 is still first because its timestamp is oldest. After one round, all six have one ticket."

Tickets → search `Example` → bấm `Auto-assign (12)`. Không gán tay.

> "T4 takes the next because it is oldest among the tied agents. T1 takes the following one, reaches 2/2, and drops out; T2, T3, T5 and T6 finish at 2/3."

PgAdmin: mở lại `last_assignment` và `assignment_order`.

> "Round-robin rotates by time; load-based balances workload first, then uses time as the tie-breaker."

## A6. Escalation and email — 2:30

> "Now the email part. The system sends email through SMTP, so for the demo we use Mailpit, a local mail server that plays the role of Gmail and needs no real account or internet."

> "In production, only the SMTP settings change."

Terminal → chạy `node tools/create-overdue.js`.

> "For the demo, three overdue tickets are created with a helper, so we do not wait for the scheduler."

> "This is the small difference from the real product. Normally the scheduler checks every five minutes and escalates overdue tickets automatically; here the timing is triggered manually so the demo stays short."

Mở Mailpit → search `to:admin@company.com subject:"Overdue demo"` → mở một email.

> "The first part is the overdue notification. When a ticket is overdue, the system emails the admin, so the admin does not have to watch the queue."

Tickets → bấm `Escalate` (badge 3).

> "The admin opens Tickets and presses Escalate to pin the overdue tickets at the top."

> "They remain unassigned. The admin decides who handles them; an overdue ticket is not assigned automatically."

Chỉ các ticket vừa được pin; cột assignee để trống.

> "That is the escalation flow: notify the admin, pin the ticket, and keep it unassigned for a human decision."

Mở Mailpit → search `to:t1@company.com` → mở một email assignment.

> "The second flow is assignment. When a normal ticket is assigned, the agent gets an email. This one is for T1."

Terminal → chạy `node tools/send-demo-reply.js <ticket-id> "I have started working on this ticket."`

> "T1 replies to the assignment email. The reply goes back to the system."

Mở ticket → chỉ comment mới.

> "The system checks that T1 is the assignee, removes the quoted text, and adds the reply as a public comment."

> "To summarize: an overdue ticket notifies the admin and waits for a decision; an assigned ticket notifies the agent; and an email reply lands back on the same ticket. The demo runs on Mailpit; production uses a real SMTP provider."

## A7. Chatbot settings — 0:20, optional

Chatbot. Chỉ provider, model, key, `Use the Knowledge Base`, `Chat transcripts`.

> "HelpBot uses the DeepSeek API, model deepseek-flash. It does not run a model locally."

> "It is an external OpenAI-compatible API, so a local model can replace it later without changing retrieval."

> "Provider, model and key are runtime settings."

---

# PHẦN B — REQUESTER

## B1. My Tickets — 0:20

Đăng nhập `user@company.com` → My Tickets.

> "This is My Tickets. It shows only this requester's tickets."

> "The list has status, priority, category and created date."

Mở một ticket.

> "Opening a ticket shows its status, the assigned agent when there is one, the public conversation and the history."

> "The requester cannot see other requesters' tickets or internal notes."

## B2. Create a ticket — 0:35

New Ticket. Subject: `Wi-Fi keeps disconnecting in meeting room B2`.

> "The requester fills in subject, priority, group and category, description, and optional attachments."

Priority: High. Group → Category: Network → WiFi.

Description: `The Wi-Fi drops every few minutes in meeting room B2. Other meeting rooms are fine.`

> "The AI suggestion is optional. The requester applies it with the check mark, or chooses manually."

Bấm `Submit ticket`.

> "Network and WiFi are chosen. The ticket goes to Network."

> "Network is a manual group, so the ticket waits for an admin. The requester still sees the status and history."

## B3. FAQ — 0:10

Mở FAQ, search một bài published.

> "The FAQ shows published knowledge-base articles and has a search box."

> "After a ticket is resolved, the requester can rate it Positive, Neutral or Negative. That feeds CSAT."

---

# PHẦN C — AGENT

## C1. Assigned Tickets — 0:20

Đăng nhập `tech1@company.com` → Assigned Tickets.

> "This is tech1's queue."

Chỉ các tile.

> "The tiles are Assigned, In progress, Resolved, Closed, and My satisfaction."

Mở ticket `Keyboard keys not working`.

> "Ticket Keyboard keys not working is here because it is assigned to tech1."

## C2. Ticket detail — 0:25

Chỉ status, priority, category, group, assignee, due date, attachments, History.

> "The ticket detail has the full context on one page."

> "The status is In progress."

> "The workflow is forward-only: pending, in progress, resolved. Only an admin can close."

> "Every change is written to History."

## C3. Reply, resolve, HelpBot learning — 0:45

Public reply: `Update the keyboard driver, test the keyboard on another USB port, and replace it if some keys still fail. Use the on-screen keyboard to confirm whether the problem is hardware or software.` Gửi.

> "The agent can reply publicly, or write an internal note."

Tick `Internal note (hidden from the requester)`, gửi: `Keyboard replaced; user confirmed all keys work.`

> "The internal note is hidden from the requester."

Quay lại Assigned Tickets. Bấm `Resolve` trên ticket `Keyboard keys not working`.

> "There is no published KB article for this issue, so no article is inserted."

> "Back in the queue, I press Resolve. Now the ticket is resolved, and HelpBot learning appears."

Mở lại ticket. Tick `Allow HelpBot to use this conversation`, bấm `Save for HelpBot`.

> "The conversation is allowed for HelpBot and saved."

Xem History.

> "Only the public part of the ticket becomes a source: subject, description, public replies and resolution summary. The internal note does not."

---

# PHẦN D — HELPBOT SOURCES

## D1. Two sources — 0:30

Đăng nhập lại `admin@company.com`. Mở Knowledge Base, mở bài `How to fix a paper jam in the office printer`. Chỉ Published.

> "HelpBot has exactly two sources: published KB articles, and resolved tickets that an agent allowed."

Chatbot, chỉ `Use the Knowledge Base` đang bật.

> "KB articles are published from the Knowledge Base screen. A ticket becomes a HelpBot source only when the agent allows it."

PgAdmin: mở `helpbot_sources`.

> "helpbot_sources lists both. The keyboard ticket is there now, after the agent ticked Allow HelpBot."

> "The model only gets the selected context. If nothing matches, it returns the fixed fallback."

## D2. KB question — 0:25

Mở chat HelpBot và hỏi `The printer says paper jam but I cannot see any paper. What should I do?`

> "This question matches the printer article."

> "The article is the only source, so the answer follows its steps."

## D3. Conversation question — 0:25

Hỏi `Some keys on my keyboard are not working. What should I do?`

> "This question has no published KB article."

> "Its only source is the conversation on the keyboard ticket."

> "HelpBot reads the public content: subject, description, public replies and resolution summary. It does not read the internal note."

## D4. No source — 0:10

Hỏi `My desk phone shows no dial tone.`

> "There is no article and no approved ticket for this."

> "The system does not call the model. It returns the fixed fallback and asks the user to open a ticket."

---

# PHẦN E — Q&A NGẮN

Hỏi: Round-robin chọn agent thế nào?

> "Active agents below capacity are sorted by last_assigned_at, oldest first. Ties go by user id. The first agent gets the ticket, then moves to the back. Overdue tickets are not auto-assigned. In the demo, T4 is oldest, so T4 gets the first ticket."

Hỏi: Load-based khác gì?

> "Load-based sorts by open ticket count first, then by last_assigned_at. Round-robin sorts by last_assigned_at first. Both respect capacity. In the demo, after the first round all agents have one open; T1 has the oldest last_assigned_at, so T1 gets the next ticket, fills 2/2, and T3 later reaches 2/3."

Hỏi: Vì sao T6 không nhận ticket trong round-robin?

> "T6 was at 3/3 after the manual assignments, so it was removed from the candidates. In load-based there is no manual T6 assignment, so T6 receives two tickets."

Hỏi: Manual assignment có kiểm tra capacity không?

> "Yes. The dropdown disables a full agent, and the API rejects it too."

Hỏi: Quan hệ category, group, agent?

> "A category belongs to one group. A group contains many agents. A ticket stores category_id, group_id and assigned_to."

Hỏi: Escalation có gán agent không?

> "No. It marks the ticket, writes history, and notifies the agent and admins. It does not change status or assignee."

Hỏi: Vì sao dùng outbox?

> "So a slow SMTP server never blocks the ticket action. The queue retries up to three attempts."

Hỏi: HelpBot lấy nguồn từ đâu?

> "Only published KB articles and resolved tickets that an agent allowed. No source means the fixed fallback."

Hỏi: KB và HelpBot liên hệ thế nào?

> "The KB is the curated corpus. HelpBot retrieves only published articles, plus resolved tickets the agent approved. The taxonomy is the same, so knowledge and routing stay aligned."

Hỏi: Vì sao Chatbot dùng API thay vì model local?

> "The thesis focuses on retrieval and grounding, not on training or serving a model. The API avoids GPU infrastructure and keeps provider, model and key configurable; the endpoint is OpenAI-compatible, so a local model can replace it later."

Hỏi: Email production khác gì demo?

> "The demo uses Mailpit on localhost. Production needs a real SMTP provider with SPF/DKIM, a real reply domain, and IMAP idle or webhooks instead of polling, plus bounce handling. That is the Future Work section."

Hỏi: Hệ thống chỉ dùng cho IT à?

> "No. IT is the example. The same ticket, category, group and SLA workflow applies to other support domains."
