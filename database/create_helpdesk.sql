-- ============================================================
-- HurtDesk - create database and schema (PostgreSQL)
--
-- Cach dung voi psql:
--   psql -U postgres -f create_helpdesk.sql
--
-- Neu dung pgAdmin:
--   1. Tao database ten "helpdesk"
--   2. Mo Query Tool tren database "helpdesk"
--   3. Bo qua 2 dong CREATE DATABASE va \connect, chay phan con lai
-- ============================================================

CREATE DATABASE helpdesk WITH ENCODING 'UTF8' TEMPLATE template0;
\connect helpdesk

SET client_encoding = 'UTF8';
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- Helpdesk - Schema
-- ============================================

-- 1. USERS
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(20),
  avatar_url    VARCHAR(255),
  address       VARCHAR(255),
  role          VARCHAR(10) NOT NULL DEFAULT 'user'
                CHECK (role IN ('user','technician','admin')),
  title         VARCHAR(100),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. SUPPORT GROUPS
CREATE TABLE groups (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. CATEGORIES (owned by a group; hierarchical: parent_id -> subcategories)
CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  parent_id   INT REFERENCES categories(id),
  group_id    INT REFERENCES groups(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX categories_group_name_key
  ON categories (group_id, name)
  WHERE group_id IS NOT NULL;

-- 4. GROUP MEMBERS (many-to-many)
CREATE TABLE group_members (
  group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, user_id)
);

-- 5. TICKET
CREATE TABLE tickets (
  id            SERIAL PRIMARY KEY,
  subject       VARCHAR(255) NOT NULL,
  description   TEXT NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','in_progress','resolved','closed')),
  priority      VARCHAR(10) NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low','medium','high')),
  category_id   INT REFERENCES categories(id),
  confidence    REAL,
  created_by    INT NOT NULL REFERENCES users(id),
  assigned_to   INT REFERENCES users(id),
  group_id      INT REFERENCES groups(id),
  resolution    TEXT,
  bot_usable    BOOLEAN NOT NULL DEFAULT FALSE,
  escalated_at  TIMESTAMPTZ,
  reopen_count  INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at   TIMESTAMPTZ,
  closed_at     TIMESTAMPTZ,
  due_at        TIMESTAMPTZ
);

CREATE INDEX idx_tickets_status     ON tickets(status);
CREATE INDEX idx_tickets_created_by ON tickets(created_by);
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to);
CREATE INDEX idx_tickets_group_id   ON tickets(group_id);
CREATE INDEX idx_tickets_due_at     ON tickets(due_at);
CREATE INDEX idx_tickets_bot_usable ON tickets(bot_usable) WHERE bot_usable = TRUE;
CREATE INDEX idx_tickets_escalated_at ON tickets(escalated_at) WHERE escalated_at IS NOT NULL;

