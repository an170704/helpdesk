# HurtDesk — Demo một quy trình hoàn chỉnh

Quy trình đi từ requester tạo ticket, admin so sánh round-robin và load-based, agent xử lý và trả lời qua email, admin close, requester quay lại dùng HelpBot thay vì tạo ticket mới.

---

## Trước khi demo

Chạy fixture để dựng trạng thái demo:

```powershell
psql -U postgres -d helpdesk -f database/demo_defense_state.sql
```

Fixture chuẩn bị group `Hardware` chỉ có 2 agent:

- Minh Nguyen (`tech1@company.com`): có `last_assigned_at` cũ nhất nhưng đang gần đầy slot `(sắp hết capacity)`.
- Hoang Thi Mai (`tech4@company.com`): `0` open ticket, rảnh nhất, `last_assigned_at` mới hơn.

Group `Hardware` ban đầu để mode `Manual` để ticket requester gửi lên chưa bị auto-assign ngay khi tạo.

Tài khoản, mật khẩu `123456`: requester `user@company.com`, admin `admin@company.com`, agent `tech4@company.com`.

Nếu cần dựng lại nhanh thời gian cho hai agent: Admin → Settings → Demo tools → bấm `Tech1: oldest` và `Tech4: recent`.

Mở sẵn PgAdmin view `last_assignment` và `helpbot_sources`, Mailpit, terminal tại thư mục repo.

Kiểm tra HelpBot đang bật và LLM API key hợp lệ trong Chatbot settings.

---

## 1. Requester tạo ticket — 0:45

Đăng nhập `user@company.com`, bấm `New Ticket`.

> "Let's start from the requester side. This is the requester portal, where users can create a ticket, track their requests, or read the FAQ."

Nhập Subject `Mouse is not working`.

Nhập Description `My mouse cursor does not move on my computer.`

> "The description uses the QuillJS rich-text editor, so the requester can format the text and add screenshots or images. The form also supports file attachments."

Chỉ phần AI suggestion đang loading.

> "When I type the description, the system calls the LLM API to suggest a category. It is only a suggestion; the requester can accept it or choose manually. Here I won't accept it."

Chọn Group `Hardware`, Category `Peripherals`.

Chọn Priority `High`.

> "Priority sets the SLA deadline: High is 8 hours, Medium is 24 hours, and Low is 72 hours. I'll choose High, so the ticket is due in 8 hours."

Bấm `Submit ticket`.

Chỉ ticket vừa tạo đang `Pending`, chưa có assignee.

> "The category belongs to the Hardware group, so the ticket is routed there. It is unassigned now, waiting for the admin."

---

## 2. Admin so sánh Round-robin và Load-based — 1:40

> "Now I'll switch to the admin side to show how the new ticket is picked up and assigned."

Đăng nhập `admin@company.com`, vào `Groups`, mở `Hardware`, sang tab `Assignment`, chọn `Round-robin`, bấm `Save assignment mode`.

> "Each group has its own assignment mode. I'll start with round-robin."

Vào `Tickets`, refresh, tìm ticket `Mouse is not working`.

> "The new ticket is here and still unassigned. Now I'll press Auto-assign."

Bấm `Auto-assign`.

Ticket được gán cho Minh Nguyen (`tech1@company.com`).

Mở PgAdmin, refresh view `last_assignment` (nên xem trước khi bấm để thấy timestamp cũ của Minh; sau khi bấm thì xem lại ticket/history).

> "Round-robin picks the eligible agent who has waited the longest, using last assigned time, and skips agents who are full. Minh has the oldest last assigned time and still has one free slot, so the ticket goes to Minh."

> "Hoang is idle, but her last assigned time is newer, so round-robin does not choose her yet."

Để so sánh trên cùng ticket, ở dropdown assignee của ticket chọn `Unassigned`, bấm `Apply changes (1)`.

Quay lại `Groups`, mở `Hardware`, tab `Assignment`, chọn `Load-based`, bấm `Save assignment mode`.

