# KẾ HOẠCH POWERPOINT — BẢO VỆ LUẬN VĂN
**HurtDesk — Building an Internal Enterprise Helpdesk System**
Lam Thanh An · B2205970
Template: `BC_LV_B2205970.pptx` (16:9, 12,192,000 × 6,858,000 EMU)

> **Bản final:** 15 slide, **không appendix**. PowerPoint 7:15; demo dùng **script riêng DEMO.md**. Đã bỏ test-case/99-100/243 ms; chữ lớn, đậm, có screenshot thật.

---

## 0. CHỐT TRƯỚC KHI DỰNG

| Hạng mục | Quyết định |
|---|---|
| Số slide | **15 slide**, không appendix |
| Thời lượng | **PowerPoint 7:15**; demo theo **DEMO.md** (script riêng) |
| Ngôn ngữ | Slide **tiếng Anh**; speaker notes tiếng Anh + 1 dòng nhắc tiếng Việt |
| Demo | **4 chặng live**, tổng **5:15**, chen giữa các slide |
| Animation | Không dùng. Chuyển slide bằng click, không hiệu ứng |
| Nguyên tắc | 1 ý/slide, tối đa 6 dòng, chữ ≥16pt, số liệu lớn hơn chữ |

**Xương sống câu chuyện:** một yêu cầu đi qua vòng đời — *tạo → định tuyến → gán người → SLA/escalation → email → tri thức → HelpBot*. Mỗi demo là một chặng của vòng đời, không phải danh sách tính năng rời.

**Cơ chế chuyển slide ↔ demo:** mỗi slide demo có một thanh màu mỏng ở đáy ghi `DEMO 1 · 1:30`. Khi tới slide đó, Alt+Tab sang cửa sổ browser đã mở sẵn; demo xong Alt+Tab về đúng slide (PowerPoint vẫn đứng yên), rồi bấm sang slide kế. Không minimize, không mở tab mới trên sân khấu.

---

## 1. TIMELINE TỔNG

| # | Slide / Demo | Nội dung | Thời lượng | Cộng dồn |
|---|---|---|---|---|
| 1 | Title | Chào hội đồng, tên đề tài, GVHD | 0:15 | 0:15 |
| 2 | The problem | Kênh rời rạc, không owner/SLA, tri thức thất lạc | 0:40 | 0:55 |
| 3 | Goal & RQs | Mục tiêu, RQ1–RQ3, 4 đóng góp | 0:50 | 1:45 |
| 4 | Architecture | 3 tầng + stack | 0:50 | 2:35 |
| 5 | Roles | 3 vai trò, phân quyền server-side | 0:35 | 3:10 |
| 6 | Lifecycle | 4 trạng thái, audit trail, reopen 7 ngày | 0:40 | 3:50 |
| 7 | Assignment | Routing + 3 mode + capacity guard | 0:40 | 4:30 |
| — | **DEMO 1** | Auto-assign + agent full bị chặn | **1:30** | 6:00 |
| 8 | SLA & escalation | Deadline 8/24/72h, scheduler 5 phút | 0:40 | 6:40 |
| — | **DEMO 2** | Tạo overdue → Escalate → notify → pin top | **1:15** | 7:55 |
| 9 | Knowledge base | Quill, DOMPurify, draft/published, FAQ | 0:30 | 8:25 |
| 10 | HelpBot | RAG, redaction, no-source fallback | 0:40 | 9:05 |
| — | **DEMO 3** | Category suggestion + HelpBot grounded/fallback | **1:15** | 10:20 |
| 11 | Email | Outbox 15s, retry 3, reply+id, inbound 20s | 0:40 | 11:00 |
| — | **DEMO 4** | Test mail → Mailpit → reply → comment | **1:15** | 12:15 |
| 12 | Dashboard | KPI, workload, CSAT, time filter | 0:30 | 12:45 |
| 13 | Evaluation method | 100 case/13 suite, Jest + k6, SLO | 0:30 | 13:15 |
| 14 | Functional/perf results | 99/100, 0% error, p95 119/243ms | 0:50 | 14:05 |
| 15 | Assignment/AI results | σ=0, HelpBot 4 probe, category 6/6 | 0:55 | 15:00 |
| 16 | Limitations & future | 6 hạn chế, 6 hướng phát triển | 0:35 | 15:35 |
| 17 | Conclusion | Trả lời RQ1–RQ3, 1 câu chốt | 0:25 | 16:00 |
| 18 | Thank you | Cảm ơn + Q&A | 0:05 | 16:05 |

