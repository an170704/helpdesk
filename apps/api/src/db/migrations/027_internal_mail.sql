-- ============================================
-- Migration 027: internal mail (Proton-style)
-- notifications becomes the per-recipient mail store
-- ============================================

ALTER TABLE notifications
  ADD COLUMN sender_id     INT REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN subject       VARCHAR(255),
  ADD COLUMN folder        VARCHAR(20) NOT NULL DEFAULT 'inbox'
                           CHECK (folder IN ('inbox', 'sent', 'archive', 'spam', 'trash')),
  ADD COLUMN is_starred    BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN thread_id     INT REFERENCES notifications(id) ON DELETE SET NULL,
  ADD COLUMN in_reply_to   INT REFERENCES notifications(id) ON DELETE SET NULL,
  ADD COLUMN recipient_ids INT[] NOT NULL DEFAULT '{}';

-- Backfill subjects for existing ticket/system messages
UPDATE notifications n
SET subject = t.subject
FROM tickets t
WHERE t.id = n.ticket_id AND n.subject IS NULL;

UPDATE notifications
SET subject = initcap(replace(type, '_', ' '))
WHERE subject IS NULL;

CREATE INDEX idx_notifications_folder ON notifications (user_id, folder, created_at DESC, id DESC);
CREATE INDEX idx_notifications_starred ON notifications (user_id, is_starred);
CREATE INDEX idx_notifications_thread ON notifications (thread_id);