-- 6. TICKET COMMENTS
CREATE TABLE ticket_comments (
  id          SERIAL PRIMARY KEY,
  ticket_id   INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_id   INT NOT NULL REFERENCES users(id),
  body        TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_ticket ON ticket_comments(ticket_id);

-- 7. TICKET HISTORY
CREATE TABLE ticket_history (
  id          SERIAL PRIMARY KEY,
  ticket_id   INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id    INT REFERENCES users(id),
  action      VARCHAR(50) NOT NULL,
  from_status VARCHAR(20),
  to_status   VARCHAR(20),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. KNOWLEDGE BASE
CREATE TABLE kb_articles (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  content      TEXT NOT NULL,
  category_id  INT REFERENCES categories(id),
  author_id    INT REFERENCES users(id),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. TICKET ATTACHMENTS
CREATE TABLE ticket_attachments (
  id          SERIAL PRIMARY KEY,
  ticket_id   INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  comment_id  INT REFERENCES ticket_comments(id) ON DELETE CASCADE,
  file_name   VARCHAR(255) NOT NULL,
  file_url    VARCHAR(500) NOT NULL,
  uploaded_by INT REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_attachments_ticket ON ticket_attachments(ticket_id);

-- 10. NOTIFICATIONS
CREATE TABLE notifications (
  id            SERIAL PRIMARY KEY,
  user_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          VARCHAR(30) NOT NULL,
  ticket_id     INT REFERENCES tickets(id) ON DELETE CASCADE,
  message       TEXT NOT NULL,
  is_read       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  sender_id     INT REFERENCES users(id) ON DELETE SET NULL,
  subject       VARCHAR(255),
  folder        VARCHAR(20) NOT NULL DEFAULT 'inbox'
                CHECK (folder IN ('inbox', 'sent', 'archive', 'spam', 'trash')),
  is_starred    BOOLEAN NOT NULL DEFAULT FALSE,
  thread_id     INT REFERENCES notifications(id) ON DELETE SET NULL,
  in_reply_to   INT REFERENCES notifications(id) ON DELETE SET NULL,
  recipient_ids INT[] NOT NULL DEFAULT '{}',
  cc_ids        INT[] NOT NULL DEFAULT '{}',
  bcc_ids       INT[] NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_folder ON notifications (user_id, folder, created_at DESC, id DESC);
CREATE INDEX idx_notifications_starred ON notifications (user_id, is_starred);
CREATE INDEX idx_notifications_thread ON notifications (thread_id);

-- 11. SETTINGS (key-value app configuration, e.g. chatbot API key)
CREATE TABLE settings (
  key        VARCHAR(50) PRIMARY KEY,
  value      TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. CUSTOMER SATISFACTION (one rating per ticket)
CREATE TABLE ticket_feedback (
  id         SERIAL PRIMARY KEY,
  ticket_id  INT NOT NULL UNIQUE REFERENCES tickets(id) ON DELETE CASCADE,
  rating     VARCHAR(10) NOT NULL CHECK (rating IN ('positive','neutral','negative')),
  comment    TEXT,
  created_by INT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. HELP_BOT CHAT TRANSCRIPTS
CREATE TABLE chat_messages (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id VARCHAR(64) NOT NULL,
  role       VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
  content    TEXT NOT NULL,
  model      VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_chat_messages_session ON chat_messages(session_id, created_at, id);
CREATE INDEX idx_chat_messages_user ON chat_messages(user_id, created_at DESC);

-- 14. ADMIN GUIDANCE DOCUMENTS FOR HELP_BOT
CREATE TABLE chatbot_documents (
  id          SERIAL PRIMARY KEY,
  filename    VARCHAR(255) NOT NULL,
  content     TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_chatbot_documents_active ON chatbot_documents (is_active);

-- 15. OUTBOUND EMAIL QUEUE/LOG
CREATE TABLE email_outbox (
  id              SERIAL PRIMARY KEY,
  notification_id INT REFERENCES notifications(id) ON DELETE SET NULL,
  ticket_id       INT REFERENCES tickets(id) ON DELETE SET NULL,
  to_email        VARCHAR(255) NOT NULL,
  subject         VARCHAR(255) NOT NULL,
  html            TEXT NOT NULL,
  text_body       TEXT,
  reply_to        VARCHAR(255),
  message_id      VARCHAR(255) NOT NULL UNIQUE,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'sent', 'failed')),
  attempts        INT NOT NULL DEFAULT 0,
  last_error      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at         TIMESTAMPTZ
);

CREATE INDEX idx_email_outbox_status ON email_outbox (status, created_at);
CREATE INDEX idx_email_outbox_ticket ON email_outbox (ticket_id);

-- 16. INBOUND EMAIL LOG (reply-by-email)
CREATE TABLE email_inbound (
  id            SERIAL PRIMARY KEY,
  external_id   VARCHAR(255) NOT NULL UNIQUE,
  message_id    VARCHAR(255),
  from_email    VARCHAR(255) NOT NULL,
  subject       VARCHAR(500),
  ticket_id     INT REFERENCES tickets(id) ON DELETE SET NULL,
  comment_id    INT REFERENCES ticket_comments(id) ON DELETE SET NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'processed'
                CHECK (status IN ('processed', 'rejected', 'ignored')),
  reason        TEXT,
  body          TEXT,
  received_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_email_inbound_ticket ON email_inbound (ticket_id);
CREATE INDEX idx_email_inbound_created ON email_inbound (created_at DESC, id DESC);


-- ============================================================
-- Cac cot bo sung tu cac migration ve sau
-- (schema.sql la ban gop, chi thieu cac cot duoi day)
-- ============================================================

ALTER TABLE kb_articles
  ADD COLUMN IF NOT EXISTS group_id INT REFERENCES groups(id);

ALTER TABLE groups
  ADD COLUMN IF NOT EXISTS business_hours JSONB;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS max_open_tickets INT
  CHECK (max_open_tickets IS NULL OR max_open_tickets >= 0);

ALTER TABLE groups
  ADD COLUMN IF NOT EXISTS assignment_mode VARCHAR(20) NOT NULL DEFAULT 'manual'
  CHECK (assignment_mode IN ('manual', 'round_robin', 'load_based'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_assigned_at TIMESTAMPTZ;
