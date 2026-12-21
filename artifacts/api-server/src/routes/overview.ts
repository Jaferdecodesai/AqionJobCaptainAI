import { Router, type IRouter } from "express";
import {
  db,
  activityTable,
  answersTable,
  applicationsTable,
  cvsTable,
  employersTable,
  jobsTable,
  linkedinAlertsTable,
  matchesTable,
  questionsTable,
  runsTable,
} from "@workspace/db";
import { and, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import { sqlCount } from "../lib/sqlDialect";
import {
  GetDashboardSummaryResponse,
  ListActivityQueryParams,
  ListActivityResponse,
  ListConnectionsResponse,
  ListEmployersResponse,
  ListRunsResponse,
  StartRunResponse,
} from "@workspace/api-zod";
import { serializeRun } from "../lib/serialize";
import { isRunInProgress, startRun } from "../lib/agent";
import { catchUpMissedRun } from "../lib/schedule";
import { drizzleMailboxStore } from "../lib/mailbox/drizzleStore";
import { publicMailboxes } from "../lib/mailbox/service";
import { LINKEDIN_AUTO_DM_WARNING, readLinkedInConfig } from "../lib/linkedinPosts";
import { nextRunAt as nextSlotAt, readScheduleSlots } from "../lib/scheduleSlots";

const router: IRouter = Router();

const PORTAL_DAILY_LIMIT = 20;

function startOfGulfDay(now = new Date()): Date {
  const offset = 4 * 3600 * 1000;
  const gst = new Date(now.getTime() + offset);
  return new Date(Date.UTC(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate()) - offset);
}

router.get("/connections", async (req, res) => {
  const user = req.user!;
  const [{ count: sitesToday }] = await db
    .select({ count: sqlCount() })
    .from(applicationsTable)
    .where(
      and(
        eq(applicationsTable.userId, user.id),
        eq(applicationsTable.channel, "company_site"),
        gte(applicationsTable.submittedAt, startOfGulfDay()),
      ),
    );
  const portalState = (key: string) =>
    user.plan === "all" || user.selectedPortal === key ? "available_soon" : "not_in_plan";
  const mailboxes = await publicMailboxes(drizzleMailboxStore, user.id);
  const mailboxOf = (provider: "gmail" | "outlook") => mailboxes.find((m) => m.provider === provider);
  const linkedin = readLinkedInConfig(process.env, user.minMatchScore);
  let linkedinDmsToday = 0;
  try {
    const [row] = await db
      .select({ n: sqlCount() })
      .from(linkedinAlertsTable)
      .where(and(isNotNull(linkedinAlertsTable.dmAt), gte(linkedinAlertsTable.dmAt, startOfGulfDay())));
    linkedinDmsToday = row?.n ?? 0;
  } catch {
    linkedinDmsToday = 0;
  }
  const mailboxState = (provider: "gmail" | "outlook") => {
    const row = mailboxOf(provider);
    if (!row || !row.configured) return "not_configured" as const;
    if (row.status === "connected") return "connected" as const;
    if (row.status === "needs_reauth") return "needs_reauth" as const;
    if (row.status === "error") return "error" as const;
    return "disconnected" as const;
  };
  const data = [
    {
      key: "company_sites",
      name: "Company career sites",
      description: "UAE employers' own job boards, scanned at 09:00 and 18:00 Gulf time.",
      state: "active",
      stage: 1,
      mode: "discover",
      usedToday: sitesToday,
      dailyLimit: null,
    },
    {
      key: "gmail",
      name: "Gmail drafts",
      description: mailboxOf("gmail")?.note ?? "Saves an approved cover letter and CV into your Gmail Drafts. Saving a draft does not send it, and this connection does not read your inbox. Unattended email is a separate opt-in.",
      state: mailboxState("gmail"),
      stage: 2,
      mode: "approve",
      usedToday: mailboxOf("gmail")?.draftsSaved ?? 0,
      dailyLimit: PORTAL_DAILY_LIMIT,
    },
    {
      key: "outlook",
      name: "Outlook drafts",
      description: mailboxOf("outlook")?.note ?? "Saves an approved cover letter and CV into your Outlook Drafts. Saving a draft does not send it, and this connection does not read your inbox. Unattended email is a separate opt-in.",
      state: mailboxState("outlook"),
      stage: 2,
      mode: "approve",
      usedToday: mailboxOf("outlook")?.draftsSaved ?? 0,
      dailyLimit: PORTAL_DAILY_LIMIT,
    },
    {
      key: "indeed",
      name: "Indeed UAE",
      description: "Applications you approve, sent from your own Indeed session.",
      state: portalState("indeed"),
      stage: 3,
      mode: "approve",
      usedToday: 0,
      dailyLimit: PORTAL_DAILY_LIMIT,
    },
    {
      key: "naukrigulf",
      name: "Naukrigulf",
      description: "Applications you approve, sent from your own Naukrigulf session.",
      state: portalState("naukrigulf"),
      stage: 3,
      mode: "approve",
      usedToday: 0,
      dailyLimit: PORTAL_DAILY_LIMIT,
    },
    {
      key: "bayt",
      name: "Bayt",
      description: "Applications you approve, sent from your own Bayt session.",
      state: portalState("bayt"),
      stage: 3,
      mode: "approve",
      usedToday: 0,
      dailyLimit: PORTAL_DAILY_LIMIT,
    },
    {
      key: "linkedin",
      name: "LinkedIn",
      description: linkedin.emailMe
        ? `Email-me is on. A matching hiring post is emailed to you with the post URL, the poster's profile and a short DM to send yourself. Auto-DM is ${linkedin.autoDm ? "on" : "off"}. ${LINKEDIN_AUTO_DM_WARNING}`
        : `Email-me is off until a LinkedIn session is configured. Auto-DM is ${linkedin.autoDm ? "on" : "off"}. ${LINKEDIN_AUTO_DM_WARNING}`,
      state: linkedin.configured ? "active" : "not_configured",
      stage: 3,
      mode: linkedin.autoDm ? "auto" : "approve",
      usedToday: linkedinDmsToday,
      dailyLimit: linkedin.dmDailyCap,
    },
    {
      key: "whatsapp",
      name: "WhatsApp alerts",
      description: "Get new matches and questions on WhatsApp and reply to answer them.",
      state: "available_soon",
      stage: 3,
      mode: "alerts",
      usedToday: 0,
      dailyLimit: null,
    },
  ];
  res.json(ListConnectionsResponse.parse(data));
});

router.get("/employers", async (_req, res) => {
  const rows = await db
    .select({
      e: employersTable,
      uaeOpenings: sql<number>`cast(count(case when ${jobsTable.active} then 1 end) as int)`,
    })
    .from(employersTable)
    .leftJoin(jobsTable, eq(jobsTable.employerId, employersTable.id))
    .groupBy(employersTable.id)
    .orderBy(desc(sql`count(case when ${jobsTable.active} then 1 end)`), employersTable.name);
  res.json(
    ListEmployersResponse.parse(
      rows.map((r) => ({
        id: r.e.id,
        name: r.e.name,
        source: r.e.source,
        careersUrl: r.e.careersUrl,
        uaeOpenings: r.uaeOpenings,
        lastScannedAt: r.e.lastScannedAt?.toISOString() ?? null,
      })),
    ),
  );
});

router.get("/dashboard/summary", async (req, res) => {
  const user = req.user!;
  const uid = user.id;
  await catchUpMissedRun(user).catch((err) => req.log.warn({ err }, "Catch-up run failed"));
  const count = sqlCount();

  const matchCounts = await db
    .select({ status: matchesTable.status, n: count, avg: sql<number | null>`cast(round(avg(${matchesTable.score})) as int)` })
    .from(matchesTable)
    .where(eq(matchesTable.userId, uid))
    .groupBy(matchesTable.status);
  const byMatch = Object.fromEntries(matchCounts.map((r) => [r.status, r.n]));
  const passing = matchCounts.filter((r) => r.status !== "skipped");
  const passingN = passing.reduce((s, r) => s + r.n, 0);
  // Unscored imports store 0 because the column cannot be null. Average the rows that were actually scored.
  const [{ averageScore }] = await db
    .select({ averageScore: sql<number | null>`cast(round(avg(case when ${matchesTable.score} > 0 then ${matchesTable.score} end)) as int)` })
    .from(matchesTable)
    .where(eq(matchesTable.userId, uid));

  const appCounts = await db
    .select({ status: applicationsTable.status, n: count })
    .from(applicationsTable)
    .where(eq(applicationsTable.userId, uid))
    .groupBy(applicationsTable.status);
  const byApp = Object.fromEntries(appCounts.map((r) => [r.status, r.n]));
  const totalApplications = appCounts.reduce((s, r) => s + r.n, 0);

  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const [{ n: submittedThisWeek }] = await db
    .select({ n: count })
    .from(applicationsTable)
    .where(and(eq(applicationsTable.userId, uid), gte(applicationsTable.submittedAt, weekAgo)));

  const [{ n: openQuestions }] = await db
    .select({ n: count })
    .from(questionsTable)
    .where(and(eq(questionsTable.userId, uid), eq(questionsTable.status, "open")));
  const [{ n: cvCount }] = await db.select({ n: count }).from(cvsTable).where(eq(cvsTable.userId, uid));
  const [{ n: answerCount }] = await db.select({ n: count }).from(answersTable).where(eq(answersTable.userId, uid));
  const [{ n: uaeOpenings }] = await db.select({ n: count }).from(jobsTable).where(eq(jobsTable.active, true));
  const [{ n: employers }] = await db.select({ n: count }).from(employersTable);
  const [lastRun] = await db
    .select()
    .from(runsTable)
    .where(eq(runsTable.userId, uid))
    .orderBy(desc(runsTable.startedAt))
    .limit(1);

  const submittedOrLater = ["submitted", "interview", "offer", "rejected"].reduce(
    (s, k) => s + (byApp[k] ?? 0),
    0,
  );
  const interviewsOrLater = (byApp.interview ?? 0) + (byApp.offer ?? 0);

  res.json(
    GetDashboardSummaryResponse.parse({
      firstName: user.fullName?.split(" ")[0] ?? null,
      newMatches: byMatch.new ?? 0,
      needsAnswer: openQuestions,
      readyToSubmit: byApp.ready ?? 0,
      submittedThisWeek,
      interviews: interviewsOrLater,
      totalApplications,
      averageScore,
      uaeOpeningsTracked: uaeOpenings,
      employersTracked: employers,
      cvCount,
      lastRunAt: lastRun?.startedAt.toISOString() ?? null,
      nextRunAt: (nextSlotAt(new Date(), readScheduleSlots(user.scheduleSlots).slots) ?? nextSlotAt())!.toISOString(),
      scheduleEnabled: readScheduleSlots(user.scheduleSlots).slots.length > 0,
      scheduleSlots: readScheduleSlots(user.scheduleSlots).slots,
      runInProgress: isRunInProgress(uid),
      agentPaused: user.agentPaused,
      setupChecklist: [
        { key: "targets", label: "Set your target roles", done: user.targetTitles.length > 0 },
        { key: "cv", label: "Upload at least one CV", done: cvCount > 0 },
        { key: "answers", label: "Add 3 answers to your bank", done: answerCount >= 3 },
        { key: "first_run", label: "Run the agent once", done: !!lastRun },
        { key: "first_approval", label: "Approve your first match", done: totalApplications > 0 },
      ],
      funnel: [
        { stage: "Matched", count: passingN },
        { stage: "Approved", count: totalApplications },
        { stage: "Submitted", count: submittedOrLater },
        { stage: "Interview", count: interviewsOrLater },
        { stage: "Offer", count: byApp.offer ?? 0 },
      ],
    }),
  );
});

router.get("/activity", async (req, res) => {
  const { limit } = ListActivityQueryParams.parse(req.query);
  const rows = await db
    .select()
    .from(activityTable)
    .where(eq(activityTable.userId, req.user!.id))
    .orderBy(desc(activityTable.createdAt), desc(activityTable.id))
    .limit(limit ?? 30);
  res.json(
    ListActivityResponse.parse(
      rows.map((a) => ({ id: a.id, kind: a.kind, message: a.message, createdAt: a.createdAt.toISOString() })),
    ),
  );
});

router.get("/runs", async (req, res) => {
  const rows = await db
    .select()
    .from(runsTable)
    .where(eq(runsTable.userId, req.user!.id))
    .orderBy(desc(runsTable.startedAt))
    .limit(20);
  res.json(ListRunsResponse.parse(rows.map(serializeRun)));
});

router.post("/runs", async (req, res) => {
  if (process.env.LOCAL_PREVIEW_USER_ID?.trim()) {
    res.status(409).json({ error: "Local preview does not scan employers or send mail." });
    return;
  }
  const run = await startRun(req.user!.id, "manual");
  if (!run) {
    res.status(409).json({ error: "A run is already in progress." });
    return;
  }
  res.status(202).json(StartRunResponse.parse(serializeRun(run)));
});

export default router;
