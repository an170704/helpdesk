-- ============================================
-- Migration 024: admin guidance documents for HelpBot
-- ============================================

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
