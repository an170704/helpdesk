-- ============================================
-- Migration 025: outbound email queue/log
-- ============================================

CREATE TABLE email_outbox (
  id              SERIAL PRIMARY KEY,
  notification_id INT REFERENCES notifications(id) ON DELETE SET NULL,
  ticket_id       INT REFERENCES tickets(id) ON DELETE SET NULL,
  to_email        VARCHAR(255) NOT NULL,
  subject         VARCHAR(255) NOT NULL,
  html            TEXT NOT NULL,
  text_body       TEXT,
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
