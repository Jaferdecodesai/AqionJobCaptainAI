import assert from "node:assert/strict";
import test from "node:test";
import {
  LINKEDIN_AUTO_DM_WARNING,
  LINKEDIN_DM_HARD_CAP,
  formatLinkedInLog,
  parseDmCap,
  parseLinkedInSearchPayload,
  planLinkedInActions,
  readLinkedInConfig,
  redactSecrets,
  suggestedDm,
  type LinkedInConfig,
  type LinkedInPost,
} from "./linkedinPosts";

function post(overrides: Partial<LinkedInPost> = {}): LinkedInPost {
  return {
    postId: "post-1",
    postUrl: "https://www.linkedin.com/posts/post-1",
    posterId: "jane",
    posterProfileUrl: "https://www.linkedin.com/in/jane",
    role: "Engineer",
    company: "Careem",
    score: 90,
    ...overrides,
  };
}

function configured(overrides: Partial<LinkedInConfig> = {}): LinkedInConfig {
  return { configured: true, emailMe: true, autoDm: false, dmDailyCap: 5, minScore: 70, ...overrides };
}

const emptyMemory = { emailedPostIds: [], dmedPostIds: [], dmedPosterIds: [] };

test("email-me is on only when LinkedIn is configured, and auto-DM stays off", () => {
  const bare = readLinkedInConfig({});
  assert.equal(bare.configured, false);
  assert.equal(bare.emailMe, false);
  assert.equal(bare.autoDm, false);
  assert.equal(bare.dmDailyCap, LINKEDIN_DM_HARD_CAP);

  const session = readLinkedInConfig({ AQION_LINKEDIN_LI_AT: "session-cookie-value" });
  assert.equal(session.configured, true);
  assert.equal(session.emailMe, true);
  assert.equal(session.autoDm, false);

  const forcedOff = readLinkedInConfig({
    AQION_LINKEDIN_LI_AT: "session-cookie-value",
    AQION_LINKEDIN_EMAIL_ME: "false",
  });
  assert.equal(forcedOff.emailMe, false);
  assert.equal(readLinkedInConfig({ AQION_LINKEDIN_AUTO_DM: "true" }).autoDm, true);
  assert.match(LINKEDIN_AUTO_DM_WARNING, /ban/i);
  assert.match(LINKEDIN_AUTO_DM_WARNING, /AQION_LINKEDIN_EMAIL_ME/);
});

test("the DM cap defaults to 5 and cannot be set above 5", () => {
  assert.equal(parseDmCap(undefined), 5);
  assert.equal(parseDmCap("2"), 2);
  assert.equal(parseDmCap("0"), 0);
  assert.equal(parseDmCap("9"), 5);
  assert.equal(parseDmCap("100"), 5);
  assert.equal(parseDmCap("-1"), 5);
  assert.equal(readLinkedInConfig({ AQION_LINKEDIN_DM_DAILY_CAP: "50" }).dmDailyCap, 5);
});

test("auto-DM stops at the cap and does not send when it is off", async () => {
  const posts = Array.from({ length: 6 }, (_, i) =>
    post({ postId: `p${i}`, posterId: `person-${i}`, postUrl: `https://www.linkedin.com/posts/p${i}`, role: `Role ${i}` }),
  );
  const capped = planLinkedInActions({
    config: configured({ autoDm: true, emailMe: false, dmDailyCap: 5 }),
    posts,
    sentToday: 0,
    memory: emptyMemory,
  });
  assert.equal(capped.filter((row) => row.action === "dm").length, 5);
  assert.equal(capped.filter((row) => row.action === "skip" && row.reason === "daily_cap").length, 1);

  const alreadyFull = planLinkedInActions({
    config: configured({ autoDm: true, emailMe: false }),
    posts: [post()],
    sentToday: 5,
    memory: emptyMemory,
  });
  assert.equal(alreadyFull.some((row) => row.action === "dm"), false);
  assert.equal(alreadyFull[0]?.action, "skip");
  if (alreadyFull[0]?.action === "skip") assert.equal(alreadyFull[0].reason, "daily_cap");

  const off = planLinkedInActions({
    config: configured({ autoDm: false, emailMe: true }),
    posts: [post(), post({ postId: "post-2", posterId: "other" })],
    sentToday: 0,
    memory: emptyMemory,
  });
  assert.equal(off.some((row) => row.action === "dm" || row.action === "dry_run"), false);
  assert.equal(off.filter((row) => row.action === "email").length, 2);
});

