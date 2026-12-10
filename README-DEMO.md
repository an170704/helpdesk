# HurtDesk — Demo Setup

Hướng dẫn setup để chạy demo trên một máy khác (Windows).

## 1. Yêu cầu

- **Node.js 20+** (API dùng `fetch` và `AbortSignal.timeout`).
- **PostgreSQL 15+**.
- **Mailpit** — đã có sẵn tại `tools/mailpit/mailpit.exe` (Windows x64).
- Git.

## 2. Clone và cài dependency

Repo không có root workspace, cài riêng từng app:

```powershell
cd apps\api
npm install

cd ..\web
npm install
```

## 3. Tạo database

### Cách A — psql (khuyến nghị)

Chạy từ thư mục gốc repo:

```powershell
psql -U postgres -f database\create_helpdesk.sql
psql -U postgres -d helpdesk -f database\seed_helpdesk.sql
```

Nếu `psql` không có trong PATH, mở **SQL Shell (psql)** từ Start Menu, hoặc dùng đường dẫn đầy đủ:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f database\create_helpdesk.sql
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d helpdesk -f database\seed_helpdesk.sql
```

### Cách B — pgAdmin

1. Tạo database tên `helpdesk`.
2. Mở **Query Tool** trên database `helpdesk`.
3. Mở file `database\create_helpdesk.sql`, **bỏ 2 dòng đầu**:
   - `CREATE DATABASE helpdesk ...`
   - `\connect helpdesk`
4. Chạy phần còn lại.
5. Mở file `database\seed_helpdesk.sql` và chạy toàn bộ.

### Dữ liệu sau khi seed

- 6 groups, gồm group **Test** dùng cho demo auto-assignment.
- 58 users: 1 admin, 26 technician, 31 requester.
- 54 ticket mẫu, 17 categories, 12 KB articles, 27 feedback.
- 6 agent test `t1@company.com` … `t6@company.com` đã nằm trong group Test.

> Seed này đã có group Test và T1–T6. Nếu dùng seed cũ thiếu group Test, nút switch trong Settings sẽ báo `Test group not found`.

## 4. Tạo file .env cho API

```powershell
cd apps\api
copy .env.example .env
```

Mở `apps\api\.env` và sửa:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=<mật khẩu PostgreSQL trên máy này>
DB_NAME=helpdesk
JWT_SECRET=<một chuỗi bất kỳ>
```

Không commit file `.env`.

## 5. Bật Mailpit

Double-click:

```text
D:\...\helpdesk\tools\mailpit\mailpit.exe
```

Hoặc chạy PowerShell:

```powershell
cd tools\mailpit
.\mailpit.exe
```

Giữ cửa sổ này mở trong suốt buổi demo.

- Mailpit UI: <http://127.0.0.1:8025>
- SMTP: `127.0.0.1:1025`

**Thứ tự chạy:** Mailpit → API → web. Nếu API chạy trước Mailpit, log sẽ báo `Email inbound failed: fetch failed`.

## 6. Chạy API và web

Terminal 1:

```powershell
cd apps\api
npm run dev
```

Terminal 2:

```powershell
cd apps\web
npm run dev
```

Kiểm tra:

- API health: <http://localhost:3000/health> → `{"status":"ok","db":"ok"}`
- Web: <http://localhost:5173>

## 7. Tài khoản demo

Mật khẩu chung: `123456`

| Vai trò | Email |
|---|---|
| Admin | `admin@company.com` |
| Requester | `user@company.com` |
| Agent | `tech1@company.com` |
| Agent test auto-assign | `t1@company.com` … `t6@company.com` |

## 8. Nhập LLM API key

Seed **không chứa** `llm_api_key` để tránh lộ key.

1. Đăng nhập admin.
2. Vào **Chatbot**.
3. Nhập DeepSeek API key.
4. Kiểm tra provider/base URL/model đã đúng: `deepseek`, `https://api.deepseek.com`, `deepseek-flash`.
5. Bấm test connection.

