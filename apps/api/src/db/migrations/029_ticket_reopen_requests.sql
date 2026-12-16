-- ============================================
-- Migration 029: ticket reopen requests
-- ============================================

CREATE TABLE IF NOT EXISTS ticket_reopen_requests (
  id           SERIAL PRIMARY KEY,
  ticket_id    INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  requested_by INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at  TIMESTAMPTZ,
  resolved_by  INT REFERENCES users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_reopen_requests_pending
  ON ticket_reopen_requests(ticket_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_reopen_requests_ticket
  ON ticket_reopen_requests(ticket_id);
