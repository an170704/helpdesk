-- HurtDesk defense demo state for the single end-to-end ticket flow in DEMO.md.
-- Run in pgAdmin Query Tool on database helpdesk, or:
--   psql -U postgres -d helpdesk -f database/demo_defense_state.sql
--
-- Hardware group has exactly two agents:
--   Minh Nguyen (tech1@company.com): oldest last_assigned_at and one free slot
--   Hoang Thi Mai (tech4@company.com): zero open tickets, newer last_assigned_at
--
-- Group mode starts as round-robin. New tickets stay unassigned until the admin
-- clicks Auto-assign; the demo then unassigns and switches the group to load-based.

BEGIN;

-- 1. Remove previous workflow test tickets and old Test-group demo tickets.
DELETE FROM tickets
WHERE subject ILIKE '%mouse is not working%'
   OR subject ILIKE 'Example %'
   OR subject ILIKE 'Overdue demo %';

-- 1b. Spread ticket creators so Top requesters has a natural, uneven ranking.
WITH ranked_tickets AS (
  SELECT id, row_number() OVER (ORDER BY id) AS rn
  FROM tickets
),
other_requesters AS (
  SELECT id, row_number() OVER (ORDER BY id) AS rn
  FROM users
  WHERE role = 'user'
    AND lower(email) NOT IN (
      'user16@company.com',
      'ngoc.do@company.com',
      'user10@company.com',
      'user9@company.com',
      'hoa.hoang@company.com',
      'yen.duong@company.com'
    )
)
UPDATE tickets t
SET created_by = CASE
  WHEN rt.rn <= 9 THEN (SELECT id FROM users WHERE lower(email) = 'user16@company.com')
  WHEN rt.rn <= 16 THEN (SELECT id FROM users WHERE lower(email) = 'ngoc.do@company.com')
  WHEN rt.rn <= 22 THEN (SELECT id FROM users WHERE lower(email) = 'user10@company.com')
  WHEN rt.rn <= 27 THEN (SELECT id FROM users WHERE lower(email) = 'user9@company.com')
  WHEN rt.rn <= 31 THEN (SELECT id FROM users WHERE lower(email) = 'hoa.hoang@company.com')
  WHEN rt.rn <= 34 THEN (SELECT id FROM users WHERE lower(email) = 'yen.duong@company.com')
  ELSE (
    SELECT o.id
    FROM other_requesters o
    WHERE o.rn = ((rt.rn - 35) % (SELECT count(*) FROM other_requesters)) + 1
  )
END
FROM ranked_tickets rt
WHERE t.id = rt.id;

-- 2. Keep only Minh Nguyen and Hoang Thi Mai in the Hardware group.
DELETE FROM group_members
WHERE group_id = (SELECT id FROM groups WHERE lower(name) = 'hardware');

INSERT INTO group_members (group_id, user_id)
SELECT g.id, u.id
FROM groups g
JOIN users u ON lower(u.email) IN ('tech1@company.com', 'tech4@company.com')
WHERE lower(g.name) = 'hardware';

-- 3. Hardware starts in round-robin mode for the first Auto-assign.
UPDATE groups
SET assignment_mode = 'round_robin'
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
    title = 'Tech1'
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
    title = 'Tech4'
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
