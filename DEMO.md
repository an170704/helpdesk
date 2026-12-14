# Hướng Dẫn Demo — HurtDesk (kịch bản đi thi)

Tài liệu gộp mọi thứ cần cho buổi demo: cách bật máy, tài khoản, thứ tự demo, lời thoại từng phần, và đáp án các câu thầy hay hỏi.

---

## 0. Chuẩn bị máy (làm trước ~5 phút)

Cần chạy song song: **PostgreSQL 16**, **Mailpit**, **API**, **Web** (và AI nếu muốn).

PostgreSQL 16 chạy sẵn dạng service ở **port 5433** (port 5432 đã bị PostgreSQL 19 khác chiếm). Database `helpdesk` đã có sẵn dữ liệu seed, file `apps/api/.env` đã trỏ đúng port 5433.

Mở 4 cửa sổ terminal:

```powershell
# 1) Mailpit  -> UI: http://127.0.0.1:8025 | SMTP: 127.0.0.1:1025
cd C:\Project\helpdesk\tools\mailpit
.\mailpit.exe

# 2) API      -> http://localhost:3000
cd C:\Project\helpdesk\apps\api
npm run dev

# 3) Web      -> http://localhost:5173
cd C:\Project\helpdesk\apps\web
npm run dev

# 4) (tuỳ chọn) AI service -> http://localhost:8000
cd C:\Project\helpdesk\apps\ai
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

> Nếu PowerShell báo **`npm` not recognized**, chạy trước: `$env:Path += ";C:\Program Files\nodejs"` (hoặc dùng `npm.cmd`). Node nằm ở `C:\Program Files\nodejs`.

Kiểm tra nhanh:
- API: http://localhost:3000/health → `{"status":"ok","db":"ok"}`
- Web: http://localhost:5173
- Mailpit: http://127.0.0.1:8025

**Mẹo:** mở sẵn các tab: Web (5173), Mailpit (8025). Trình duyệt cứ `Ctrl+F5` nếu thấy giao diện cũ.

---

## 1. Tài khoản (mật khẩu chung: `123456`)

| Vai trò | Email |
|---|---|
| Admin | `admin@company.com` |
| Requester (người dùng) | `user@company.com` |
| Agent (kỹ thuật viên) | `tech1@company.com` |
| Agent test auto-assign | `t1@company.com` … `t6@company.com` |

Dữ liệu seed: 58 users, 6 groups (gồm group **Test**), 54 tickets, 17 categories, 12 KB, 27 feedback.

---

## 2. Thứ tự demo tổng thể (hợp lý nhất)

1. **Giao diện người dùng** — bạn đã có kịch bản riêng.
2. **Giao diện Technician** — (Phần A bên dưới).
3. **Admin** — Dashboard → Groups/Agents → Auto-assign → Escalation → Email → Chatbot (Phần B).

Nếu gấp: bỏ qua Email/Chatbot, giữ **Dashboard → Groups/Agents → Auto-assign → Escalation** là đủ mạnh.

---

# PHẦN A — Giao diện Technician

Đăng nhập `tech1@company.com` / `123456` → vào thẳng **Assigned Tickets**.

Bạn chỉ vào hàng ô thống kê **Assigned / In progress / Resolved / Closed / My satisfaction** và nói: *"Đây là bảng việc của kỹ thuật viên, chỉ thấy ticket được giao cho mình, kèm thống kê nhanh và điểm hài lòng khách hàng."* Bạn lướt qua bộ lọc trạng thái, sắp xếp, ô search; chỉ vào một ticket có dòng **Due** màu đỏ và nói: *"Mỗi ticket có hạn xử lý theo SLA, quá hạn sẽ chuyển đỏ và gắn nhãn Escalated."*

Bạn bấm nút đổi trạng thái nhanh trên một ticket **Pending** để chuyển sang **In progress**, vừa bấm vừa nói: *"Kỹ thuật viên xử lý nhanh ngay trên danh sách: Pending → In progress → Resolved."* Rồi bạn mở một ticket để xem chi tiết, chỉ vào **trạng thái, ưu tiên, category, người xử lý, group, mô tả và file đính kèm** và nói: *"Trang chi tiết gom đủ thông tin để xử lý."*

Điểm nhấn: bạn tick ô **"Internal note (hidden from the requester)"** rồi gửi một comment, và nói: *"Kỹ thuật viên trả lời người dùng, đồng thời ghi chú nội bộ mà người dùng không thấy."* Bạn chỉ tiếp vào dropdown **"Insert KB article"** (chèn bài hướng dẫn) và nút kẹp giấy (đính ảnh) và nói có thể chèn nhanh bài từ Knowledge Base và gửi kèm ảnh.

Cuối cùng bạn cuộn xuống mục **"HelpBot learning"**, tick **"Allow HelpBot to use this conversation"**, và nói: *"Khi xử lý xong, lưu tóm tắt để chatbot học từ hội thoại."* Bạn chỉ vào **History** nói mọi thao tác đều được ghi log để truy vết. (Tuỳ thời gian: mở **Knowledge Base → New** nói kỹ thuật viên cũng viết bài hướng dẫn được.)

---

# PHẦN B — Admin

## B1. Mở đầu & Dashboard

Đăng nhập `admin@company.com` / `123456` → vào **Dashboard**. Bạn chỉ vào các ô **Unresolved / Due today / Overdue / In progress / Unassigned / Resolved**, dòng chỉ số **phản hồi trung bình, tỉ lệ đúng hạn SLA, thời gian xử lý trung bình**, các biểu đồ **ticket theo group, theo trạng thái từng tháng, khối lượng việc từng kỹ thuật viên**, danh sách **ticket quá hạn**, **top người gửi**, thanh **CSAT**. Nói: *"Đây là trung tâm điều hành: admin nhìn toàn cảnh vận hành trong một màn."* Bấm đổi khoảng **7 / 30 / 90 ngày / tất cả** và nói số liệu lọc theo thời gian.

## B2. Giải thích quan hệ Group – Agent – Ticket – Auto-assign

Bạn nói (đứng ở trang Groups hoặc ngay trên Dashboard):

> *"Trước khi demo, em xin nói qua cách hệ thống tổ chức: **ticket** là yêu cầu hỗ trợ, gắn với một **category**, và category thuộc về một **group**. Group là nơi tập hợp các **agent (kỹ thuật viên)** cùng chuyên môn; mỗi agent có thể ở nhiều group và có giới hạn số ticket đang mở gọi là **capacity**. Khi có ticket chưa ai nhận, **auto-assign** dựa vào group của ticket để chọn agent trong group đó — xoay vòng thì chọn người lâu nhất chưa được giao, theo tải thì chọn người ít việc nhất, và bỏ qua ai đã đầy capacity. Nói ngắn gọn: **ticket thuộc group, group chứa agent, auto-assign chia việc theo chế độ và giới hạn của group.**"*

## B3. Demo quản lý ticket

Ở trang **Tickets**, bạn lướt qua bộ lọc **trạng thái, ưu tiên, ô search**, và chỉ vào việc sửa nhanh **ưu tiên, người xử lý, trạng thái** ngay trên từng dòng rồi bấm **Apply changes**. Nói: *"Admin xử lý tập trung, chỉnh nhiều ticket cùng lúc rồi lưu một lần, không phải mở từng cái."*

## B4. Demo Auto-assign (round-robin → load-based)

Bạn mở **Settings → Demo tools**, bật **Test data ON**, vừa bấm vừa nói: *"Đây là công cụ em làm riêng, tạo 12 ticket mẫu trong group Test, không đụng dữ liệu thật."*

Bạn mở **Groups → Test → tab Assignment**, chọn **Round-robin**, Save, nói: *"Em để group này chia xoay vòng."* Qua **Tickets**, gõ `Example` vào ô search để lọc 12 ticket vừa tạo, chỉ vào đó nói: *"Đây là 12 ticket chưa ai nhận."* Bấm nút **Auto-assign** ở góc phải trên, vừa bấm vừa nói: *"Hệ thống tự chia cho T1 đến T6, ai lâu chưa được giao thì nhận trước."* Khi bảng cập nhật, chỉ cho thầy thấy mỗi agent nhận số ticket gần bằng nhau.

Rồi đổi sang chia theo tải: quay lại **Groups → Test → Assignment**, chọn **Load-based**, Save, nói: *"Giờ em đổi sang chia theo tải."* Qua **Tickets**, gán tay 3 ticket cho **T1** rồi Apply, vừa làm vừa nói: *"Em cố tình dồn việc cho T1 cho đầy."* Bấm **Auto-assign** phần còn lại và nói: *"Lần này hệ thống né T1 vì bạn nhiều việc nhất, chia cho người rảnh hơn; ai chạm capacity thì bị bỏ qua."* Chốt: *"Auto-assign gắn chặt với group — group quyết định ai nhận, loại việc nào qua category, cách chia, và giới hạn từng người."*

## B5. Demo Escalation

Bạn mở **Settings → Demo tools**, bấm **Create overdue tickets**, vừa bấm vừa nói: *"Em tạo 3 ticket đã quá hạn nhưng chưa được cảnh báo."* Qua **Tickets**, nút hình **mũi tên lên (escalate)** sáng kèm số **3**; chỉ vào và nói: *"Nút này báo đang có 3 ticket quá hạn."* Bấm nút đó và nói: *"Khi bấm, hệ thống đánh dấu quá hạn khẩn, ghi vào lịch sử và gửi thông báo cho admin lẫn người phụ trách."* Chỉ cho thầy thấy 3 ticket **nhảy lên đầu danh sách** với nhãn **Escalated** màu vàng, rồi mở **Inbox** ở sidebar cho thấy thông báo mới. Nói thêm: *"Ngoài bấm tay, hệ thống tự quét và escalate mỗi 5 phút."*

> Lưu ý: escalation **KHÔNG tự gán agent** — nó chỉ đánh dấu + cảnh báo. Phân công là việc của auto-assign/gán tay.

## B6. Quản trị con người & nhóm

Mở **Agents**, mở một agent, chỉ vào **vai trò, chức danh, capacity (số ticket tối đa đang mở), các group**, nói: *"Admin phân vai trò, gán agent vào nhóm, và đặt giới hạn — chính capacity này là thứ auto-assign dựa vào."* Chỉ thêm thao tác **thêm / khóa / reset mật khẩu / avatar**. Mở **Members** nói tương tự cho danh bạ người dùng.

Vào **Groups**, mở nhóm **Test**, lướt qua các tab **Agents** (thành viên), **Categories** (loại sự cố), **Assignment** (chế độ chia), **Business hours** (giờ làm việc), nói: *"Mỗi nhóm tự quản lý thành viên, danh mục và giờ làm việc riêng."*

## B7. Email + Mailpit

Mở **Settings → Email notifications**, chỉ vào cấu hình SMTP, nói: *"Hệ thống gửi mail tự động khi có ticket mới, bình luận hay đổi trạng thái."* Bấm **Send test email**, rồi mở **Mailpit** ở `http://127.0.0.1:8025` cho thầy thấy mail vừa tới, nói: *"Đây là hộp thư test để demo, mail gửi ra đều bị giữ ở đây để xem."* Chỉ thêm phần **hộp thư đi** và **trả lời qua email** (reply-by-email).

