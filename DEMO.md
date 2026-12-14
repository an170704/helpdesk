# HurtDesk — Demo Script

Lời nói tiếng Anh nằm trong ngoặc kép. Dòng "Màn hình" là thao tác, không đọc.

IT chỉ là ví dụ. Hệ thống là helpdesk nội bộ, dùng được cho bộ phận khác.

---

## Trước khi demo

- Ba profile: Admin, Requester, Agent.
- PgAdmin mở sẵn ba view: `last_assignment`, `assignment_order`, `helpbot_sources`.
- Mở sẵn ảnh `assets/demo/group-category-agent.png`.
- Mở sẵn Mailpit.
- Tài khoản, mật khẩu `123456`: `admin@company.com`, `user@company.com`, `tech1@company.com`.

---

# PHẦN A — ADMIN

## A1. Routing model — 0:45

Màn hình: mở ảnh `group-category-agent.png`.

Nói:

> "This is the routing chain."

> "A ticket has a category. The category belongs to a group. The group has agents."

> "Example: Wi-Fi goes to Network. Keyboard goes to Hardware."

> "The group also has the assignment mode and business hours. The agent has capacity and last_assigned_at."

> "So the category decides the group, and the group decides who can take the ticket."

## A2. Dashboard — 0:40

Màn hình: mở Dashboard. Chỉ hàng tile, dải SLA, các card bên dưới. Bấm `7d`, `30d`, `90d`, `All time`.

Nói:

> "This is the admin dashboard."

> "The top row has six tiles: Unresolved, Due today, Overdue, Open (in progress), Unassigned, and Resolved."

> "The strip below shows average first response, resolution within SLA, and average resolution time."

> "The cards below show overdue tickets, tickets by group, status per month, workload by agent, top requesters, unresolved by category, and customer satisfaction."

> "Changing the time filter recalculates every tile and chart."

## A3. Groups — 0:45

Màn hình: Groups. Bấm `New group`, xem form, Cancel. Mở Test. Xem Agents → Categories → Business hours → Assignment. Chọn Round-robin, bấm `Save assignment mode`.

Nói:

> "The New group button is right here. An admin can create a group without touching the database. I will cancel this for now."

> "In the Test group, the Agents tab shows the group's agents and their capacity. T1 has a limit of 2, T3 has 3, the others have 3."

> "Categories shows which categories route to this group. Business hours feeds the SLA."

> "Assignment mode is per group. I set Test to Round-robin for the next part."

## A4. Demo data and manual assignment — 1:00

Màn hình:

1. Settings → Demo tools. Turn `Test data` OFF, then ON, để tạo lại 12 ticket Example.
2. Tickets → search `Example`.
3. Chọn 3 ticket, gán Agent T6, bấm `Apply changes (3)`.
4. Mở dropdown một ticket còn lại.

Nói:

> "I create twelve fresh Example tickets."

> "The agent timestamps are prepared for this run: T4 is the oldest, then T1, T2, T3, T5 and T6. T1 has capacity 2, T3 has 3, the others 3."

> "I assign three tickets to T6 manually."

> "T6 now shows 3/3. The dropdown disables T6, and the API rejects it too."


## A5. Round-robin and PgAdmin — 1:20

Màn hình:

1. PgAdmin: mở `last_assignment`.
2. Tickets: bấm `Auto-assign (9)`.
3. PgAdmin: mở `assignment_order`.

Nói:

> "This is the proof for round-robin."

> "In last_assignment, T4 has the oldest last_assigned_at. T6 is at 3/3."

> "Round-robin picks the oldest timestamp. T4 gets the first ticket. T6 is skipped because it is full."

> "I press Auto-assign. Nine tickets are assigned."

> "In assignment_order, the first three rows are my manual T6 assignments. The remaining nine are T4, T1, T2, T3, T5, T4, T1, T2, T3."

> "T1 reaches 2/2 at its second assignment, so it is skipped afterwards. T4 and T2 and T3 get two tickets, T5 gets one, and T6 stays at three."

> "After each assignment, the agent moves to the back. T6 never enters because it is full."

> "If no agent is available, the ticket stays unassigned."

## A6. Load-based — 1:00

