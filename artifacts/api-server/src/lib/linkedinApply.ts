import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { db, linkedinAlertsTable, type User } from "@workspace/db";
import { and, eq, gte, isNotNull } from "drizzle-orm";
import { logActivity } from "./activity";
import { discoverLinkedInPosts, linkedInSessionFromEnv, sendLinkedInDm, sessionSecrets } from "./linkedinClient";
import { logger } from "./logger";
import { autoSendAvailable, sendUserNotice } from "./mailer";
import {
  LINKEDIN_AUTO_DM_WARNING,
  formatLinkedInLog,
  planLinkedInActions,
  readLinkedInConfig,
  redactSecrets,
  scoreLinkedInPost,
  suggestedDm,
  type LinkedInAction,
  type LinkedInLogEntry,
  type LinkedInPost,
} from "./linkedinPosts";

export function logLinkedInStartup(env: NodeJS.ProcessEnv = process.env): void {
  const config = readLinkedInConfig(env);
  if (!config.autoDm) return;
  logger.warn({ linkedinAutoDm: true, dmDailyCap: config.dmDailyCap }, LINKEDIN_AUTO_DM_WARNING);
}

export async function runScheduledLinkedIn(user: User): Promise<{ emailed: number; dmed: number }> {
  const config = readLinkedInConfig(process.env, user.minMatchScore);
  if (!config.emailMe && !config.autoDm) return { emailed: 0, dmed: 0 };
  const secrets = sessionSecrets(linkedInSessionFromEnv());
  try {
    if (!config.configured) {
      if (config.autoDm) {
        recordLinkedInLog(
          {
            at: new Date().toISOString(),
            outcome: "dry_run",
            channel: "dm",
            reason: "missing_credentials",
            postId: "",
            posterId: "",
            role: "",
            company: "",
          },
          secrets,
        );
      }
      return { emailed: 0, dmed: 0 };
    }
    const targets = user.targetTitles ?? [];
    const query = [...targets, "hiring", "UAE"].filter(Boolean).join(" ").slice(0, 120);
    const posts = await discoverLinkedInPosts({
      session: linkedInSessionFromEnv()!,
      query,
      targets,
      score: scoreLinkedInPost,
    });
    const memory = await loadMemory(user.id);
    const sentToday = await countDmsToday();
    const actions = planLinkedInActions({ config, posts, sentToday, memory });
    let emailed = 0;
    let dmed = 0;
    const emailPosts = actions.filter((action): action is Extract<LinkedInAction, { action: "email" }> => action.action === "email");
    if (emailPosts.length) {
      try {
        const sent = await emailDigest(user, emailPosts.map((action) => action.post), secrets);
        if (sent) emailed = emailPosts.length;
      } catch (err) {
        const reason = redactSecrets(err instanceof Error ? err.message : "Email failed", secrets);
        for (const action of emailPosts) recordLinkedInLog(entryFor(action.post, "failed", "email", reason), secrets);
      }
    }
    for (const action of actions) {
      if (action.action === "email") continue;
      if (action.action === "skip") {
        recordLinkedInLog(entryFor(action.post, "skipped", action.channel, action.reason), secrets);
        continue;
      }
      if (action.action === "dry_run") {
        recordLinkedInLog(entryFor(action.post, "dry_run", "dm", action.reason), secrets);
        continue;
      }
      try {
        const dm = suggestedDm(action.post.role, action.post.company);
        await sendLinkedInDm({
          session: linkedInSessionFromEnv()!,
          posterProfileUrl: action.post.posterProfileUrl,
          text: dm,
        });
        await remember(user.id, action.post, { dmAt: new Date(), dmStatus: "sent" });
        recordLinkedInLog(entryFor(action.post, "sent", "dm", "sent"), secrets);
        dmed += 1;
      } catch (err) {
        const reason = redactSecrets(err instanceof Error ? err.message : "DM failed", secrets);
        recordLinkedInLog(entryFor(action.post, "failed", "dm", reason), secrets);
      }
    }
    return { emailed, dmed };
  } catch (err) {
    logger.error({ message: redactSecrets(err instanceof Error ? err.message : "LinkedIn scan failed", secrets), userId: user.id }, "LinkedIn scan stopped");
    return { emailed: 0, dmed: 0 };
  }
}

