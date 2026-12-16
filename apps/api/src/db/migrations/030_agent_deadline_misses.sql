-- ============================================
-- Migration 030: agent deadline misses
-- ============================================

CREATE TABLE IF NOT EXISTS agent_deadline_misses (
  id        SERIAL PRIMARY KEY,
  ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  agent_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  due_at    TIMESTAMPTZ NOT NULL,
  missed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (ticket_id, agent_id, due_at)
);

CREATE INDEX IF NOT EXISTS idx_deadline_misses_agent ON agent_deadline_misses(agent_id);
CREATE INDEX IF NOT EXISTS idx_deadline_misses_ticket ON agent_deadline_misses(ticket_id);
CREATE INDEX IF NOT EXISTS idx_deadline_misses_missed ON agent_deadline_misses(missed_at DESC, id DESC);
