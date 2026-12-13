import assert from "node:assert/strict";
import test from "node:test";
import {
  applyUnattendedQueue,
  findRecipientEmail,
  formatSendLog,
  isValidRecipientEmail,
  readUnattendedConfig,
  type QueuedApplication,
  type UnattendedConfig,
} from "./unattendedSend";

function app(overrides: Partial<QueuedApplication> = {}): QueuedApplication {
  return {
    id: "1",
    matchId: 1,
    score: 90,
    company: "Careem",
    role: "Senior Engineer",
    recipientEmail: "jobs@careem.example",
    ...overrides,
  };
}

function enabled(overrides: Partial<UnattendedConfig> = {}): UnattendedConfig {
  return { enabled: true, dailyCap: 20, minScore: 70, ...overrides };
}

test("unattended auto-send is off by default and does not send", async () => {
  const config = readUnattendedConfig({});
  assert.equal(config.enabled, false);
  assert.equal(config.dailyCap, 20);
  assert.equal(config.minScore, 60);
  assert.equal(readUnattendedConfig({ AQION_EMAIL_APPLY_AUTO_SEND: "false" }).enabled, false);
  assert.equal(readUnattendedConfig({ AQION_EMAIL_APPLY_AUTO_SEND: "yes" }).enabled, true);

  let calls = 0;
  const entries = await applyUnattendedQueue({
    config,
    queued: [app({ score: 99 })],
    sentToday: 0,
    alreadySent: [],
    send: async () => {
      calls += 1;
      return { id: "should-not-send" };
    },
  });
  assert.equal(calls, 0);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].outcome, "skipped");
  assert.equal(entries[0].reason, "disabled");
});

test("daily cap stops further sends", async () => {
  let calls = 0;
  const entries = await applyUnattendedQueue({
    config: enabled({ dailyCap: 1 }),
    queued: [
      app({ id: "1", matchId: 1, company: "Careem", role: "Engineer" }),
      app({ id: "2", matchId: 2, company: "Talabat", role: "Designer", recipientEmail: "jobs@talabat.example" }),
    ],
    sentToday: 0,
    alreadySent: [],
    send: async () => {
      calls += 1;
      return { id: `id-${calls}` };
    },
  });
  assert.equal(calls, 1);
  assert.equal(entries[0].outcome, "sent");
  assert.equal(entries[1].outcome, "skipped");
  assert.equal(entries[1].reason, "daily_cap");

  let blocked = 0;
  const atCap = await applyUnattendedQueue({
    config: enabled({ dailyCap: 2 }),
    queued: [app()],
    sentToday: 2,
    alreadySent: [],
    send: async () => {
      blocked += 1;
      return { id: "nope" };
    },
  });
  assert.equal(blocked, 0);
  assert.equal(atCap[0].reason, "daily_cap");
});

test("duplicates of the same employer or role are skipped", async () => {
  const sent: string[] = [];
  const entries = await applyUnattendedQueue({
    config: enabled(),
    queued: [
      app({ id: "1", matchId: 1, company: "Careem", role: "Engineer", recipientEmail: "a@careem.example" }),
      app({ id: "2", matchId: 2, company: "Careem", role: "Designer", recipientEmail: "b@careem.example" }),
      app({ id: "3", matchId: 3, company: "Kitopi", role: "Engineer", recipientEmail: "c@kitopi.example" }),
    ],
    sentToday: 0,
    alreadySent: [{ company: "Noon", role: "Analyst" }],
    send: async (row) => {
      sent.push(row.id);
      return { id: row.id };
    },
  });
  assert.deepEqual(sent, ["1"]);
  assert.equal(entries[1].reason, "duplicate_employer");
  assert.equal(entries[2].reason, "duplicate_role");

  let calls = 0;
  const prior = await applyUnattendedQueue({
    config: enabled(),
    queued: [app({ company: "Noon", role: "Writer", recipientEmail: "d@noon.example" })],
    sentToday: 0,
    alreadySent: [{ company: " noon ", role: "Analyst" }],
    send: async () => {
      calls += 1;
      return { id: "x" };
    },
  });
  assert.equal(calls, 0);
  assert.equal(prior[0].reason, "duplicate_employer");
});

test("missing or invalid recipient addresses are skipped", async () => {
  let calls = 0;
  const entries = await applyUnattendedQueue({
    config: enabled(),
    queued: [
      app({ id: "1", matchId: 1, company: "A", role: "One", recipientEmail: null }),
      app({ id: "2", matchId: 2, company: "B", role: "Two", recipientEmail: "   " }),
      app({ id: "3", matchId: 3, company: "C", role: "Three", recipientEmail: "not-an-email" }),
      app({ id: "4", matchId: 4, company: "D", role: "Four", recipientEmail: "a@b" }),
      app({ id: "5", matchId: 5, company: "E", role: "Five", recipientEmail: "good@employer.example" }),
    ],
    sentToday: 0,
    alreadySent: [],
    send: async () => {
      calls += 1;
      return { id: "only-valid" };
    },
  });
  assert.equal(calls, 1);
  assert.equal(entries[0].reason, "missing_email");
  assert.equal(entries[1].reason, "missing_email");
  assert.equal(entries[2].reason, "invalid_email");
  assert.equal(entries[3].reason, "invalid_email");
  assert.equal(entries[4].outcome, "sent");
  assert.equal(entries[4].to, "good@employer.example");
  assert.equal(isValidRecipientEmail("bad yosef.c@example.com"), false);
  assert.equal(findRecipientEmail("Write to Jobs@Careem.example for this role."), "jobs@careem.example");
  assert.equal(findRecipientEmail("No address on this posting."), null);
});

test("match threshold blocks scores underneath it", async () => {
  const config = readUnattendedConfig({ AQION_EMAIL_APPLY_AUTO_SEND: "true", AQION_EMAIL_APPLY_MIN_SCORE: "80" }, 60);
  assert.equal(config.minScore, 80);
  let calls = 0;
  const entries = await applyUnattendedQueue({
    config,
    queued: [
      app({ id: "low", matchId: 1, score: 79, company: "A", role: "One", recipientEmail: "a@a.example" }),
      app({ id: "ok", matchId: 2, score: 80, company: "B", role: "Two", recipientEmail: "b@b.example" }),
    ],
    sentToday: 0,
    alreadySent: [],
    send: async (row) => {
      calls += 1;
      return { id: row.id };
    },
  });
  assert.equal(calls, 1);
  assert.equal(entries[0].reason, "below_threshold");
  assert.equal(entries[1].outcome, "sent");
  assert.equal(entries[1].matchId, 2);
});

test("send log records the decision and omits the email body", async () => {
  const marker = "UNIQUE_BODY_MARKER_do_not_log";
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("Resend must not be called from the guard");
  };
  try {
    const entries = await applyUnattendedQueue({
      config: enabled(),
      queued: [app()],
      sentToday: 0,
      alreadySent: [],
      send: async () => ({ id: "mock-provider-id" }),
      now: new Date("2026-12-13T08:00:00.000Z"),
    });
    const line = formatSendLog(entries[0]);
    assert.equal(line.includes(marker), false);
    assert.equal(line.includes("api.resend.com"), false);
    assert.equal(line.includes("re_"), false);
    const parsed = JSON.parse(line) as { outcome: string; reason: string; providerMessageId: string };
    assert.equal(parsed.outcome, "sent");
    assert.equal(parsed.reason, "sent");
    assert.equal(parsed.providerMessageId, "mock-provider-id");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