Màn hình:

1. Settings → Demo tools. Turn `Test data` OFF, then ON, để tạo lại 12 ticket Example. Bấm `Reset agent times`.
2. Groups → Test → Assignment. Chọn Load-based, bấm `Save assignment mode`.
3. PgAdmin: mở `last_assignment`. Chỉ T1 có last_assigned_at cũ nhất, rồi T2, T3; tất cả open = 0.
4. Tickets → bấm `Auto-assign (12)`. Không gán tay.
5. PgAdmin: mở lại `last_assignment`. Chỉ T1 2/2 và T3 2/3.

Nói:

> "Now load-based. I do not assign anyone manually this time."

> "I reset the test data and the agent timestamps. T1 has capacity 2, T3 has 3."

> "At the start, T1 and T3 both have zero load. T1's last assignment is older, so T1 is chosen first; T3 comes later."

> "After one round, every agent has one open ticket. T1 and T3 are tied again at one. T1 is still older, so T1 gets the next ticket before T3."

> "T1 reaches 2/2; T3 ends at 2/3."

> "Load-based compares load first; when two agents are tied, it uses last_assigned_at. Round-robin compares last_assigned_at first."

## A7. Escalation and email — 1:30

Màn hình:

1. Settings → Demo tools → `Create overdue tickets`.
2. Tickets → bấm icon `Escalate` có badge 3.
3. Settings → Email notifications. Chỉ 3 email `Overdue demo` trong outbox.
4. Mailpit: chỉ 3 email có subject `Overdue demo 1`, `Overdue demo 2`, `Overdue demo 3`; mở một email, chỉ Reply-To.
5. Reply một email: `Confirmed, the issue is resolved.`
6. Settings → Email notifications → `Poll inbox now`. Mở ticket, chỉ comment mới.

Nói:

> "These are three overdue tickets."

> "When I press Escalate, three emails are queued, one per overdue ticket to the admin."

> "The outbox sends them immediately now, so they are already in Mailpit when I switch."

> "These are the three emails with subjects Overdue demo 1, 2 and 3. Each one has a Reply-To address with the ticket id."

> "The outbox still tracks attempts; the limit is three."

> "I reply to one email, then press Poll inbox now. The inbound worker checks the sender, removes quoted text, and adds a public comment."

> "Escalation, email and the ticket comment are one loop."

## A8. Chatbot settings — 0:20, optional

Màn hình: Chatbot. Chỉ provider, model, key, `Use the Knowledge Base`, `Chat transcripts`.

Nói:

> "HelpBot uses the DeepSeek API, model deepseek-flash. It does not run a model locally."

> "Provider, model and key are runtime settings."

---

# PHẦN B — REQUESTER

## B1. My Tickets — 0:20

Màn hình: đăng nhập `user@company.com` → My Tickets. Mở một ticket.

Nói:

> "This is My Tickets. It shows only this requester's tickets."

> "The list has status, priority, category and created date."

> "Opening a ticket shows the assigned agent, the public conversation and the history."

> "The requester cannot see other requesters' tickets or internal notes."

## B2. Create a ticket — 0:35

Màn hình: New Ticket.

1. Subject: `Wi-Fi keeps disconnecting in meeting room B2`.
2. Priority: High.
3. Group → Category: Network → WiFi.
4. Description: `The Wi-Fi drops every few minutes in meeting room B2. Other meeting rooms are fine.`
5. Bấm `Submit ticket`.

Nói:

> "The requester fills in subject, priority, group and category, description, and optional attachments."

> "The AI suggestion is optional. The requester applies it with the check mark, or chooses manually."

> "I choose Network and WiFi. The ticket goes to Network."

> "Network is a manual group, so the ticket waits for an admin. The requester still sees the status and history."

## B3. FAQ — 0:10

Màn hình: mở FAQ, search một bài published.

Nói:

> "The FAQ shows published knowledge-base articles and has a search box."

> "After a ticket is resolved, the requester can rate it Positive, Neutral or Negative. That feeds CSAT."

---

# PHẦN C — AGENT

## C1. Assigned Tickets — 0:20

Màn hình: đăng nhập `tech1@company.com` → Assigned Tickets. Mở ticket `Keyboard keys not working`.

