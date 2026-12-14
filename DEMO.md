# HurtDesk — Demo Script

Lời nói của bạn là tiếng Anh, đặt trong ngoặc kép. Các dòng "Màn hình" là thao tác, không đọc.

IT chỉ là ví dụ trong demo này. Hệ thống là helpdesk nội bộ, cùng workflow có thể dùng cho bộ phận khác.

Thời lượng: khoảng 9:00.

---

## Trước khi demo

- Mở sẵn ba profile: Admin, Requester, Agent.
- Mở sẵn PgAdmin với ba view đã chuẩn bị: last_assignment, assignment_order, helpbot_sources.
- Mở sẵn ảnh `assets/demo/group-category-agent.png`.
- Mở sẵn Mailpit.
- Tài khoản, mật khẩu `123456`: `admin@company.com`, `user@company.com`, `tech1@company.com`.

---

# PHẦN A — ADMIN

## A1. Routing model — 0:45

Màn hình: mở ảnh `group-category-agent.png`. Chỉ lần lượt Ticket → Category → Group → Agent.

Nói:

> "I will start with the routing model, because this is the chain every ticket follows."

> "As you can see in this figure, a ticket stores its category, its group and the assigned agent. The category belongs to exactly one group, and the group contains many agents. This is the chain used by every assignment mode."

> "For example, a Wi-Fi ticket goes to Network, because the category decides the group. A keyboard ticket goes to Hardware. The group then contains the agents who can receive it."

> "The group also holds the assignment mode and business hours. The agent holds capacity and last_assigned_at."

## A2. Dashboard — 0:30

Màn hình: mở Dashboard. Chỉ các ô unresolved, overdue, unassigned, SLA; biểu đồ workload; CSAT. Bấm filter 7 / 30 / 90 / all.

Nói:

> "Now, on the dashboard, the administrator gets the operational picture in one screen."

> "The four cards answer four questions. How much work is open? What is overdue? Who is overloaded? And how satisfied are the requesters?"

> "When I change the filter, every card and chart is recalculated from the same ticket data. This is the screen an administrator opens at the start of the day."

## A3. Groups and agents — 0:40

Màn hình: Groups. Chỉ nút `New group`, bấm thử, xem form name/description, rồi Cancel. Mở Test → Assignment → chọn Round-robin → Save. Sau đó xem Agents, Categories, Business hours.

Nói:

> "This is the configuration behind that chain."

> "There is a New group button right here. An administrator can create a new team without touching the database. I will cancel this for now."

> "On the Test group, the Agents tab shows who belongs to the team and how many open tickets each agent has. The Categories tab shows which categories route to this group. The Assignment tab sets the mode for this group. The Business hours tab feeds the SLA."

> "I set Test back to Round-robin for the next part. The capacity column shows each agent's personal limit, and only active agents are candidates."

## A4. Create example data and manual assignment — 1:00

Màn hình:

1. Settings → Demo tools. Turn Test data OFF, then ON. Bấm Reset agent times.
2. Tickets → search `Example`.
3. Chọn 3 ticket, gán cho Agent T6, bấm Apply changes (3).
4. Mở dropdown của một ticket còn lại; T6 hiện 3/3 và bị disable.

Nói:

> "Before I assign anything, I create a clean set of example tickets."

> "In Settings, the Demo tools section creates twelve Example tickets in the Test group. I turn Test data off and on so we start from a clean set, then reset the agent timestamps. T1 becomes the oldest, T6 the newest."

> "Now I go to Tickets and search for Example. Twelve tickets are unassigned. I assign three of them to T6. T6 now shows 3/3, and the interface disables T6 for the next ticket. The API would reject the same request if it were sent directly."

> "So manual assignment still respects capacity. The administrator chooses the agent, but cannot exceed that agent's limit."

## A5. Auto-assign and round-robin — 1:20

Màn hình:

