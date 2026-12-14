-- HurtDesk defense demo state.
-- This is a demo fixture, not a production migration.
-- It prepares the Test group for the round-robin and load-based parts
-- described in DEMO.md. Run it before the defense demo.
--
-- Round-robin: T4 is the oldest, so T4 gets the first auto-assigned ticket.
-- Load-based: after rerunning this fixture, T4 still starts first; later T1
-- and T3 tie at the same open count, and T1 wins because its last_assigned_at
-- is older. T1 has capacity 2, T3 has capacity 3.
--
-- For the load-based pass, rerun this fixture and then set the Test group:
--   UPDATE groups SET assignment_mode = 'load_based' WHERE id = 16;

BEGIN;

-- 1. Test group starts in round-robin mode.
UPDATE groups
SET assignment_mode = 'round_robin'
WHERE id = 16;

-- 2. Agent capacities:
--    T1 = 2, T3 = 3, the other Test agents = 3.
UPDATE users
SET max_open_tickets = CASE id
  WHEN 68 THEN 2
  ELSE 3
END
WHERE id IN (68, 69, 70, 71, 72, 78);

-- 2b. Clear earlier Test-group demo tickets (Overdue demo, old load-based
--     test) so every Test agent starts with zero open tickets.
DELETE FROM tickets
WHERE group_id = 16
  AND subject NOT ILIKE 'Example %';

-- 2c. The old VPN sample ticket belongs to Network, not to the auto-assign
--     demo. Assign it so the Auto-assign counter only covers Example tickets.
UPDATE tickets
SET assigned_to = (
  SELECT u.id
  FROM group_members gm
  JOIN users u ON u.id = gm.user_id
  WHERE gm.group_id = 1
    AND u.role = 'technician'
    AND u.is_active = TRUE
  ORDER BY u.id
  LIMIT 1
)
WHERE id = 42
  AND assigned_to IS NULL;

-- 3. Round-robin order:
--    T4 is the oldest, followed by T1, T2, T3, T5, T6.
UPDATE users
SET last_assigned_at = now() - (CASE id
  WHEN 71 THEN interval '6 hours'  -- T4
  WHEN 68 THEN interval '5 hours'  -- T1
  WHEN 69 THEN interval '4 hours'  -- T2
  WHEN 70 THEN interval '3 hours'  -- T3
  WHEN 72 THEN interval '2 hours'  -- T5
  WHEN 78 THEN interval '1 hour'   -- T6
END)
WHERE id IN (68, 69, 70, 71, 72, 78);

-- 4. Example tickets start unassigned and due in two days.
UPDATE tickets
SET assigned_to = NULL,
    group_id = 16,
    category_id = NULL,
    status = 'pending',
    priority = 'medium',
    resolution = NULL,
    bot_usable = FALSE,
    escalated_at = NULL,
    reopen_count = 0,
    due_at = now() + interval '2 days',
    resolved_at = NULL,
    closed_at = NULL,
    updated_at = now()
WHERE group_id = 16
  AND subject ILIKE 'Example %';

-- 5. The keyboard ticket used in the Agent demo.
-- Clear previous demo conversations so C3 starts from a clean ticket.
DELETE FROM ticket_comments WHERE ticket_id = 62;
DELETE FROM ticket_history WHERE ticket_id = 62;
DELETE FROM ticket_feedback WHERE ticket_id = 62;
DELETE FROM ticket_attachments WHERE ticket_id = 62;

UPDATE tickets
SET status = 'in_progress',
    assigned_to = 5,
    group_id = 2,
    category_id = 18,
    resolution = NULL,
    bot_usable = FALSE,
    escalated_at = NULL,
    resolved_at = NULL,
    closed_at = NULL,
    due_at = now() + interval '2 days',
    updated_at = now()
WHERE id = 62;

INSERT INTO ticket_history (ticket_id, actor_id, action, from_status, to_status, note, created_at)
VALUES
  (62, 2, 'created', NULL, 'pending', NULL, now() - interval '2 days'),
  (62, 1, 'assigned', NULL, NULL, 'assigned to Minh Nguyen', now() - interval '2 days' + interval '1 hour'),
  (62, 5, 'status_changed', 'pending', 'in_progress', NULL, now() - interval '1 day');

-- 6. Remove a temporary test ticket from earlier runs, if it exists.
DELETE FROM tickets
WHERE subject = 'Bluetooth headset crackles during Teams calls';

COMMIT;

-- 7. PgAdmin views used during the demo.
CREATE OR REPLACE VIEW last_assignment AS
SELECT u.full_name AS agent,
       u.max_open_tickets AS capacity,
       count(t.id) FILTER (
         WHERE t.status IN ('pending', 'in_progress')
       ) AS open,
       u.last_assigned_at
FROM users u
LEFT JOIN tickets t ON t.assigned_to = u.id
WHERE u.id IN (68, 69, 70, 71, 72, 78)
GROUP BY u.id
ORDER BY u.last_assigned_at, u.id;

CREATE OR REPLACE VIEW assignment_order AS
SELECT t.id,
       t.subject,
       u.full_name AS agent,
       t.updated_at
FROM tickets t
JOIN users u ON u.id = t.assigned_to
WHERE t.subject ILIKE 'Example%'
ORDER BY t.updated_at, t.id;

CREATE OR REPLACE VIEW helpbot_sources AS
SELECT 'KB article' AS source, id, title AS name
FROM kb_articles
WHERE is_published = TRUE
UNION ALL
SELECT 'Resolved ticket', id, subject
FROM tickets
WHERE bot_usable = TRUE
  AND status IN ('resolved', 'closed')
ORDER BY source, id;