**Bản cắt 14:30** (nếu hội đồng giới hạn 15 phút): bỏ slide 12 (Dashboard — đã thấy trong demo 2), rút DEMO 3 còn 0:45 (chỉ category suggestion, HelpBot dùng screenshot), rút slide 5 còn 0:25.

---

## 2. NỘI DUNG TỪNG SLIDE

### S1 — Title · 0:15
**Trên slide**
- Building an Internal Enterprise Helpdesk System
- Graduation Thesis Defense
- Lam Thanh An · B2205970 · K48
- Advisor: Dr. Bui Vo Quoc Bao
- College of ICT, Can Tho University · 12/2026

**Visual:** layout `Title Slide` của template, giữ nguyên logo CTU.
**Nói:** "Good morning. I am Lam Thanh An, B2205970. My thesis builds an internal enterprise helpdesk system, supervised by Dr. Bui Vo Quoc Bao."
**Script:** `DEFENSE_REPORT.md` — Part 1, đoạn 1.

---

### S2 — Internal support is scattered · 0:40
**Trên slide**
- Requests arrive by chat, email, spreadsheets, walk-ins
- No owner, no status, no SLA
- The same answer is written again and again
- Some agents overloaded, others idle

**Visual:** 4 chip kênh giao tiếp bên trái → mũi tên → dấu `?` lớn bên phải; không dùng ảnh screenshot.
**Nói:** "A password reset may be asked three times, in three channels, and nobody can tell who is handling it. This is the problem the thesis addresses."
**Script:** Part 1, đoạn 2.

---

### S3 — One goal, three research questions · 0:50
**Trên slide**
- **Goal:** a centralized, self-hosted helpdesk for internal support
- **RQ1 — Design:** role-based workflow, routing, SLA, knowledge management
- **RQ2 — Assignment:** manual vs round-robin vs load-based under the same load
- **RQ3 — Assistant:** can a retrieval-augmented bot answer without unsupported claims?
- **Contributions:** complete helpdesk · capacity-aware assignment · grounded HelpBot · 100-case evaluation

**Visual:** 1 box Goal trên cùng; 3 card RQ ngang; 4 chip Contributions dưới.
**Nói:** "The thesis is design, implementation and evaluation — not only a demo."
**Script:** Part 1, đoạn 3–4.

---

### S4 — Three-tier architecture · 0:50
**Trên slide**
- Presentation: Vue 3 + Vite SPA (Pinia, vue-router, axios)
- Application: Node.js + Express REST API, module-per-domain
- Data: PostgreSQL, connection pool
- Security: JWT + bcrypt; roles checked in API middleware
- External: OpenAI-compatible LLM; SMTP (Mailpit in demo)

**Visual:** Figure 3.2 (architecture) chiếm 65% slide; 6 chip stack ở đáy.
**Nói:** "Each tier is independently replaceable; the API is the only place that touches the database."
**Script:** Part 2.1.
**Lưu ý:** không ghi version PostgreSQL trên slide (luận văn ghi 18, máy demo chạy 16 — tránh bị hỏi lệch).

---

### S5 — Three roles, enforced on the server · 0:35
**Trên slide**

| Requester | Technician | Administrator |
|---|---|---|
| Create & track own tickets | Assigned queue | Users, groups, categories |
| Reopen within 7 days | Reply, internal notes | Assignment mode, SLA, escalation |
| Rate resolution (CSAT) | Insert KB, approve bot use | Close, override, dashboards |

- JWT + bcrypt · API middleware · UI route guards