async function emailDigest(user: User, posts: LinkedInPost[], secrets: string[]): Promise<boolean> {
  if (!user.email) {
    for (const post of posts) recordLinkedInLog(entryFor(post, "skipped", "email", "missing_user_email"), secrets);
    return false;
  }
  if (!(await autoSendAvailable())) {
    for (const post of posts) recordLinkedInLog(entryFor(post, "skipped", "email", "resend_not_configured"), secrets);
    return false;
  }
  const blocks = posts.map((post) =>
    [
      `${post.role}${post.company ? ` at ${post.company}` : ""} (score ${post.score})`,
      `Post: ${post.postUrl}`,
      `Poster: ${post.posterProfileUrl || "profile URL was not on the post"}`,
      "Suggested DM — send this yourself:",
      suggestedDm(post.role, post.company),
    ].join("\n"),
  );
  const body = [
    "AqionJobCaptainAI found LinkedIn posts that match your profile.",
    "Nothing was sent on LinkedIn. Copy a draft below if you want to message the poster yourself.",
    "",
    blocks.join("\n\n"),
  ].join("\n");
  await sendUserNotice({
    idempotencyKey: `aqion-linkedin-${user.id}-${posts[0].postId}`.slice(0, 200),
    to: user.email,
    subject: `LinkedIn posts to review (${posts.length})`.slice(0, 80),
    body,
  });
  for (const post of posts) {
    await remember(user.id, post, { emailedAt: new Date() });
    recordLinkedInLog(entryFor(post, "sent", "email", "sent"), secrets);
  }
  await logActivity(user.id, "run", `Emailed you ${posts.length} LinkedIn post${posts.length === 1 ? "" : "s"} to review. No DM was sent for you.`);
  return true;
}

async function loadMemory(userId: number) {
  const rows = await db
    .select({
      userId: linkedinAlertsTable.userId,
      postId: linkedinAlertsTable.postId,
      posterId: linkedinAlertsTable.posterId,
      emailedAt: linkedinAlertsTable.emailedAt,
      dmAt: linkedinAlertsTable.dmAt,
    })
    .from(linkedinAlertsTable);
  return {
    emailedPostIds: rows.filter((row) => row.userId === userId && row.emailedAt).map((row) => row.postId),
    dmedPostIds: rows.filter((row) => row.dmAt).map((row) => row.postId),
    dmedPosterIds: rows.filter((row) => row.dmAt).map((row) => row.posterId),
  };
}

async function countDmsToday(): Promise<number> {
  const rows = await db
    .select({ id: linkedinAlertsTable.id })
    .from(linkedinAlertsTable)
    .where(and(isNotNull(linkedinAlertsTable.dmAt), gte(linkedinAlertsTable.dmAt, gulfDayStartFrom())));
  return rows.length;
}

async function remember(
  userId: number,
  post: LinkedInPost,
  patch: { emailedAt?: Date; dmAt?: Date; dmStatus?: string },
): Promise<void> {
  const [existing] = await db
    .select()
    .from(linkedinAlertsTable)
    .where(and(eq(linkedinAlertsTable.userId, userId), eq(linkedinAlertsTable.postId, post.postId)));
  if (existing) {
    await db.update(linkedinAlertsTable).set(patch).where(eq(linkedinAlertsTable.id, existing.id));
    return;
  }
  await db.insert(linkedinAlertsTable).values({
    userId,
    postId: post.postId,
    posterId: post.posterId,
    postUrl: post.postUrl,
    profileUrl: post.posterProfileUrl,
    role: post.role,
    company: post.company,
    ...patch,
  });
}

function entryFor(post: LinkedInPost, outcome: LinkedInLogEntry["outcome"], channel: LinkedInLogEntry["channel"], reason: string): LinkedInLogEntry {
  return {
    at: new Date().toISOString(),
    outcome,
    channel,
    reason,
    postId: post.postId,
    posterId: post.posterId,
    role: post.role,
    company: post.company,
  };
}

export function recordLinkedInLog(entry: LinkedInLogEntry, secrets: string[] = []): void {
  const safe = { ...entry, reason: redactSecrets(entry.reason, secrets), company: redactSecrets(entry.company, secrets), role: redactSecrets(entry.role, secrets) };
  logger.info({ linkedin: { outcome: safe.outcome, channel: safe.channel, reason: safe.reason, postId: safe.postId } }, "linkedin scan");
  const path = process.env.AQION_LINKEDIN_LOG_PATH?.trim();
  if (!path) return;
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, `${formatLinkedInLog(safe)}\n`, { mode: 0o600 });
  } catch (err) {
    logger.warn({ message: redactSecrets(err instanceof Error ? err.message : "log failed", secrets) }, "Could not append the LinkedIn log");
  }
}

function gulfDayStartFrom(now = new Date()): Date {
  const gulf = new Date(now.getTime() + 4 * 3600_000);
  gulf.setUTCHours(0, 0, 0, 0);
  return new Date(gulf.getTime() - 4 * 3600_000);
}