1. PgAdmin: mở view last_assignment. Chỉ T1 có last_assigned_at cũ nhất; T6 mới nhất và đang 3/3.
2. Quay lại Tickets. Bấm Auto-assign (9).
3. PgAdmin: mở view assignment_order. Ba dòng đầu là 3 ticket gán tay cho T6; phần còn lại là T1, T2, T3, T4, T5, T1, T2, T3, T4.
4. Chỉ T6 không có trong phần auto.

Nói:

> "I will switch to PgAdmin for a moment. As you can see in this table, T1 has the oldest last assignment, and T6 has the newest. T6 is also at 3/3."

> "Round-robin does not use a rotating counter. It uses last_assigned_at. The agent who has waited longest is next. T1 is the oldest, so T1 must receive the first ticket. T6 is full, so it must be skipped."

> "Now I go back and press Auto-assign."

> "Nine tickets were assigned. Here is the result in PgAdmin."

> "The first three rows are the manual assignments to T6. The remaining nine rows are the automatic sequence: T1, T2, T3, T4, T5, then T1, T2, T3, T4. T6 is absent from the automatic part."

> "After T1 receives a ticket, T1 moves to the back of the queue. T2 becomes the oldest, then T3, T4 and T5. When the rotation reaches T6, T6 is full, so the algorithm continues with T1. That is why the sequence repeats, and why T5 receives one new ticket."

## A6. Load-based — 0:40

Màn hình:

1. Groups → Test → Assignment. Chọn Load-based, bấm Save.
2. Tickets → New ticket. Contact: `user@company.com`; Subject: `Load-based test`; Group: Test → General IT; Priority: Medium; Description: `Test ticket for load-based assignment.` Create.
3. Tickets → search `Load-based test`. Bấm Auto-assign (1). Mở ticket, chỉ agent được gán.

Nói:

> "The second automatic mode is load-based."

> "Load-based does not look at time first. It looks at the number of open tickets and chooses the agent with the fewest. If two agents have the same load, it falls back to last_assigned_at. Capacity and overdue rules still apply."

> "At this moment, T1 to T4 have two open tickets, T5 has one, and T6 has three. So the next ticket should go to T5."

> "I create one new ticket in the Test group, then run Auto-assign. The ticket goes to T5, because T5 has the lowest load. That is the difference from round-robin."

## A7. Escalation and email — 1:30

Màn hình:

1. Settings → Demo tools → Create overdue tickets.
2. Tickets → bấm Escalate (3). Chỉ ba ticket nhảy lên đầu, badge Escalated.
3. Settings → Email notifications. Chỉ 3 email escalation mới nhất trong outbox; nếu còn pending, bấm Process pending now.
4. Mở Mailpit; chỉ 3 email mới nhất gửi cho admin và header Reply-To.
5. Reply một email: "Confirmed, the issue is resolved." Gửi.
6. Quay lại Email settings, bấm Poll inbox now. Mở ticket; chỉ comment mới.

Nói:

> "The next feature is escalation."

> "These are overdue tickets that have not been escalated. I press Escalate, and the tickets move to the top with an Escalated badge."

> "As you can see, when I press Escalate, three emails are queued, one for each ticket to the administrator. I process the queue now, and then they are sent."

> "Every notification is written to the outbox first. The worker picks it up within a couple of seconds, but for the demo I press Process pending now, so we do not wait. The outbox tracks status and attempts; the limit is three."

> "In Mailpit, each email has a Reply-To address with the ticket id. When the recipient replies, the inbound worker normally polls every few seconds; I press Poll inbox now. It verifies the sender, removes quoted text, and adds the reply as a public comment."

> "So escalation, notification, email and the ticket comment are one loop. That is why I show them together. Escalation itself does not change the status, the priority or the assignee. It raises visibility; it does not make the decision for the administrator."

## A8. Chatbot configuration — 0:20, optional