**Visual:** bảng 3 cột, mỗi cột 1 icon; dòng cuối là security strip.
**Nói:** "Hiding a button is not security. Every rule is checked again in the API, even if the interface is bypassed."
**Script:** Part 2 (roles), Table 3.6 nếu bị hỏi.

---

### S6 — A controlled, auditable lifecycle · 0:40
**Trên slide**
- `pending → in_progress → resolved` — agents move forward only
- `resolved → closed` — administrator only
- Reopen: requester within 7 days, admin anytime
- Every transition: transaction + history row + notification
- Audit trail starts at ticket creation

**Visual:** Figure 3.4 (state machine) lớn; 4 callout nhỏ quanh hình.
**Nói:** "Status is not a free-text field. It is a state machine, and every move is recorded with actor and timestamp."
**Script:** Part 2.2 (ticket detail) + Section 3.5.

---

### S7 — Routing first, then capacity-aware assignment · 0:40 + DEMO 1
**Trên slide**
- Routing: `Ticket → Category → Group → eligible agents`
- **Manual:** admin chooses; over-capacity is rejected
- **Round-robin:** oldest last assignment; skip agents at capacity
- **Load-based:** fewest open tickets; tie by oldest assignment
- Guard: active · below capacity · not overdue · no candidate → stays unassigned

**Visual:** chain routing bên trái; 3 mode card bên phải; Figure 3.5 thu nhỏ ở góc.
**Nói:** "Routing decides the group. Assignment decides the person. The two are deliberately separate, so each can be configured and tested."
**Demo cue:** thanh đáy `DEMO 1 · Admin → Tickets → Auto-assign → Assign`.

---

### S8 — SLA and escalation · 0:40 + DEMO 2
**Trên slide**
- Deadline from priority: **High +8h · Medium +24h · Low +72h**
- Recalculated when priority changes
- Overdue = past deadline, still `pending` or `in_progress`
- Scheduler every 5 minutes: flag once + history + notify agent & admins
- Escalated: pinned in queue, excluded from auto-assign
- **Escalation does not change status and does not assign anyone**

**Visual:** 3 deadline chip (8h/24h/72h) + timeline; icon escalate.
**Nói:** "Escalation is visibility, not reassignment. It raises the ticket to the top and tells the right people."
**Demo cue:** `DEMO 2 · Settings → Demo tools → Create overdue → Escalate`.

---

### S9 — Knowledge that is reusable and safe · 0:30
**Trên slide**
- Article: title, rich text, group/category, published flag
- Quill editor; HTML sanitized with DOMPurify
- Drafts hidden; requesters browse FAQ with search
- Agents insert KB articles directly into replies
- Same taxonomy as tickets → knowledge and routing stay aligned

**Visual:** Figure 4.17 (KB editor) + screenshot FAQ nhỏ.
**Nói:** "Knowledge is not a separate wiki. It uses the same group and category structure as the queue."
**Script:** Part 2.2 (FAQ).

---

### S10 — HelpBot answers only when grounded · 0:40 + DEMO 3
**Trên slide**
- Retrieve: published KB + resolved tickets approved for bot use
- Redact emails/phones; **internal notes never used**
- LLM constrained to the retrieved sources; model identity never revealed
- No source → deterministic fallback, **no LLM call**
- Provider/model/key and toggles configurable at runtime; transcripts reviewable

**Visual:** pipeline 4 bước (Question → Retrieve → Redact → Answer/Fallback); 2 screenshot nhỏ từ Figure 4.6.
**Nói:** "The safe behavior is not a prompt trick. When there is no source, the model is not called at all."
**Demo cue:** `DEMO 3 · User → New ticket suggestion → HelpBot widget`.

---

### S11 — Email closes the loop · 0:40 + DEMO 4
**Trên slide**
- **Outbound:** event → in-app notification → `email_outbox` → worker every 15s → SMTP
- Retry up to 3 times; status, attempts, last error visible; manual retry
- **Inbound:** reply to `reply+<ticketId>@…` → worker every 20s
- Validate participant; strip quoted text; add public comment
- Mailpit = local SMTP test server; production = company mail server, config only

