-- ============================================
-- Migration 028: internal mail CC/BCC
-- ============================================

ALTER TABLE notifications
  ADD COLUMN cc_ids  INT[] NOT NULL DEFAULT '{}',
  ADD COLUMN bcc_ids INT[] NOT NULL DEFAULT '{}';