Vào `Tickets`, bấm `Auto-assign (1)`.

Ticket được gán cho Hoang Thi Mai (`tech4@company.com`).

Mở lại PgAdmin `last_assignment` và chỉ cột `open` và `capacity`.

> "Load-based checks the number of open tickets first. Hoang has zero open tickets, while Minh already has many, so the ticket goes to Hoang even though Minh waited longer. Last assigned time is only used when open counts are equal."

> "That's the difference: round-robin looks at waiting time first, load-based looks at workload first."

---

## 3. Agent xử lý ticket và trả lời qua email — 1:40

Đăng nhập `tech4@company.com`, mở `Inbox` để thấy assignment notification.

> "The agent also receives an assignment notification."

Mở `Assigned Tickets`, bấm `Start` trên ticket `Mouse is not working` để chuyển sang `In progress`, rồi mở ticket.

Chỉ context, history và khu vực conversation với requester.

> "This is the ticket page with the full context and the conversation with the requester. The agent can reply here."

> "The system also sends outbound email through SMTP. In the demo, Mailpit simulates Gmail, so the agent can still reply when not on the web page."

Mở Mailpit, lọc `to:tech4@company.com`, mở email assignment, chỉ `Reply-To: reply+<ticket-id>@hurtdesk.local`.

> "This is the outbound assignment email sent to the agent's address. The Reply-To address contains the ticket id."

Mở terminal tại thư mục repo, chạy lệnh với ticket id đang mở:

```powershell
node tools/send-demo-reply.js <ticket-id> "I have started working on this ticket."
```

Quay lại ticket, refresh, chỉ comment mới trong conversation.

> "The helper sends the agent's email reply into Mailpit. The system reads it, checks the sender is the assigned agent, and adds it to the ticket conversation as a public comment."

Quay lại `Assigned Tickets`, bấm `Resolve`.

> "After handling the issue, the agent resolves the ticket."

Mở lại ticket, ở phần `HelpBot learning`, tick `Allow HelpBot to use this conversation`, bấm `Save for HelpBot`.

> "The agent can allow HelpBot to use this resolved conversation. Only the public conversation becomes a source."

---

## 4. Admin close ticket — 0:20

Đăng nhập `admin@company.com`, vào `Tickets`, tìm ticket `Mouse is not working`, đổi status sang `Closed`, bấm `Apply changes (1)`.

> "Only an admin can close a resolved ticket, so I'll close it now."

---

## 5. Requester quay lại và dùng HelpBot — 1:20

Đăng nhập `user@company.com`. Không bấm `New Ticket`, bấm chat bubble `HelpBot` ở góc dưới bên phải.

> "Instead of opening another ticket, the requester can ask HelpBot first."

Hỏi một câu ngoài lề, ví dụ `What is the weather tomorrow?`

> "HelpBot does not answer from general knowledge. If the question has no source, it returns a fixed message and asks the user to open a ticket."

Qua admin, mở `Knowledge Base` và chỉ các bài published. Có thể mở thêm PgAdmin view `helpbot_sources`.

> "HelpBot only has two sources: published Knowledge Base articles, and resolved tickets that an agent allowed. It does not use the internet or general knowledge. The view lists both sources, including the ticket we just resolved."

Quay lại requester, hỏi câu thuộc Knowledge Base: `The printer says paper jam but I cannot see any paper. What should I do?`

> "This question matches a published article, so the answer follows that article."

Hỏi tiếp câu về ticket vừa resolved: `My mouse cursor does not move. What should I do?`

> "This issue has no matching article, but the resolved ticket is an allowed source, so HelpBot answers from that conversation."

Chốt:

> "That's the full loop: the requester creates a ticket, the admin assigns it with round-robin or load-based rules, the agent handles it and replies by email, only an admin closes it, and the resolved conversation becomes a source for HelpBot, so the requester can ask HelpBot before creating another ticket."