**Visual:** Figure 3.7 (2 làn outbound/inbound) full width.
**Nói:** "Email is not a second helpdesk. It is another door into the same ticket conversation."
**Demo cue:** `DEMO 4 · Settings → Email → Mailpit → Reply`.

---

### S12 — Dashboard for operations · 0:30
**Trên slide**
- KPI: Unresolved · Due today · Overdue · In progress · Unassigned · Resolved
- SLA compliance and response time
- Workload by group and by technician; top requesters
- CSAT from requester ratings
- Time filter: 7 / 30 / 90 days / all

**Visual:** Figure 4.19 full-bleed (dashboard).
**Nói:** "This is the screen a manager opens every morning: where is the backlog, who is overloaded, what is about to breach."
**Script:** Part 2.4 (dashboard).

---

### S13 — Evaluation: 100 cases, 13 suites · 0:30
**Trên slide**
- Process: ISO/IEC/IEEE 29119 + IEEE 829 documentation
- 95 API cases: Jest 29 + Supertest 7 against the live API
- 5 load levels: k6 v0.52.0, 5–100 virtual users
- SLO: errors <1% nominal, <2% stress; **p95 ≤ 200 ms at every level**
- Manual UI checks with screenshots; dataset unchanged at 54 tickets

**Visual:** 3 stat tile `100 cases` · `13 suites` · `5 load levels` + bảng nhỏ.
**Nói:** "A case passes only when every assertion and every threshold holds."
**Script:** Part 3, đoạn 1.

---

### S14 — Functional and performance results · 0:50
**Trên slide**
- **99 / 100 passed**
- 1 failed: `TC-STRESS-100` — p95 **243 ms** vs 200 ms → open incident `PERF-001`
- 0.0% errors at every level
- Throughput saturates near **475 ops/s**
- p95 **119 ms** at 50 VU
- Chart: throughput & p95 vs workers

**Visual:** Figure 4.3 (chart) bên phải; số `99/100` rất lớn bên trái; dòng failed màu đỏ.
**Nói:** "The failure is reported, not hidden. At 100 concurrent users the latency target is crossed; the availability target still holds."
**Script:** Part 3, đoạn 1.

---

### S15 — Assignment and AI results · 0:55
**Trên slide**
- Assignment (12 tickets, 3 agents):
  - Manual: `[0,0,0]`, 12 unassigned
  - Round-robin: `[4,4,4]`, σ = 0.00
  - Load-based: `[4,4,4]`, σ = 0.00
- HelpBot: 4/4 probes correct — KB, resolved ticket, off-topic, no-source
- Grounded reply 712 ms; fallback 6–17 ms (no model call)
- Category suggestion: **6/6**, median 559 ms

**Visual:** Figure 4.5 (bar chart assignment) bên trái; 4 probe card bên phải.
**Nói:** "Manual leaves the queue waiting for a human decision. Both automated modes remove the backlog and split the load evenly."
**Script:** Part 3, đoạn 2.
**Lưu ý:** nói rõ manual `[0,0,0]` là *đúng thiết kế* (không auto-assign), không phải lỗi.

---

### S16 — Limitations and future work · 0:35
**Trên slide**

| Limitations | Future work |
|---|---|
| Small synthetic dataset | Larger, stratified evaluation |
| Single instance, no production deployment | Production deployment & monitoring |
| External LLM dependency | Local/self-hosted model option |
| Fixed-hour SLA | Business-hour-aware SLA |
| Email polling (≤20s) | IMAP / provider webhooks, SPF/DKIM |
| Keyword retrieval | Embedding-based retrieval |

**Visual:** 2 cột đối xứng, không icon rườm rà.
**Nói:** "These are the boundaries of the evidence: the system is verified, but not yet deployed at enterprise scale."
**Script:** Part 3, đoạn 3.

---