## B8. Chatbot AI

Mở **Chatbot**, chỉ vào **nhà cung cấp** (Gemini, Groq, DeepSeek, Ollama…), **model, API key**, công tắc **bật chatbot**, tuỳ chọn **dùng Knowledge Base**, ô **hướng dẫn**, phần **tải tài liệu hướng dẫn**, nói: *"Admin cấu hình trợ lý AI và nạp tài liệu để nó trả lời theo đúng quy trình công ty."* Nếu có key thì bấm **Test connection**; mở **Chat transcripts** nói admin xem lại lịch sử hội thoại. (Chưa có key thì chỉ giới thiệu màn cấu hình.)

Ghé nhanh **Knowledge Base**: *"Admin và kỹ thuật viên cùng viết bài hướng dẫn, vừa cho người dùng tra cứu vừa làm nguồn cho chatbot."*

---

## 3. Đáp án các câu thầy hay hỏi

- **Auto-assign hoạt động thế nào?** Ticket gắn category → category thuộc group → group có danh sách agent, chế độ chia (manual / round-robin / load-based) và capacity từng agent. Hệ thống chọn agent trong group còn dưới capacity; round-robin chọn người lâu nhất chưa được giao, load-based chọn người ít ticket mở nhất. Ticket không rõ nhóm thì fallback về group General. Chạy khi tạo ticket, khi chuyển ticket sang group auto, hoặc bấm nút Auto-assign.
- **Escalate có tự gán agent không?** Không. Escalation chỉ đánh dấu `escalated_at`, ghi history, gửi thông báo cho agent phụ trách + admin. Phân công là tính năng khác.
- **SLA tính sao?** Hạn = thời điểm tạo + SLA theo ưu tiên: Low 72h, Medium 24h, High 8h. Đổi ưu tiên thì tính lại hạn.
- **Email dùng công nghệ gì?** Gửi bằng **SMTP** qua thư viện **Nodemailer** (Node.js); mail đưa vào hàng đợi `email_outbox` và gửi nền mỗi 15 giây. **Mailpit chỉ là mail server để test** (SMTP 1025, web 8025); chạy thật chỉ cần đổi host/port/tài khoản sang Gmail/SendGrid/SES. Nhận thư trả lời (reply-by-email) đọc qua API của Mailpit (thật thì dùng IMAP/API nhà cung cấp).
- **Phân quyền?** Có 3 vai trò: user, technician, admin. Kỹ thuật viên chỉ đi tiến trạng thái; **chỉ admin được đóng (closed)**. Người dùng mở lại ticket trong 7 ngày.

> Lưu ý nội bộ (đừng nói trên demo): phần **Business hours** hiện chỉ lưu/validate và dùng cho hiển thị–báo cáo, chưa tham gia công thức SLA hay điều kiện auto-assign trong code.

---

## 4. Dọn dẹp & sự cố

- **Dọn sau demo:** Settings → Demo tools → tắt **Test data OFF** (xóa 12 ticket Example). Ticket "Overdue demo" sẽ tự được thay khi bấm Create overdue tickets lần sau.
- **`npm` not recognized:** mở terminal mới hoặc `$env:Path += ";C:\Program Files\nodejs"`.
- **`Email inbound failed: fetch failed`:** Mailpit chưa chạy → bật `tools\mailpit\mailpit.exe`.
- **`password authentication failed` / `ECONNREFUSED 5432`:** DB đang ở port **5433** (PG16). Kiểm tra `apps\api\.env` có `DB_PORT=5433`, `DB_PASSWORD=postgres`.
- **Giao diện chưa đổi:** `Ctrl+F5`.
- **Port đã bị chiếm:** kiểm tra process đang dùng 3000/5173/8025.
