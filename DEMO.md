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

Group `Hardware` ban đầu để mode `Round-robin`. Ticket requester gửi lên sẽ chưa bị assign cho tới khi admin bấm `Auto-assign`.

Tài khoản, mật khẩu `123456`: requester `user@company.com`, admin `admin@company.com`, agent `tech4@company.com`.

Nếu cần dựng lại nhanh thời gian cho hai agent: Admin → Settings → Demo tools → bấm `Tech1: oldest` và `Tech4: recent`.

Mở sẵn PgAdmin view `last_assignment`, Mailpit, terminal tại thư mục repo.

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

Vào `Groups`, mở `Hardware`, sang tab `Assignment`, chỉ mode đang là `Round-robin`.

> "Each group has its own assignment mode. Hardware is using round-robin for the first assignment."

Vào `Tickets`, refresh, tìm ticket `Mouse is not working`.

> "The new ticket is here and still unassigned."

Mở PgAdmin, refresh view `last_assignment` trước khi bấm để thấy Minh có `last_assigned_at` cũ nhất và còn 1 slot, còn Hoang mới hơn nhưng đang `0/5`.

> "Round-robin picks the eligible agent who has waited the longest, using last assigned time, and skips agents who are full. Minh has the oldest last assigned time and still has one free slot, so round-robin should choose Minh. Hoang is idle, but her last assigned time is newer."

Quay lại `Tickets`, bấm `Auto-assign`.

Ticket được gán cho Minh Nguyen (`tech1@company.com`).

> "The ticket goes to Minh. After assignment, Minh's last assigned time is updated to now, so in PgAdmin he will look newer than Hoang; that update is expected."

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

Hỏi thử một câu xã giao, ví dụ `How are you?` hoặc `Who are you?`

> "HelpBot calls an external LLM API, currently DeepSeek. In a real environment with a stronger machine, we could use a local model for better security, but because my laptop is weak so I use the API."

Hỏi một câu ngoài lề, ví dụ `What is the weather tomorrow?`

> "HelpBot does not answer from general knowledge. Outside helpdesk topics, it politely says it can only help with helpdesk questions. If a helpdesk issue has no matching source, it says it could not find a solution in the knowledge sources and asks the user to open a ticket."

Qua admin, mở `Knowledge Base`, mở bài `How to fix a paper jam in the office printer` để thấy QuillJS editor và trạng thái Published.

> "This is the Knowledge Base editor, built with QuillJS. An admin can publish or unpublish an article here. Only published articles are available to HelpBot; if an article is unpublished, HelpBot cannot read it as a source."

Mở ticket `Mouse is not working` đã resolved, chỉ phần `HelpBot learning` có tick `Allow HelpBot to use this conversation`.

> "Resolved tickets work the same way: HelpBot can use the public conversation only when the agent explicitly allows it. If the agent does not allow it, HelpBot cannot use that ticket as a source."

Quay lại requester, hỏi câu thuộc Knowledge Base: `The printer says paper jam but I cannot see any paper. What should I do?`

> "This article is published, so HelpBot can use it as a source and the answer follows that article."

Hỏi tiếp câu về ticket vừa resolved: `My mouse cursor does not move. What should I do?`

> "This issue has no matching article, but the resolved ticket was allowed as a source, so HelpBot answers from that conversation."

Chốt:

> "That's the full loop: the requester creates a ticket, the admin assigns it with round-robin or load-based rules, the agent handles it and replies by email, only an admin closes it, and the resolved conversation becomes a source for HelpBot, so the requester can ask HelpBot before creating another ticket."

---

## 6. Flow overdue cho ticket đã assign — tùy chọn

Phần này dùng để demo riêng khi một ticket đã được assign cho agent và bị quá hạn. Có thể chạy sau flow chính hoặc dùng một ticket khác đang ở trạng thái Pending hoặc In progress.

Đảm bảo API và Mailpit đang chạy. Ticket phải đang được assign cho một agent và chưa resolved hoặc closed.

Chạy CLI nhắc sắp đến hạn cho ticket:

```powershell
node tools/demo-sla.js due-soon <ticket-id>
```

> "The ticket is now due in five minutes. The system sends a due-soon reminder to the assigned agent and the admins."

