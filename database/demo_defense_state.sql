-- HurtDesk defense demo state for the single end-to-end ticket flow in DEMO.md.
-- Run in pgAdmin Query Tool on database helpdesk, or:
--   psql -U postgres -d helpdesk -f database/demo_defense_state.sql
--
-- Hardware group has exactly two agents:
--   Minh Nguyen (tech1@company.com): oldest last_assigned_at and one free slot
--   Hoang Thi Mai (tech4@company.com): zero open tickets, newer last_assigned_at
--
-- Group mode starts as manual so a new requester ticket stays unassigned until
-- the admin switches it to round-robin and clicks Auto-assign.

BEGIN;

-- 1. Remove previous workflow test tickets and old Test-group demo tickets.
DELETE FROM tickets
WHERE subject ILIKE 'Mouse is not working%'
   OR subject ILIKE 'Example %'
   OR subject ILIKE 'Overdue demo %';

-- 2. Keep only Minh Nguyen and Hoang Thi Mai in the Hardware group.
DELETE FROM group_members
WHERE group_id = (SELECT id FROM groups WHERE lower(name) = 'hardware');

INSERT INTO group_members (group_id, user_id)
SELECT g.id, u.id
FROM groups g
JOIN users u ON lower(u.email) IN ('tech1@company.com', 'tech4@company.com')
WHERE lower(g.name) = 'hardware';

-- 3. Hardware starts in manual mode for ticket creation.
UPDATE groups
SET assignment_mode = 'manual'
WHERE lower(name) = 'hardware';

-- 4. Agent A (Minh Nguyen): near capacity, oldest last assigned time.
UPDATE users u
SET max_open_tickets = (
      SELECT count(*)::int + 1
      FROM tickets t
      WHERE t.assigned_to = u.id
        AND t.status IN ('pending', 'in_progress')
    ),
    last_assigned_at = now() - interval '3 days',
    title = 'Tech1 - oldest last assigned (near capacity)'
WHERE lower(u.email) = 'tech1@company.com';

-- 5. Agent B (Hoang Thi Mai): no open tickets, newer last assigned time.
UPDATE tickets
SET status = 'closed',
    closed_at = COALESCE(closed_at, now()),
    resolved_at = COALESCE(resolved_at, now())
WHERE assigned_to = (SELECT id FROM users WHERE lower(email) = 'tech4@company.com')
  AND status IN ('pending', 'in_progress');

UPDATE users
SET max_open_tickets = 5,
    last_assigned_at = now() - interval '1 hour',
    title = 'Tech4 - idle (0 open tickets)'
WHERE lower(email) = 'tech4@company.com';

COMMIT;

-- 6. PgAdmin views used during the demo.
DROP VIEW IF EXISTS last_assignment;
CREATE VIEW last_assignment AS
SELECT u.full_name AS agent,
       u.title,
       u.max_open_tickets AS capacity,
       count(t.id) FILTER (
         WHERE t.status IN ('pending', 'in_progress')
       )::int AS open,
       u.last_assigned_at
FROM group_members gm
JOIN groups g ON g.id = gm.group_id AND lower(g.name) = 'hardware'
JOIN users u ON u.id = gm.user_id
LEFT JOIN tickets t ON t.assigned_to = u.id
GROUP BY u.id
ORDER BY u.last_assigned_at ASC NULLS FIRST, u.id;

DROP VIEW IF EXISTS helpbot_sources;
CREATE VIEW helpbot_sources AS
SELECT 'KB article' AS source, id, title AS name
FROM kb_articles
WHERE is_published = TRUE
UNION ALL
SELECT 'Resolved ticket', id, subject
FROM tickets
WHERE bot_usable = TRUE
  AND status IN ('resolved', 'closed')
ORDER BY source, id;
