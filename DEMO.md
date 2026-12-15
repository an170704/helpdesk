# HurtDesk — Hướng dẫn demo

Không có script để học thuộc. Mỗi phần ghi thao tác bằng câu bình thường và ý chính cần nói. Tự diễn đạt tiếng Anh theo ý đó.

IT chỉ là ví dụ. Hệ thống là helpdesk nội bộ, dùng được cho bộ phận khác.

---

## Trước khi demo

Chuẩn bị ba profile Admin, Requester, Agent.

Nếu chưa có 12 ticket Example thì bật `Test data` ON, sau đó chạy `database/demo_defense_state.sql` một lần để tạo 3 view, assign ticket VPN `#42`, dọn ticket Test cũ và reset keyboard.

Trước mỗi lượt auto-assign, vào Admin, mở Settings, mở Demo tools và bấm `Reset last assigned`. Nút này set T4 oldest, rồi T1, T2, T3, T5, T6; T1 capacity 2, T3 capacity 3; Test group Round-robin.

Mở sẵn PgAdmin với ba view sau khi chạy fixture.

Nếu group `Facilities` còn từ lần chạy trước thì xóa nó trong Groups trước khi demo.

Mở sẵn Mailpit. Phần email sẽ lọc theo `admin@company.com` cho escalation và `t1@company.com` cho assignment.

Kiểm tra LLM API key trong Chatbot settings trước khi demo vì D2 và D3 cần key để chat trực tiếp.

Mở terminal tại thư mục repo. Chuẩn bị `node tools/create-overdue.js` cho phần escalation và `node tools/send-demo-reply.js <ticket-id> "I have started working on this ticket."` cho phần email.

Tài khoản, mật khẩu `123456`: `admin@company.com`, `user@company.com`, `tech1@company.com`.

---

# PHẦN A — ADMIN

## A1. Dashboard — 0:40

Mở Dashboard. Chỉ hàng tile gồm Unresolved, Due today, Overdue, Open (in progress), Unassigned, Resolved. Sau đó chỉ dải SLA gồm average first response, resolution within SLA và average resolution time. Rồi chỉ các card bên dưới gồm overdue tickets, tickets by group, status per month, workload by agent, top requesters, unresolved by category và customer satisfaction.

Bấm lần lượt `7d`, `30d`, `90d`, `All time`.

Ý cần nói: dashboard gom toàn bộ tình hình vận hành. Đổi time filter thì mọi tile và chart tính lại.

## A2. Groups, categories and routing — 1:20

Vào Groups, bấm `New group`. Nhập Name `Facilities`, Description `Workplace and facility requests`, rồi bấm `Create`.

Ý cần nói: admin tạo group ngay trong app, không cần đụng database. Facilities là group mới cho các yêu cầu về nơi làm việc.

Mở `Facilities`, chuyển sang tab `Categories`, nhập `Meeting room` rồi bấm `Add`.

Ý cần nói: category thuộc đúng một group. Meeting room vừa tạo thuộc Facilities.

Xem nhanh tab `Agents`, rồi sang tab `Assignment`.

Ý cần nói: agent được thêm ở tab Agents, còn assignment mode cấu hình theo từng group.

Vào Tickets, bấm `New ticket`, mở dropdown `Group` và chỉ group `Facilities` cùng dòng `» Facilities > Meeting room`.

Ý cần nói: requester chọn group hoặc category. Chọn category thì ticket về group sở hữu category đó. Chỉ chọn group thì category để trống.

Bấm `Cancel`. Quay lại Groups, mở `Test`, xem `Agents` với T1 capacity 2, T3 capacity 3 và `Assignment` đang Round-robin.

Ý cần nói: form vừa rồi hủy. Phần auto-assign dùng group Test, T1 capacity 2, T3 capacity 3, các agent khác 3, mode Round-robin.

## A3. Demo data and manual assignment — 1:00

Vào Settings, mở Demo tools, bấm `Reset last assigned`.

Ý cần nói: nút này reset timestamp và capacity cho group Test.

Vào Tickets, search `Example`. Fixture đã có sẵn 12 ticket unassigned.