### S17 — Conclusion · 0:25
**Trên slide**
- **RQ1:** a complete role-based helpdesk with routing, SLA and knowledge management
- **RQ2:** capacity-aware auto-assignment removes the manual backlog and balances load; the guard prevents overload
- **RQ3:** grounding + deterministic fallback makes the assistant safe; category suggestion 6/6
- **Takeaway:** transparent rules + source-grounded AI

**Visual:** 3 dòng RQ tick xanh + 1 dòng Takeaway trong khung.
**Nói:** "HurtDesk is a running system, verified by 100 automated cases, with the failure and its limits stated openly."
**Script:** Part 3, đoạn cuối.

---

### S18 — Thank you · 0:05
**Trên slide**
- Thank you — Questions?
- Lam Thanh An · B2205970 · lamthanhan@… (email thật)
- Template giữ logo CTU.

**Nói:** "Thank you for your attention. I am happy to answer your questions."
**Sau slide này:** chuyển sang backup slide khi hội đồng hỏi.

---

## 3. DEMO RUNBOOK

### Chuẩn bị cửa sổ (làm trước 5 phút)

| Cửa sổ | Nội dung | Ghi chú |
|---|---|---|
| 1 | PowerPoint Presenter View | Slide hiện tại + notes |
| 2 | Chrome profile **Admin** — `/admin` | Đã login `admin@company.com` |
| 3 | Chrome profile **User** — `/tickets/new` | Đã login `user@company.com`, text điền sẵn |
| 4 | Chrome profile **Mailpit** — `http://127.0.0.1:8025` | Không cần login |

> Dùng **profile riêng** cho Admin và User. Nếu login cùng một profile, token sẽ ghi đè và demo sẽ lỗi giữa buổi. Không logout trên sân khấu.

### Trước giờ G — staging dữ liệu

1. **Reset 12 ticket Example về Unassigned** để Auto-assign có việc làm:
```sql
UPDATE tickets SET assigned_to = NULL
WHERE subject ILIKE 'Example%' AND status IN ('pending','in_progress');
```
2. Kiểm tra capacity nhóm Test: cần **ít nhất 2 agent full** và **ít nhất 2 agent còn slot**.
```sql
SELECT u.id, u.full_name, u.max_open_tickets,
       count(t.id) FILTER (WHERE t.status IN ('pending','in_progress')) AS open
FROM users u
JOIN group_members gm ON gm.user_id = u.id AND gm.group_id = 16
LEFT JOIN tickets t ON t.assigned_to = u.id
GROUP BY u.id ORDER BY u.id;
```
3. **Không tạo overdue trước** — để dành bấm trong DEMO 2 (scheduler 5 phút có thể cướp mất).
4. Gửi sẵn 1 ticket notification vào Mailpit để DEMO 4 có thư mở ngay.
5. Mở sẵn đúng tab, đúng scroll position; không mở DevTools.

---

### DEMO 1 — Auto-assign & capacity (1:30)

**Cửa sổ:** Admin → `/admin`
**Điều kiện:** 12 ticket `Example*` đang Unassigned; T1 và T2 full.

| Bước | Thao tác | Nói | Giây |
|---|---|---|---|
| 1 | Gõ `Example` vào ô Search subject | "Twelve example tickets, all unassigned." | 10 |
| 2 | Bấm **Auto-assign (N)** | "Auto-assign applies the group's rule to every eligible ticket." | 20 |
| 3 | Chỉ vào cột Assigned | "Load-based picks the agent with the fewest open tickets; full agents are skipped." | 15 |
| 4 | Mở dropdown agent của 1 ticket | "T1 is at 1/1 and T2 at 3/3 — red and disabled." | 15 |
| 5 | Chọn **T3** → bấm **Apply changes (1)** | "A manual override still goes through the same capacity check on the server." | 20 |
| 6 | Chỉ badge `open/capacity` vừa cập nhật | "The badge refreshes immediately, so the next decision uses fresh data." | 10 |

**Fallback:** nếu Auto-assign báo 0 ticket, mở sẵn screenshot `A7-1` và nói tiếp; không sửa dữ liệu trên sân khấu.