test("email-me dedupes per post; auto-DM dedupes per post and per poster", () => {
  const email = planLinkedInActions({
    config: configured(),
    posts: [post(), post({ role: "Same post again" })],
    sentToday: 0,
    memory: { emailedPostIds: ["post-1"], dmedPostIds: [], dmedPosterIds: [] },
  });
  assert.equal(email.some((row) => row.action === "email"), false);
  assert.equal(email[0]?.action, "skip");
  if (email[0]?.action === "skip") assert.equal(email[0].reason, "duplicate_post");

  const dms = planLinkedInActions({
    config: configured({ autoDm: true, emailMe: false, dmDailyCap: 5 }),
    posts: [
      post({ postId: "a", posterId: "jane" }),
      post({ postId: "b", posterId: "jane", postUrl: "https://www.linkedin.com/posts/b" }),
      post({ postId: "a", posterId: "someone-else" }),
    ],
    sentToday: 0,
    memory: emptyMemory,
  });
  const sent = dms.filter((row) => row.action === "dm");
  assert.equal(sent.length, 1);
  assert.equal(dms.some((row) => row.action === "skip" && row.reason === "duplicate_poster"), true);
  assert.equal(dms.some((row) => row.action === "skip" && row.reason === "duplicate_post"), true);
});

test("auto-DM without a session is dry-run and does not include the credential", () => {
  const secret = "li-at-secret-value";
  const actions = planLinkedInActions({
    config: configured({ configured: false, autoDm: true, emailMe: false }),
    posts: [post({ company: secret })],
    sentToday: 0,
    memory: emptyMemory,
  });
  assert.equal(actions.length, 1);
  assert.equal(actions[0]?.action, "dry_run");
  const line = formatLinkedInLog({
    at: "2026-12-13T08:00:00.000Z",
    outcome: "dry_run",
    channel: "dm",
    reason: redactSecrets(`refused ${secret}`, [secret]),
    postId: "post-1",
    posterId: "jane",
    role: "Engineer",
    company: "Careem",
  });
  assert.equal(line.includes(secret), false);
  assert.equal(line.includes("li_at"), false);
  assert.match(suggestedDm("Engineer", "Careem"), /experience I actually have/);
  assert.equal(suggestedDm("Engineer", "Careem").includes(secret), false);
});

test("a search payload yields one post and a profile URL", () => {
  const parsed = parseLinkedInSearchPayload({
    elements: [
      {
        commentary: { text: "We are hiring a Senior Engineer at Careem in Dubai" },
        shareUrl: "https://www.linkedin.com/posts/jane_hiring-activity-1",
        actor: { navigationUrl: "https://www.linkedin.com/in/jane-doe" },
      },
    ],
  });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0]?.postUrl, "https://www.linkedin.com/posts/jane_hiring-activity-1");
  assert.equal(parsed[0]?.posterProfileUrl, "https://www.linkedin.com/in/jane-doe");
  assert.match(parsed[0]?.role ?? "", /Senior Engineer/i);
});

test("scores under the threshold are not emailed or DMed", () => {
  const actions = planLinkedInActions({
    config: readLinkedInConfig({
      AQION_LINKEDIN_LI_AT: "session-cookie-value",
      AQION_LINKEDIN_AUTO_DM: "true",
      AQION_LINKEDIN_MIN_SCORE: "80",
    }),
    posts: [post({ score: 79 }), post({ postId: "ok", posterId: "sam", score: 80 })],
    sentToday: 0,
    memory: emptyMemory,
  });
  assert.equal(actions.filter((row) => row.action === "email").length, 1);
  assert.equal(actions.filter((row) => row.action === "dm").length, 1);
  assert.equal(actions.filter((row) => row.action === "skip" && row.reason === "below_threshold").length, 2);
});