Màn hình: mở Chatbot. Chỉ provider, model, key, enable toggle, knowledge-base option, Chat transcripts.

Nói:

> "Finally, the chatbot configuration."

> "HelpBot is an API-based assistant. The current configuration uses the DeepSeek API, model deepseek-flash. It does not run a model locally. The provider, model and key are runtime settings."

---

# PHẦN B — REQUESTER

## B1. My Tickets — 0:20

Màn hình: đăng nhập `user@company.com` → My Tickets. Mở một ticket bất kỳ của requester.

Nói:

> "Now, the requester's view."

> "This is the requester's own list. They see the status, the assigned agent, the category and their own history. They cannot see other requesters' tickets or internal notes."

## B2. Create a ticket — 0:35

Màn hình: New Ticket.

1. Subject: `Wi-Fi keeps disconnecting in meeting room B2`.
2. Description: `The Wi-Fi drops every few minutes in meeting room B2. Other meeting rooms are fine.`
3. Priority: High.
4. Dừng ở category suggestion; nếu có key, chỉ gợi ý. Nếu không, chọn Network → WiFi.
5. Gửi; mở ticket vừa tạo.

Nói:

> "I will create a new ticket, so you can see the requester side of the workflow."

> "The requester supplies the subject, description, priority and attachments. The category suggestion can propose a category, but the requester must accept it."

> "The category routes the ticket to Network. Because Network is a manual group, the ticket waits for an administrator; the requester still sees the status and history."

## B3. FAQ — 0:10

Màn hình: mở FAQ, tìm một bài published.

Nói:

> "Before we leave the requester view, here is the FAQ. Published knowledge-base articles are available for self-service."

> "After a ticket is resolved, the requester can also submit feedback, which feeds the CSAT metric."

---

# PHẦN C — AGENT

## C1. Assigned queue — 0:20

Màn hình: đăng nhập `tech1@company.com` → Assigned Tickets → mở ticket `Keyboard keys not working`.

Nói:

> "Now, the agent's side."

> "Ticket Keyboard keys not working is in tech1's queue because it was assigned to tech1 in Hardware. The agent sees only tickets assigned to them, with a workload summary and their customer-satisfaction score."

## C2. Ticket detail — 0:25

Màn hình: chỉ status, priority, category, group, assignee, due date, attachments. Ticket đang In progress.

Nói:

> "Here is the ticket detail. All the context is on one page."

> "The status is already In progress. The workflow is forward-only: pending to in progress to resolved. Closing is reserved for an administrator. Every transition is written to history."

## C3. Reply, resolve and HelpBot learning — 0:45

Màn hình:

1. Gõ public reply: `Update the keyboard driver, test the keyboard on another USB port, and replace it if some keys still fail. Use the on-screen keyboard to confirm whether the problem is hardware or software.` Gửi.
2. Tick Internal note, gửi: `Keyboard replaced; user confirmed all keys work.`
3. Đổi status sang Resolved.
4. Khung HelpBot learning hiện ra. Tick Allow HelpBot to use this conversation, bấm Save for HelpBot.
5. Chỉ History.

Nói:

> "I will reply, resolve, and allow HelpBot to use this conversation."

> "The agent can reply publicly, or write an internal note that the requester never sees. There is no published KB article for this issue, so I do not insert one. I resolve the ticket and allow HelpBot to use the conversation. Only the public reply and the resolution summary become a HelpBot source; the internal note does not."

> "In the history, this ticket is now a resolved case the bot can reuse."

---

# PHẦN D — HELPBOT LẤY DỮ LIỆU TỪ ĐÂU

## D1. Two sources — 0:30

Màn hình:

1. Admin → Knowledge Base, mở bài `How to fix a paper jam in the office printer`. Chỉ trạng thái Published.
2. Chatbot settings, chỉ `Use the Knowledge Base` đang bật.
3. PgAdmin: mở view helpbot_sources. Chỉ hai nhóm: KB articles và resolved tickets; ticket Keyboard keys not working vừa approve nằm trong danh sách.

