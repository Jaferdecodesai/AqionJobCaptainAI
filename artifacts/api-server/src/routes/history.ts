import { Router, type IRouter } from "express";
import { dialect, pool } from "@workspace/db";

const router: IRouter = Router();

type CountRow = { status: string; n: number };
type ItemRow = {
  match_id: number;
  job_id: number;
  company: string;
  title: string;
  location: string;
  url: string;
  source: string;
  status: string;
  status_group: string | null;
  score: number | null;
  handled_by: string;
  blocker: string | null;
  skip_reason: string | null;
  date_found: Date | string | null;
  track: string | null;
};

function present(row: ItemRow) {
  return {
    matchId: row.match_id,
    jobId: row.job_id,
    company: row.company,
    title: row.title,
    location: row.location,
    url: row.url,
    source: row.source,
    status: row.status,
    statusGroup: row.status_group,
    score: row.score,
    handledBy: row.handled_by,
    blocker: row.blocker,
    skipReason: row.skip_reason,
    dateFound: row.date_found ? String(row.date_found).slice(0, 10) : null,
    track: row.track,
  };
}

/** Imported hunt history. The table is optional; a database without it returns an empty list. */
router.get("/history", async (req, res) => {
  const userId = req.user!.id;
  // first_user_tracker is an optional Postgres import. D1 has no equivalent.
  if (dialect !== "pg") {
    res.json({ counts: [], items: [] });
    return;
  }
  const reg = await pool.query<{ name: string | null }>("SELECT to_regclass('public.first_user_tracker') AS name");
  if (!reg.rows[0]?.name) {
    res.json({ counts: [], items: [] });
    return;
  }
  const matchId = Number(req.query.matchId);
  const status = typeof req.query.status === "string" ? req.query.status.slice(0, 80) : "";
  const counts = await pool.query<CountRow>(
    `SELECT COALESCE(t.status_group, t.status) AS status, count(*)::int AS n
     FROM first_user_tracker t
     JOIN matches m ON m.job_id = t.job_id AND m.user_id = $1
     GROUP BY 1
     ORDER BY n DESC`,
    [userId],
  );
  const items = await pool.query<ItemRow>(
    `SELECT m.id AS match_id, j.id AS job_id, j.company, j.title, j.location, j.url, j.source,
            t.status, t.status_group, t.score, t.handled_by, t.blocker, t.skip_reason, t.date_found, t.track
     FROM first_user_tracker t
     JOIN jobs j ON j.id = t.job_id
     JOIN matches m ON m.job_id = j.id AND m.user_id = $1
     WHERE ($2::int IS NULL OR m.id = $2)
       AND ($3 = '' OR COALESCE(t.status_group, t.status) = $3)
     ORDER BY t.date_found DESC NULLS LAST, j.id DESC
     LIMIT 60`,
    [userId, Number.isInteger(matchId) && matchId > 0 ? matchId : null, status],
  );
  res.json({
    counts: counts.rows.map((row) => ({ status: row.status, count: row.n })),
    items: items.rows.map(present),
  });
});

export default router;