Đổi dropdown agent của 3 ticket đầu sang Agent T6, rồi bấm `Apply changes (3)`.

Mở dropdown agent của một ticket còn lại và chỉ T6 đang `3/3` bị disable.

Ý cần nói: 3 ticket vừa được gán tay cho T6. T6 đã full nên dropdown khóa, API cũng reject. Manual assignment vẫn tôn trọng capacity.

## A4. Round-robin and PgAdmin — 1:20

Mở PgAdmin, mở view `last_assignment` và chỉ T4 có timestamp cũ nhất.

Ý cần nói: round-robin xoay vòng theo thời gian chờ, ai chờ lâu nhất nhận ticket tiếp theo. T4 bắt đầu. T6 đang 3/3 nên bị loại khỏi candidates.

Vào Tickets, bấm `Auto-assign (9)`.

Mở PgAdmin, mở view `assignment_order`. Chỉ 3 dòng đầu là 3 ticket gán tay cho T6, phần còn lại là vòng xoay.

Ý cần nói: 9 ticket đi vòng quanh group và dừng khi chạm capacity. T1 lên 2/2 rồi out. T4, T2, T3 dừng ở 2/3. T5 ở 1/3. T6 giữ 3/3. Nếu mọi agent đều full thì ticket ở lại unassigned.

## A5. Load-based — 1:00

Vào Settings, mở Demo tools, tắt `Test data` rồi bật lại để tạo 12 Example mới. Sau đó bấm `Reset last assigned`.

Ý cần nói: giờ chuyển sang load-based, lần này không gán tay. Data và timestamp được reset trước.

Vào Groups, mở `Test`, sang tab `Assignment`, chọn Load-based rồi bấm `Save assignment mode`.

Ý cần nói: load-based chọn người ít việc nhất, tức ít open ticket nhất. Nếu hòa thì timestamp cũ hơn thắng.

Mở PgAdmin, mở `last_assignment`. Chỉ tất cả agent đang có open bằng 0, T4 cũ nhất rồi đến T1, T2, T3, T5, T6.

Vào Tickets, search `Example`, rồi bấm `Auto-assign (12)`. Không gán tay.

Ý cần nói: T4 vẫn đi trước vì cũ nhất khi mọi người đều 0. Sau một vòng thì mỗi người có 1 ticket. T1 nhận tiếp, lên 2/2 rồi out. T2, T3, T5, T6 dừng ở 2/3.

Mở lại PgAdmin với `last_assignment` và `assignment_order`.

Ý cần nói: round-robin xét thời gian trước, load-based xét tải trước rồi mới dùng thời gian làm tie-breaker.

## A6. Escalation and email — 2:30

Luồng cần show đúng hai nhánh. Overdue thì báo admin, admin bấm Escalate chỉ để pin, ticket vẫn unassigned. Assigned thì báo agent qua mail, agent reply mail và reply thành comment trên ticket.

Mở đầu bằng phần Mailpit. Nói hệ thống gửi mail qua SMTP, demo dùng Mailpit là mail server local đóng vai Gmail, không cần tài khoản thật hay internet. Production chỉ đổi SMTP settings, code giữ nguyên.

Mở terminal, chạy `node tools/create-overdue.js`.

Nói rõ demo tạo 3 overdue ticket bằng helper để chủ động thời gian. Đây là khác biệt nhỏ so với sản phẩm thật: scheduler thật chạy mỗi 5 phút, tự phát hiện và escalate overdue ticket, còn demo trigger tay để không phải chờ.

Mở Mailpit, search `to:admin@company.com subject:"Overdue demo"`, rồi mở một mail.

Ý cần nói: overdue tự thông báo cho admin qua email, admin không phải ngồi canh queue.

Vào Tickets, bấm `Escalate` ở badge 3.

Ý cần nói: admin bấm Escalate để pin các overdue ticket lên đầu.

Chỉ các ticket vừa được pin và cột assignee đang trống.

Ý cần nói: ticket vẫn unassigned, admin tự quyết ai xử lý. Overdue không tự động gán agent. Chốt nhánh một: overdue báo admin, được pin và chờ người quyết định.

Quay lại Mailpit, search `to:t1@company.com`, rồi mở một mail assignment.