Nói:

> "This is tech1's queue."

> "The tiles are Assigned, In progress, Resolved, Closed, and My satisfaction."

> "Ticket Keyboard keys not working is here because it is assigned to tech1."

## C2. Ticket detail — 0:25

Màn hình: chỉ status, priority, category, group, assignee, due date, attachments, History.

Nói:

> "The ticket detail has the full context on one page."

> "The status is In progress."

> "The workflow is forward-only: pending, in progress, resolved. Only an admin can close."

> "Every change is written to History."

## C3. Reply, resolve, HelpBot learning — 0:45

Màn hình:

1. Public reply: `Update the keyboard driver, test the keyboard on another USB port, and replace it if some keys still fail. Use the on-screen keyboard to confirm whether the problem is hardware or software.` Gửi.
2. Tick `Internal note (hidden from the requester)`, gửi: `Keyboard replaced; user confirmed all keys work.`
3. Quay lại Assigned Tickets. Bấm `Resolve` trên ticket `Keyboard keys not working`.
4. Mở lại ticket. HelpBot learning hiện ra. Tick `Allow HelpBot to use this conversation`, bấm `Save for HelpBot`.
5. Xem History.

Nói:

> "The agent can reply publicly, or write an internal note."

> "The internal note is hidden from the requester."

> "There is no published KB article for this issue, so I do not insert one."

> "Back in the queue, I press Resolve. Now the ticket is resolved, and HelpBot learning appears."

> "I allow HelpBot to use the conversation and save."

> "Only the public part of the ticket becomes a source: subject, description, public replies and resolution summary. The internal note does not."

---

# PHẦN D — HELPBOT SOURCES

## D1. Two sources — 0:30

Màn hình:

1. Admin → Knowledge Base, mở bài `How to fix a paper jam in the office printer`. Chỉ Published.
2. Chatbot, chỉ `Use the Knowledge Base` đang bật.
3. PgAdmin: mở `helpbot_sources`.

Nói:

> "HelpBot has exactly two sources: published KB articles, and resolved tickets that an agent allowed."

> "helpbot_sources lists both. The keyboard ticket is there now, after the agent ticked Allow HelpBot."

> "KB articles are published from the Knowledge Base screen. A ticket becomes a HelpBot source only when the agent allows it."

> "The model only gets the selected context. If nothing matches, it returns the fixed fallback."

## D2. KB question — 0:25

Màn hình: nếu có API key, mở chat HelpBot và hỏi `The printer says paper jam but I cannot see any paper. What should I do?` Nếu chưa có key, chỉ bài KB và `helpbot_sources`.

Nói:

> "This question matches the printer article."

> "The article is the only source, so the answer follows its steps."

> "With the Knowledge Base off, there is no source for this question."

## D3. Conversation question — 0:25

Màn hình: hỏi `Some keys on my keyboard are not working. What should I do?` Nếu chưa có key, mở ticket keyboard và `helpbot_sources`.

Nói:

> "This question has no published KB article."

> "Its only source is the conversation on the keyboard ticket."

> "HelpBot reads the public content: subject, description, public replies and resolution summary. It does not read the internal note."

## D4. No source — 0:10

Màn hình: hỏi `My desk phone shows no dial tone.`

Nói:

> "There is no article and no approved ticket for this."

> "The system does not call the model. It returns the fixed fallback and asks the user to open a ticket."

---

# PHẦN E — Q&A NGẮN

Hỏi: Round-robin chọn agent thế nào?

> "Active agents below capacity are sorted by last_assigned_at, oldest first. Ties go by user id. The first agent gets the ticket, then moves to the back. Overdue tickets are not auto-assigned."

Hỏi: Load-based khác gì?

> "Load-based sorts by open ticket count first, then by last_assigned_at. Round-robin sorts by last_assigned_at first. Both respect capacity."

Hỏi: Vì sao T6 không nhận ticket?

> "T6 was at 3/3 after the manual assignments, so it was removed from the candidates."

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

Hỏi: Hệ thống chỉ dùng cho IT à?

> "No. IT is the example. The same ticket, category, group and SLA workflow applies to other support domains."