---

### DEMO 2 — Overdue → Escalate → notify (1:15)

**Cửa sổ:** Admin
**Điều kiện:** chưa có ticket overdue mới; scheduler có thể chạy 5 phút/lần.

| Bước | Thao tác | Nói | Giây |
|---|---|---|---|
| 1 | `/settings` → **Demo tools** → **Create overdue tickets** | "Three overdue tickets in the Test group, no owner, not escalated." | 15 |
| 2 | Sang `/admin`, chỉ icon Escalate có badge **3** | "The badge counts overdue tickets that have not been escalated." | 10 |
| 3 | Bấm icon **Escalate** | "Escalation writes history and notifies the agent and every administrator." | 15 |
| 4 | Chỉ 3 ticket nhảy lên đầu, badge **Escalated** | "Escalated tickets are pinned to the top, whatever the sort order." | 15 |
| 5 | Mở **Inbox** | "The administrator who clicked also receives a notification." | 15 |
| 6 | Quay lại queue | "Status is unchanged and nobody was assigned — by design." | 5 |

**Fallback:** nếu badge không có số, bấm Refresh 1 lần; nếu vẫn 0, mở screenshot `A7-2`.

---

### DEMO 3 — Grounded suggestion & HelpBot (1:15)

**Cửa sổ:** User → `/tickets/new`, sau đó chat widget.
**Điều kiện:** LLM key còn quota. Nếu không, bỏ qua live, dùng Figure 4.6/4.7.

| Bước | Thao tác | Nói | Giây |
|---|---|---|---|
| 1 | Gõ subject/description đã chuẩn bị, dừng 1 giây | "When the requester pauses, the system suggests a category grounded in the knowledge base." | 15 |
| 2 | Chỉ suggestion `Network > WiFi` + lý do | "It is a hint, never applied automatically; the requester must accept or dismiss." | 10 |
| 3 | Bấm **Accept** | "The suggestion is validated against the real category catalog before it is shown." | 5 |
| 4 | Mở chat widget, hỏi "How do I reset my domain password?" | "HelpBot retrieves the published article and answers only from it." | 20 |
| 5 | Hỏi "What is the capital of France?" | "No source: it refuses and points to ticket creation." | 15 |
| 6 | Chỉ câu fallback | "This path is deterministic and returns in milliseconds without calling the model." | 10 |

**Fallback:** nếu key hết hạn/quota, chỉ screenshot Figure 4.6 + 4.7 và nói "recorded during the evaluation run". Không chờ API.

---

### DEMO 4 — Email loop (1:15)

**Cửa sổ:** Admin + Mailpit (chia đôi màn hình hoặc Alt+Tab).
**Điều kiện:** Mailpit chạy; Settings → Email đã trỏ `127.0.0.1:1025`; có sẵn 1 ticket notification trong Mailpit.

| Bước | Thao tác | Nói | Giây |
|---|---|---|---|
| 1 | `/settings/email` → **Send test email** | "The test bypasses the queue to verify SMTP configuration." | 10 |
| 2 | Sang Mailpit, mở mail test | "Mailpit receives it locally; nothing leaves the machine." | 10 |
| 3 | Mở mail notification của ticket, chỉ **Reply-To: reply+<id>** | "The reply address encodes the ticket identifier." | 15 |
| 4 | Bấm Reply, gõ "Confirmed, the issue is resolved.", Send | "The reply goes back to the same mailbox." | 15 |
| 5 | Về ticket, chờ ≤20 giây | "The inbound worker polls every 20 seconds, validates the sender, strips quoted text." | 15 |
| 6 | Comment mới xuất hiện | "The email became a public comment on the right ticket." | 10 |

**Fallback:** nếu quá 20 giây chưa thấy, nói "the worker runs on a 20-second cycle" và mở Figure 4.10/4.11; đừng đứng chờ im lặng.

---

## 4. PHƯƠNG ÁN B