Mở Inbox của agent và admin, đồng thời mở Mailpit để thấy notification và email due-soon. Ticket vẫn giữ nguyên agent và trạng thái.

Sau đó chạy CLI overdue cho cùng ticket:

```powershell
node tools/demo-sla.js overdue <ticket-id>
```

> "Now the deadline has passed. The ticket becomes overdue, the event is written to history, and the admins are notified. If another agent in the same group still has free capacity, the ticket is reassigned automatically to the least busy eligible agent. If no one can take it, the ticket stays with the current agent and is escalated."

Mở lại ticket để thấy dòng history auto-reassigned, mở Inbox của agent cũ, agent mới và admin để thấy thông báo, rồi kiểm tra Mailpit cho email tương ứng.

Nếu group đang ở mode Manual hoặc mọi agent khác trong group đều đã đầy capacity, hệ thống không auto-reassign mà giữ nguyên assignee và chỉ escalate cho admin.

CLI due-soon chỉ gửi nhắc một lần cho mỗi ticket. Muốn chạy lại từ đầu thì chạy lại fixture `database/demo_defense_state.sql` hoặc dùng một ticket khác đã được assign.

---

# Q&A chuẩn bị trước

How is this different from commercial helpdesk products?

> "Commercial tools do a lot more than this. My project focuses on two simple things: assigning tickets based on how busy each agent is—manual, round-robin or load-based—and a HelpBot that answers from our Knowledge Base and resolved tickets, not from the internet."

Round-robin and load-based are not new ideas. What is the contribution?

> "The modes themselves aren't new. My project puts them together with capacity checks, audit history and SLA, and adds a HelpBot that answers from our Knowledge Base and approved resolved tickets, not from the internet."

What is the practical value? Why not use email or spreadsheets?

> "Email and spreadsheets don't really show who owns a ticket, when it's due, or what happened before. The helpdesk keeps the owner, deadline, history and conversation in one place, so nothing gets lost."

When would an admin use round-robin, and when load-based?

> "Round-robin is simple and predictable when tickets are similar. Load-based is better when agents already have different workloads, because it picks whoever has fewer open tickets."

How do you evaluate whether the system works?

> "I look at first response time, SLA compliance, how many open tickets each agent has, how often tickets are reassigned, and customer satisfaction after resolution."


If two agents receive the same ticket, what happens?

> "One ticket always has one assignee. Once it's assigned, auto-assign skips it. If an admin reassigns it, the new agent replaces the old one, and the change is saved in the ticket history."

How much of the code was written with AI?

> "I used AI as a coding assistant. I set the requirements, tested every flow, and had it fix what failed. The product decisions are mine—for example, the category suggestion uses the existing groups, categories and Knowledge Base articles, and the requester can still choose manually. There are also some QoL touches AI wouldn't think of, like showing each agent's current ticket count in the assign dropdown, and making dashboard tiles clickable shortcuts to the filtered ticket queue."

Does the logic match real-world helpdesk practice?

> "The workflow follows real helpdesk practice: request, assignment, agent handling, resolution, admin closure and feedback. The part I find most practical for real companies is the LLM layer: many companies cannot send internal tickets to an external AI service, so the system can run with a local OpenAI-compatible model. In this demo I use the DeepSeek API because my laptop is not strong enough, but in production the same workflow can stay fully inside the company network, keeping ticket data and the Knowledge Base private."

What are the limitations and future work?

> "Right now every open ticket counts equally, regardless of priority. Future work includes priority-weighted capacity, better SLA handling, real SMTP/IMAP deployment, and evaluating how well HelpBot retrieves the right sources."

What technologies did you use?

> "On the frontend, Vue 3 with Vite, Vue Router, Pinia, Axios, Chart.js and QuillJS. On the backend, Node.js with Express and PostgreSQL, plus JWT for authentication and Nodemailer for email."

Why did you choose these technologies?

> "I chose these technologies because I learned them at school, I'm familiar with them, and they're easy to set up. They're also lightweight and run fine on a normal laptop or a single server, which fits an internal helpdesk."

Why a Web app instead of a Desktop app (Windows Forms)?

> "Because users don't need to install anything—they just open it in a browser. And when the system is updated, I only update it on the server, not on every computer."