Ý cần nói: đây là luồng riêng. Khi ticket được assign thì agent nhận email. Mail này gửi cho T1.

Mở terminal, chạy `node tools/send-demo-reply.js <ticket-id> "I have started working on this ticket."`

Ý cần nói: T1 reply vào assignment mail, reply quay về hệ thống.

Mở ticket vừa reply và chỉ comment mới.

Ý cần nói: hệ thống kiểm tra T1 đúng là assignee, bỏ quoted text rồi thêm reply thành public comment.

Chốt cả A6: overdue báo admin và chờ quyết định, assigned báo agent, reply mail quay lại đúng ticket. Demo dùng Mailpit, production dùng SMTP provider thật.

## A7. Chatbot settings — 0:20, optional

Mở Chatbot. Chỉ provider, model, key, `Use the Knowledge Base` và `Chat transcripts`.

Ý cần nói: HelpBot dùng DeepSeek API, model deepseek-flash, không chạy model local. API tương thích OpenAI nên sau này thay bằng model local không phải đổi retrieval. Provider, model và key là runtime settings.

---

# PHẦN B — REQUESTER

## B1. My Tickets — 0:20

Đăng nhập `user@company.com`, mở My Tickets. Chỉ danh sách ticket có status, priority, category và created date. Mở một ticket và chỉ status, assigned agent, public conversation và history.

Ý cần nói: requester chỉ thấy ticket của mình, không thấy ticket người khác và internal note.

## B2. Create a ticket — 0:35

Bấm New Ticket. Nhập Subject `Wi-Fi keeps disconnecting in meeting room B2`. Chọn Priority High. Chọn Group rồi Category là Network, WiFi. Nhập Description `The Wi-Fi drops every few minutes in meeting room B2. Other meeting rooms are fine.` Chỉ phần AI suggestion.

Ý cần nói: requester điền subject, priority, group, category, description và attachment tùy chọn. AI suggestion không bắt buộc, có thể apply bằng dấu check hoặc tự chọn.

Bấm `Submit ticket`.

Ý cần nói: ticket đã chọn Network và WiFi nên về group Network. Network là group manual nên ticket chờ admin. Requester vẫn thấy status và history.

## B3. FAQ — 0:10

Mở FAQ và search một bài published.

Ý cần nói: FAQ hiển thị các bài KB đã publish và có search. Sau khi ticket resolved, requester có thể rate Positive, Neutral hoặc Negative, dữ liệu này nuôi CSAT.

---

# PHẦN C — AGENT

## C1. Assigned Tickets — 0:20

Đăng nhập `tech1@company.com`, mở Assigned Tickets. Chỉ các tile Assigned, In progress, Resolved, Closed và My satisfaction. Mở ticket `Keyboard keys not working`.

Ý cần nói: đây là queue của tech1, và ticket này được assign cho tech1.

## C2. Ticket detail — 0:25

Chỉ status, priority, category, group, assignee, due date, attachments và History.

Ý cần nói: ticket detail gom đủ context trên một trang. Status đang In progress. Workflow chỉ đi tới gồm pending, in progress, resolved; chỉ admin được close. Mọi thay đổi đều ghi vào History.

## C3. Reply, resolve, HelpBot learning — 0:45

Gửi public reply `Update the keyboard driver, test the keyboard on another USB port, and replace it if some keys still fail. Use the on-screen keyboard to confirm whether the problem is hardware or software.`

Tick `Internal note (hidden from the requester)`, rồi gửi `Keyboard replaced; user confirmed all keys work.`

Ý cần nói: agent có thể reply public hoặc ghi internal note. Internal note requester không thấy.

Quay lại Assigned Tickets, bấm `Resolve` trên ticket `Keyboard keys not working`.

Ý cần nói: không có KB article publish cho lỗi này nên không chèn article. Resolve xong thì ticket chuyển resolved và hiện HelpBot learning.

Mở lại ticket, tick `Allow HelpBot to use this conversation`, rồi bấm `Save for HelpBot`. Xem History.

Ý cần nói: chỉ phần public của ticket thành nguồn HelpBot gồm subject, description, public replies và resolution summary. Internal note thì không.