| Rủi ro | Dấu hiệu | Xử lý ngay |
|---|---|---|
| LLM hết key/quota | Suggestion không hiện, chat báo lỗi | Bỏ live AI, dùng Figure 4.6/4.7; nói "recorded run" |
| Scheduler đã escalate trước | Badge Escalate = 0 | Tạo overdue mới ngay trên slide; nếu vẫn 0, dùng screenshot |
| Auto-assign 0 ticket | Toast "No ticket was assigned" | Kiểm tra đã reset Example chưa; fallback screenshot |
| Mail worker chậm | Mail chưa tới sau 10s | Giải thích 15s cycle, chuyển sang Mailpit đã có mail cũ |
| API/Vite chết | Trang trắng, lỗi mạng | Mở `A7` screenshots, tiếp tục bài nói; không restart trước hội đồng |
| Sai profile browser | Bị đá về login | Chuyển sang cửa sổ profile còn login; không logout |
| Máy chiếu 1280×720 | Slide bị cắt | Test trước; browser zoom 100%, font ≥16pt |
| Alt+Tab sai cửa sổ | Hội đồng thấy desktop | Dùng đúng thứ tự cửa sổ đã xếp; Presenter View ở cửa sổ 1 |

---

## 5. BACKUP SLIDES (sau slide 18, không trình bày)

| Mã | Nội dung | Dùng khi hỏi |
|---|---|---|
| A1 | RBAC matrix đầy đủ (Table 3.6) | "Permissions chi tiết thế nào?" |
| A2 | ERD core schema (Figure 3.3) | "Dữ liệu thiết kế ra sao?" |
| A3 | Assignment equations + decision flow (Figure 3.5) | "Công thức round-robin/load-based?" |
| A4 | Email outbound/inbound + logs (Figure 3.7, 4.9–4.11) | "Làm sao biết mail gửi thành công?" |
| A5 | Test register 13 suite | "100 case gồm những gì?" |
| A6 | Deployment & ops: port, service, seed accounts | "Chạy thử thế nào?" |
| A7 | Demo fallback screenshots (queue, escalate, chatbot, Mailpit) | "Live demo lỗi" |\n| A8 | Category suggestion — recorded run (Figure 4.7) | "Cho xem gợi ý category" |

> A7 là bắt buộc. Mỗi demo có 1 ảnh full-HD, khoanh đỏ đúng chỗ, để thay thế trong 1 click.

---

## 6. THIẾT KẾ & BUILD

### Nguyên tắc visual
- Giữ nguyên master CTU (nền xanh, logo, footer). Không tự vẽ theme mới.
- Màu nhấn: xanh template; đỏ `C00000` cho failed/full; xanh lá `70AD47` cho pass/free.
- Mỗi slide có tag section nhỏ góc trên: `01 PROBLEM`, `02 DESIGN`, `03 EVALUATION`, `04 DEMO`.
- Số liệu quan trọng phóng to (99/100, σ=0.00, 243 ms); chữ giải thích nhỏ hơn.
- Screenshot: crop 16:9, viền 1px, khoanh đỏ đúng vùng đang nói, callout ①②③.
- Không dùng transition/animation; tránh PowerPoint lag khi trình chiếu.

### Layout map
| Slide | Layout template |
|---|---|
| 1 | `Title Slide` |
| 2–3, 5–10, 12–17 | `Title Only` + text box tự đặt |
| 4, 6, 7, 11 | `Title Only` + ảnh figure |
| 18 | `Title Slide` hoặc `Blank White` + logo |

### Tài nguyên
- Ảnh có sẵn trong luận văn: Figure 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.13–4.19 (đã có 34 PNG trong `word/media`).
- Screenshot cần chụp lại theo UI hiện tại (4 ảnh): agent dropdown full, queue escalated pinned + inbox, Mailpit + outbox, dashboard.
- Không dùng ảnh AI-generated cho UI; mọi ảnh phải là hệ thống thật.

