-- ============================================
-- Migration 026: reply-by-email (inbound log)
-- ============================================

ALTER TABLE email_outbox ADD COLUMN reply_to VARCHAR(255);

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