Nói:

> "Now the important question: where does HelpBot get its data?"

> "First, the Knowledge Base. This article is published. That is one source."

> "Now, the source list in PgAdmin. HelpBot does not read the whole database. It has exactly two sources: published KB articles, and resolved tickets that an agent explicitly allowed. This table is that source list. The keyboard ticket was not here before the demo; the agent added it by resolving the ticket and ticking Allow HelpBot."

> "KB articles are written and published from the Knowledge Base screen. A ticket becomes a HelpBot source only when the agent allows it."

> "For every question, the system selects the matching articles and tickets, builds a small context, and only then calls the model. If nothing matches, it returns a fixed fallback without calling the model."

## D2. Question with a KB source — 0:25

Màn hình: nếu có API key, mở chat HelpBot ở requester và hỏi `The printer says paper jam but I cannot see any paper. What should I do?` Nếu chưa có key, chỉ bài KB và bảng helpbot_sources.

Nói:

> "I will ask a question that matches the printer article."

> "The article is the only source selected, so the answer must follow its steps. If I turn the Knowledge Base off, the same question has no source and the fixed fallback is returned instead."

## D3. Question with a conversation source — 0:25

Màn hình: hỏi `Some keys on my keyboard are not working. What should I do?` Nếu chưa có key, mở lại ticket keyboard và bảng helpbot_sources.

Nói:

> "Now the second kind of source. This question has no published KB article."

> "Its only source is the conversation on the keyboard ticket that tech1 resolved a minute ago. The bot reads the public reply and the resolution summary; it does not read the internal note. That is why the Agent UI matters: a good public reply becomes reusable by HelpBot."

## D4. No source — 0:10

Màn hình: hỏi `My desk phone shows no dial tone.`

Nói:

> "One final question, with no source at all."

> "There is no article and no approved ticket for this issue. The system does not call the model; it returns the fixed fallback and asks the user to open a ticket. This is the boundary of the assistant."

---

# PHẦN E — Q&A NGẮN

Hỏi: Round-robin chọn agent thế nào?

> "Active agents below capacity are sorted by last_assigned_at, oldest first. Ties are broken by user id. The first agent receives the ticket, then moves to the back. Overdue tickets are not auto-assigned."

Hỏi: Load-based khác round-robin thế nào?

> "Load-based sorts by the number of open tickets first, then by last_assigned_at. Round-robin sorts by last_assigned_at first. Both respect capacity and skip overdue tickets."

Hỏi: Vì sao T6 không nhận ticket trong lần auto-assign?

> "T6 was at 3/3 after the manual assignment. Capacity is checked before selection, so T6 was removed from the candidate list. The rotation continued with T1."

Hỏi: Manual assignment có kiểm tra capacity không?

> "Yes. The interface disables a full agent, and the API rejects an assignment that would exceed capacity. Manual mode changes who chooses, not whether the rule applies."

Hỏi: Mối quan hệ category, group, agent?

> "A category belongs to one group. A group contains many agents. A ticket stores category_id, group_id and assigned_to. That is the chain in the routing figure."

Hỏi: Escalation có gán agent không?

> "No. Escalation marks the ticket, writes history, and notifies the agent and administrators. It does not change status or assignee."

Hỏi: Vì sao gửi mail qua outbox?

> "So a slow or failed SMTP server never blocks the ticket action. The queue is retried up to three attempts, and failures remain visible."

Hỏi: HelpBot lấy nguồn từ đâu?

> "Only published KB articles and resolved tickets that an agent explicitly allowed. Internal notes are never used. With no source, it returns the fixed fallback without calling the model."

Hỏi: Hệ thống có phải chỉ dùng cho IT không?

> "No. IT is the example in this demo. The same ticket, category, group and SLA workflow applies to other internal support domains."