### Các bước build
1. Extract figure từ `.docx` sang `assets/`, đặt tên theo số figure.
2. Chụp 4 screenshot live ở 1440×900, crop 16:9.
3. Dựng 18 slide + 7 backup bằng `python-pptx`, giữ master template.
4. Nhúng speaker notes: câu nói tiếng Anh (3–5 câu/slide) + 1 dòng tiếng Việt nhắc ý + demo steps.
5. Xuất **cue card 1 trang A4**: `Slide → việc cần bấm → thời gian`; in để cạnh laptop.
6. Rehearse 3 lần bấm giờ; cắt từ đầu, không cắt phần kết.

### Deliverables
- `BC_LV_B2205970_defense.pptx` (18 + 7 slide, có notes).
- `PPT_CUE_CARD.md` / PDF 1 trang.
- `assets/` ảnh đã crop.
- `DEFENSE_REPORT.md` bản rút gọn khớp 18 slide (script nói).

---

## 7. CHECKLIST TRƯỚC NGÀY DEMO

- [ ] PostgreSQL 16 cổng 5433 chạy; API 3000; Vite 5173; Mailpit 1025/8025.
- [ ] Đăng nhập sẵn 3 profile: admin, user, Mailpit.
- [ ] Reset 12 ticket `Example*` về Unassigned.
- [ ] Xác nhận ≥2 agent Test full, ≥2 agent còn slot.
- [ ] Gửi sẵn 1 notification vào Mailpit.
- [ ] Settings → Email đúng SMTP `127.0.0.1:1025`; bấm Send test thử 1 lần.
- [ ] LLM key còn hạn (kiểm tra bằng 1 câu chat); nếu không, chuẩn bị Figure 4.6/4.7.
- [ ] Mở sẵn A7 screenshots trong PowerPoint (backup).
- [ ] Test máy chiếu 1280×720 và 1920×1080.
- [ ] Tắt notification Windows, Teams, Zalo, email.
- [ ] Sạc laptop + adapter HDMI; tắt sleep.
- [ ] In cue card; để sẵn nước.

---

## 8. NHỮNG ĐIỂM DỄ BỊ HỎI — TRẢ LỜI NGẮN

| Câu hỏi | Trả lời |
|---|---|
| Vì sao manual `[0,0,0]`? | Manual không tự gán — đúng thiết kế. Bài toán RQ2 là so sánh auto với việc chờ admin quyết định. |
| Vì sao 1 case fail? | TC-STRESS-100 vượt p95 200ms (243ms) ở 100 VU; ghi nhận PERF-001, không giấu. Availability vẫn 0% lỗi. |
| Escalation có gán agent không? | Không. Chỉ gắn cờ, ghi history, notify; assignment là cơ chế riêng. |
| Sao không gửi mail ngay? | Để thao tác không bị chặn bởi SMTP; có outbox, retry, log. |
| Mailpit để làm gì? | SMTP server nội bộ giả lập để test; production đổi cấu hình sang mail server công ty. |
| PostgreSQL version? | Trả lời theo môi trường luận văn; slide không ghi version để tránh lệch máy demo. |
| Dataset bao nhiêu? | 54 ticket, 26 agent, 31 requester, 27 CSAT; giữ nguyên trước/sau test. |
| HelpBot có bịa không? | No-source guard chặn trước khi gọi model; internal notes không bao giờ được dùng. |
| Sao không dùng embedding? | Keyword scoring đủ cho dataset nhỏ; embedding là future work. |
| SAST/security? | JWT + bcrypt, role middleware, DOMPurify, parameterized SQL; chưa có pentest — limitation. |

---

## 9. VIỆC CẦN CHỐT

1. Hội đồng cho **15 hay 20 phút**? Plan đang là 16:05; nếu 15 thì dùng bản cắt 14:30.
2. Slide **tiếng Anh hoàn toàn** (mặc định) hay chèn ghi chú tiếng Việt trên slide?
3. Có **LLM key** cho buổi demo không? Nếu không, DEMO 3 chuyển sang screenshot.
4. Duyệt plan → dựng `BC_LV_B2205970_defense.pptx` + cue card.





