const pool = require('../../config/db');

function lastMonthLabels(count) {
  const months = [];
  const now = new Date();

  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}


function monthLabelsSince(startDate) {
  const months = [];
  const now = new Date();
  let cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 1);

  for (; cursor <= end && months.length < 12; cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)) {
    months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
  }
  return months.length ? months : lastMonthLabels(1);
}

const RANGE_DAYS = new Set(['7', '30', '90']);

async function getStats({ range = 'all' } = {}) {
  const rangeDays = RANGE_DAYS.has(String(range)) ? Number(range) : null;

  const ticketRange = (alias) =>
    rangeDays ? `${alias}.created_at >= now() - interval '${rangeDays} days'` : 'TRUE';
  const feedbackRange = rangeDays ? `created_at >= now() - interval '${rangeDays} days'` : 'TRUE';
  const rangeStart = rangeDays ? new Date(Date.now() - rangeDays * 86400000) : null;

  const [
    summaryResult,
    statusResult,
    categoryResult,
    groupResult,
    priorityResult,
    monthResult,
    techResult,
    requesterResult,
    firstResponseResult,
    slaResult,
    csatResult,
    unresolvedCategoryResult,
    overdueListResult,
  ] = await Promise.all([
    pool.query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE status IN ('pending','in_progress'))::int AS unresolved,
              count(*) FILTER (WHERE status = 'in_progress')::int AS open,
              count(*) FILTER (WHERE assigned_to IS NULL AND status IN ('pending','in_progress'))::int AS unassigned,
              count(*) FILTER (WHERE due_at::date = CURRENT_DATE AND status NOT IN ('resolved','closed'))::int AS due_today,
              count(*) FILTER (WHERE due_at < now() AND status NOT IN ('resolved','closed'))::int AS overdue,
              count(*) FILTER (WHERE status = 'resolved')::int AS resolved,
              count(*) FILTER (WHERE status = 'closed')::int AS closed,
              round(avg(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600)
                    FILTER (WHERE resolved_at IS NOT NULL))::int AS avg_resolution_hours
       FROM tickets
       WHERE ${ticketRange('tickets')}`
    ),
    pool.query(`SELECT status, count(*)::int AS count FROM tickets WHERE ${ticketRange('tickets')} GROUP BY status`),
    pool.query(
      `SELECT COALESCE(p.name, c.name, 'Unclassified') AS name, count(*)::int AS count
       FROM tickets t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN categories p ON p.id = c.parent_id
       WHERE ${ticketRange('t')}
       GROUP BY 1 ORDER BY 2 DESC`
    ),
    pool.query(
      `SELECT COALESCE(g.name, 'No group') AS name, count(*)::int AS count
       FROM tickets t
       LEFT JOIN groups g ON g.id = t.group_id
       WHERE ${ticketRange('t')}
       GROUP BY 1 ORDER BY 2 DESC`
    ),
    pool.query(`SELECT priority, count(*)::int AS count FROM tickets WHERE ${ticketRange('tickets')} GROUP BY priority`),
    pool.query(
      `SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month,
              count(*) FILTER (WHERE status = 'pending')::int AS pending,
              count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
              count(*) FILTER (WHERE status = 'resolved')::int AS resolved,
              count(*) FILTER (WHERE status = 'closed')::int AS closed
       FROM tickets
       WHERE created_at >= date_trunc('month', now()) - interval '5 months' AND ${ticketRange('tickets')}
       GROUP BY 1 ORDER BY 1`
    ),
    pool.query(
      `SELECT u.full_name AS name, count(*)::int AS count
       FROM tickets t JOIN users u ON u.id = t.assigned_to
       WHERE ${ticketRange('t')}
       GROUP BY 1 ORDER BY 2 DESC`
    ),
    pool.query(
      `SELECT u.id, u.full_name AS name, count(*)::int AS count
       FROM tickets t JOIN users u ON u.id = t.created_by
       WHERE ${ticketRange('t')}
       GROUP BY u.id, u.full_name
       ORDER BY count DESC, u.full_name ASC
       LIMIT 6`
    ),
    pool.query(
      `SELECT round(avg(EXTRACT(EPOCH FROM (first_start - created_at)) / 3600)::numeric, 1)
                AS avg_first_response_hours
       FROM (
         SELECT t.id, t.created_at, min(h.created_at) AS first_start
         FROM tickets t
         JOIN ticket_history h
           ON h.ticket_id = t.id AND h.action = 'status_changed' AND h.to_status = 'in_progress'
         WHERE ${ticketRange('t')}
         GROUP BY t.id
       ) first`
    ),
    pool.query(
      `SELECT round(100.0 * count(*) FILTER (WHERE completed_at <= due_at) / NULLIF(count(*), 0))::int
                AS sla_percent
       FROM (
         SELECT COALESCE(closed_at, resolved_at) AS completed_at, due_at
         FROM tickets
         WHERE status IN ('resolved','closed')
           AND due_at IS NOT NULL
           AND COALESCE(closed_at, resolved_at) IS NOT NULL
           AND ${ticketRange('tickets')}
       ) done`
    ),
    pool.query(`SELECT rating, count(*)::int AS count FROM ticket_feedback WHERE ${feedbackRange} GROUP BY rating`),
    pool.query(
      `SELECT COALESCE(p.name, c.name, 'Unclassified') AS name, count(*)::int AS count
       FROM tickets t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN categories p ON p.id = c.parent_id
       WHERE t.status IN ('pending','in_progress') AND ${ticketRange('t')}
       GROUP BY 1 ORDER BY 2 DESC`
    ),
    pool.query(
      `SELECT t.id, t.subject, t.due_at, u.full_name AS assignee,
              floor(EXTRACT(EPOCH FROM (now() - t.due_at)) / 86400)::int AS days_overdue
       FROM tickets t
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE t.due_at < now() AND t.status NOT IN ('resolved','closed') AND ${ticketRange('t')}
       ORDER BY t.due_at ASC
       LIMIT 10`
    ),
  ]);

  const monthMap = Object.fromEntries(monthResult.rows.map((r) => [r.month, r]));
  const monthLabels = rangeStart ? monthLabelsSince(rangeStart) : lastMonthLabels(6);
  const byMonth = monthLabels.map(
    (month) => monthMap[month] || { month, pending: 0, in_progress: 0, resolved: 0, closed: 0 }
  );

  const csat = { positive: 0, neutral: 0, negative: 0, total: 0 };
  for (const row of csatResult.rows) {
    csat[row.rating] = row.count;
    csat.total += row.count;
  }

  return {
    range: rangeDays ? String(rangeDays) : 'all',
    summary: summaryResult.rows[0],
    avgFirstResponseHours: firstResponseResult.rows[0].avg_first_response_hours,
    slaPercent: slaResult.rows[0].sla_percent,
    csat,
    overdueList: overdueListResult.rows,
    unresolvedByCategory: unresolvedCategoryResult.rows,
    byStatus: statusResult.rows,
    byCategory: categoryResult.rows,
    byGroup: groupResult.rows,
    byPriority: priorityResult.rows,
    byMonth,
    byTechnician: techResult.rows,
    topRequesters: requesterResult.rows,
  };
}

async function getMyStats(userId) {
  const [ticketsResult, csatResult] = await Promise.all([
    pool.query(
      `SELECT count(*) FILTER (WHERE status IN ('pending','in_progress'))::int AS open,
              count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
              count(*) FILTER (WHERE status = 'resolved')::int AS resolved,
              count(*) FILTER (WHERE status = 'closed')::int AS closed,
              count(*)::int AS total
       FROM tickets WHERE assigned_to = $1`,
      [userId]
    ),
    pool.query(
      `SELECT f.rating, count(*)::int AS count
       FROM ticket_feedback f
       JOIN tickets t ON t.id = f.ticket_id
       WHERE t.assigned_to = $1
       GROUP BY f.rating`,
      [userId]
    ),
  ]);

  const csat = { positive: 0, neutral: 0, negative: 0, total: 0 };
  for (const row of csatResult.rows) {
    csat[row.rating] = row.count;
    csat.total += row.count;
  }
  csat.positivePercent = csat.total ? Math.round((csat.positive / csat.total) * 100) : null;

  return { tickets: ticketsResult.rows[0], csat };
}

async function getFeedbackList() {
  const { rows } = await pool.query(
    `SELECT f.id, f.ticket_id, f.rating, f.comment, f.created_at AS rated_at,
            t.subject, t.status, t.priority, t.created_at,
            t.resolved_at, t.closed_at,
            c.name AS category_name,
            cp.name AS category_parent_name,
            g.name AS group_name,
            au.full_name AS assigned_name,
            au.email AS assigned_email,
            cu.full_name AS requester_name,
            (SELECT min(h.created_at)
             FROM ticket_history h
             WHERE h.ticket_id = t.id
               AND h.action = 'status_changed'
               AND h.to_status = 'in_progress') AS first_response_at
     FROM ticket_feedback f
     JOIN tickets t ON t.id = f.ticket_id
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN categories cp ON cp.id = c.parent_id
     LEFT JOIN groups g ON g.id = t.group_id
     LEFT JOIN users au ON au.id = t.assigned_to
     LEFT JOIN users cu ON cu.id = t.created_by
     ORDER BY f.created_at DESC, f.id DESC`
  );

  return rows.map((row) => {
    const firstResponse = row.first_response_at ? new Date(row.first_response_at) : null;
    const createdAt = row.created_at ? new Date(row.created_at) : null;
    const responseHours =
      firstResponse && createdAt
        ? Math.max(0, (firstResponse.getTime() - createdAt.getTime()) / 3600000)
        : null;
    return { ...row, response_hours: responseHours };
  });
}

async function getMissedDeadlines() {
  const { rows } = await pool.query(
    `SELECT m.id, m.ticket_id, m.agent_id, m.due_at, m.missed_at,
            u.full_name AS agent_name, u.email AS agent_email,
            t.subject, t.status, t.priority, t.created_at,
            c.name AS category_name, cp.name AS category_parent_name,
            g.name AS group_name,
            ca.full_name AS current_agent_name,
            t.assigned_to AS current_agent_id
     FROM agent_deadline_misses m
     JOIN tickets t ON t.id = m.ticket_id
     JOIN users u ON u.id = m.agent_id
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN categories cp ON cp.id = c.parent_id
     LEFT JOIN groups g ON g.id = t.group_id
     LEFT JOIN users ca ON ca.id = t.assigned_to
     ORDER BY m.missed_at DESC, m.id DESC`
  );
  return rows;
}

module.exports = { getStats, getMyStats, getFeedbackList, getMissedDeadlines };