---

# PHẦN D — HELPBOT SOURCES

## D1. Two sources — 0:30

Đăng nhập lại `admin@company.com`. Mở Knowledge Base và mở bài `How to fix a paper jam in the office printer`, chỉ phần Published. Mở Chatbot, chỉ `Use the Knowledge Base` đang bật. Mở PgAdmin và mở view `helpbot_sources`.

Ý cần nói: HelpBot có đúng hai nguồn là KB article published và resolved ticket được agent cho phép. KB publish từ màn Knowledge Base. Ticket chỉ thành nguồn khi agent tick Allow HelpBot. View `helpbot_sources` liệt kê cả hai và keyboard ticket đã có ở đó. Model chỉ nhận context được chọn; nếu không match gì thì trả fallback cố định.

## D2. KB question — 0:25

Mở chat HelpBot và hỏi `The printer says paper jam but I cannot see any paper. What should I do?`

Ý cần nói: câu này match printer article. Article là nguồn duy nhất nên câu trả lời đi theo đúng các bước trong bài.

## D3. Conversation question — 0:25

Hỏi `Some keys on my keyboard are not working. What should I do?`

Ý cần nói: không có KB article publish cho câu này. Nguồn duy nhất là conversation của keyboard ticket. HelpBot đọc phần public gồm subject, description, public replies và resolution summary, không đọc internal note.

## D4. No source — 0:10

Hỏi `My desk phone shows no dial tone.`

Ý cần nói: không có article và không có approved ticket. Hệ thống không gọi model mà trả fallback cố định và hướng dẫn mở ticket.

---

# PHẦN E — Q&A NGẮN

## Round-robin chọn agent thế nào?

Agent active còn capacity được sort theo `last_assigned_at` cũ nhất trước, tie theo user id. Lấy người đầu rồi đẩy xuống cuối. Overdue không auto-assign. Trong demo, T4 cũ nhất nên nhận ticket đầu.

## Load-based khác gì?

Load-based sort theo open ticket count trước rồi mới đến `last_assigned_at`. Round-robin sort theo thời gian trước. Cả hai đều tôn trọng capacity. Trong demo, sau vòng đầu ai cũng có 1 ticket, T1 có timestamp cũ nhất nên nhận tiếp, lên 2/2, còn T3 lên 2/3.

## Vì sao T6 không nhận ticket trong round-robin?

T6 đã 3/3 sau 3 lần gán tay nên bị loại khỏi candidates. Load-based không gán tay nên T6 nhận 2 ticket.

## Manual assignment có kiểm tra capacity không?

Có. Dropdown disable agent full và API cũng reject.

## Quan hệ category, group, agent?

Category thuộc một group. Group chứa nhiều agent. Ticket lưu `category_id`, `group_id` và `assigned_to`.

## Escalation có gán agent không?

Không. Escalation chỉ gắn cờ, ghi history và thông báo cho agent và admin. Nó không đổi status hay assignee.

## Vì sao dùng outbox?

Để SMTP chậm không block thao tác ticket. Queue retry tối đa 3 lần.

## HelpBot lấy nguồn từ đâu?

Chỉ KB article published và resolved ticket được agent cho phép. Không có nguồn thì trả fallback cố định.

## KB và HelpBot liên hệ thế nào?

KB là curated corpus. HelpBot chỉ retrieve article published và ticket được agent approve. Cùng taxonomy nên knowledge và routing khớp nhau.

## Vì sao Chatbot dùng API thay vì model local?

Luận văn tập trung vào retrieval và grounding, không train hay serve model. Dùng API tránh hạ tầng GPU và giữ provider, model, key cấu hình được. Endpoint tương thích OpenAI nên sau này thay bằng model local vẫn được.

## Email production khác gì demo?

Demo dùng Mailpit trên localhost. Production cần SMTP provider thật có SPF/DKIM, reply domain thật, IMAP idle hoặc webhook thay cho polling, và xử lý bounce. Phần này thuộc Future Work.

## Hệ thống chỉ dùng cho IT à?

Không. IT chỉ là ví dụ. Cùng workflow ticket, category, group và SLA dùng được cho các domain hỗ trợ khác.