Nếu không có key, AI category suggestion và HelpBot sẽ không hoạt động; chọn category thủ công vẫn demo bình thường.

## 9. Kiểm tra email

1. Đăng nhập admin → **Settings** → **Email notifications**.
2. Seed đã bật sẵn outbound và reply-by-email.
3. Kiểm tra:
   - SMTP host: `127.0.0.1`
   - SMTP port: `1025`
   - Mailpit URL: `http://127.0.0.1:8025`
4. Bấm **Send test email** → mở <http://127.0.0.1:8025> để xem mail.
5. Bấm **Poll inbox now** → nếu không còn `fetch failed` là OK.

Các dòng lỗi cũ trong log vẫn còn; chỉ các lần poll mới không lỗi.

## 10. Demo auto-assignment (round-robin / load-based)

1. Admin → **Settings** → kéo xuống **Demo tools**.
2. Bật switch **Test tickets for auto-assignment**.
   - Tạo 12 ticket `Example 1..12` trong group Test.
   - Trạng thái Pending, chưa gán, due +2 ngày.
   - 54 ticket mẫu không bị đụng.
3. Vào **Tickets**, gõ `Example` vào ô Search → còn đúng 12 ticket Test.
4. Vào **Groups → Test → tab Assignment**, chọn mode:
   - **Round-robin**: bấm **Auto-assign (12)** → chia lần lượt T1 → T2 → ... → T6 → T1...
   - **Load-based**: gán tay 2–3 ticket cho T1 trước, rồi bấm Auto-assign phần còn lại → hệ thống né T1 vì đang nhiều việc nhất.
5. Muốn làm lại: tắt switch rồi bật lại → 12 ticket mới, sạch.
6. Demo xong: tắt switch → xóa test ticket, dữ liệu mẫu vẫn 54.

Hai nút cũ trong Demo tools vẫn dùng được:

- **Refresh due dates**: đặt lại due +2 ngày cho các ticket Example.
- **Reset agent Last assigned**: đặt lại last-assigned của T1–T6 theo thứ tự 13:30 → 16:00.

## 11. Ports

| Port | Dịch vụ |
|---|---|
| 3000 | API |
| 5173 | Web |
| 5432 | PostgreSQL |
| 1025 | Mailpit SMTP |
| 8025 | Mailpit UI/API |

## 12. Troubleshooting

| Lỗi | Nguyên nhân / cách sửa |
|---|---|
| `Email inbound failed: fetch failed` | Mailpit chưa chạy, hoặc `mailpit_url` sai. Bật `tools\mailpit\mailpit.exe`. |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL chưa chạy. |
| `password authentication failed` | `DB_PASSWORD` trong `.env` sai. |
| `psql` không nhận lệnh | Dùng SQL Shell hoặc đường dẫn đầy đủ trong `C:\Program Files\PostgreSQL\<version>\bin`. |
| `CREATE EXTENSION pgcrypto` lỗi | Trên Linux, cài thêm `postgresql-contrib`; trên Windows, dùng tài khoản postgres khi chạy file schema. |
| pgAdmin báo lỗi ở `CREATE DATABASE` / `\connect` | Bỏ 2 dòng đó, chạy phần còn lại trên database `helpdesk`. |
| Login bị 401 | Thiếu `JWT_SECRET` trong `.env`, hoặc sai email/mật khẩu. Sửa `.env` rồi restart API. |
| Port đã bị chiếm | Tắt process đang dùng port, hoặc đổi `PORT` và sửa proxy trong `apps\web\vite.config.js`. |
| AI không gợi ý / HelpBot lỗi | Chưa nhập LLM key, key sai, hoặc máy không có internet. |
| Avatar admin bị 404 | Copy file `apps\api\uploads\attachments\1795228786732-43921bd7840f.png` từ máy cũ sang cùng đường dẫn. |

## 13. Ghi chú bảo mật

- Không commit `apps/api/.env`.
- Không đưa `llm_api_key` vào SQL, README hoặc Git.
- Không commit `node_modules`, `dist`, `uploads`, backups, tests hoặc tools/k6.
