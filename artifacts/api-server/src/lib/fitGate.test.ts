import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  AUTO_SKIP_REASON_PREFIX,
  LOW_FIT_ACTION,
  LOW_FIT_NOTE,
  isLowFit,
  isLowFitOutreach,
  keepFreelanceDraft,
  keepHiringDraft,
  reviewDecision,
  wasAutoSkippedForFit,
} from "./fitGate";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

test("a score under the minimum stays in review and is not auto-prepared", () => {
  const below = reviewDecision(42, 60, 0);
  assert.equal(below.lowFit, true);
  assert.equal(below.status, "new");
  assert.equal(below.skipReason, null);
  assert.equal(below.includeInAutoPrepare, false);
  assert.equal(isLowFit(59, 60), true);
  assert.equal(isLowFit(60, 60), false);
  assert.equal(isLowFit(80, 60), false);
});

test("an eligibility question still waits, including on a low fit", () => {
  const low = reviewDecision(30, 60, 1);
  assert.equal(low.status, "needs_answer");
  assert.equal(low.skipReason, null);
  assert.equal(low.includeInAutoPrepare, false);
  const strong = reviewDecision(90, 60, 2);
  assert.equal(strong.lowFit, false);
  assert.equal(strong.status, "needs_answer");
  assert.equal(strong.includeInAutoPrepare, false);
});

test("a job at the minimum can be auto-prepared when nothing is unanswered", () => {
  const ready = reviewDecision(60, 60, 0);
  assert.equal(ready.lowFit, false);
  assert.equal(ready.status, "new");
  assert.equal(ready.includeInAutoPrepare, true);
});

test("only the old automatic skip reason is released", () => {
  assert.equal(wasAutoSkippedForFit("skipped", `${AUTO_SKIP_REASON_PREFIX}60`), true);
  assert.equal(wasAutoSkippedForFit("skipped", "Skipped by you"), false);
  assert.equal(wasAutoSkippedForFit("skipped", "Too junior"), false);
  assert.equal(wasAutoSkippedForFit("new", `${AUTO_SKIP_REASON_PREFIX}60`), false);
  assert.equal(wasAutoSkippedForFit("skipped", null), false);
});

test("a low outreach score keeps the draft", () => {
  const hiring = keepHiringDraft(41, "jobs@example.com", "Application", "Hello");
  assert.equal(hiring.lowFit, true);
  assert.equal(hiring.channel, "email");
  assert.equal(hiring.subject, "Application");
  assert.equal(hiring.message, "Hello");
  const dm = keepHiringDraft(41, null, "Application", "Short note");
  assert.equal(dm.channel, "dm");
  assert.equal(dm.subject, null);
  assert.equal(dm.message, "Short note");
  assert.equal(keepHiringDraft(80, "jobs@example.com", "S", "M").lowFit, false);
  const freelance = keepFreelanceDraft(4, "I can help with this.");
  assert.equal(freelance.lowFit, true);
  assert.equal(freelance.channel, "proposal");
  assert.equal(freelance.message, "I can help with this.");
  assert.equal(keepFreelanceDraft(7, "Proposal").lowFit, false);
  assert.equal(isLowFitOutreach(6, 10), true);
  assert.equal(isLowFitOutreach(7, 10), false);
  assert.equal(isLowFitOutreach(49, 100), true);
  assert.equal(isLowFitOutreach(50, 100), false);
});

test("screens share one neutral note and the agent no longer skips on score", () => {
  assert.equal(LOW_FIT_NOTE, "This job may not be a great fit for you. Want to tailor your CV and apply anyway?");
  assert.equal(LOW_FIT_ACTION, "Tailor CV and apply");

  const agent = readFileSync(resolve(root, "artifacts/api-server/src/lib/agent.ts"), "utf8");
  assert.equal(agent.includes("reviewDecision"), true);
  assert.equal(agent.includes("releaseAutoSkipped"), true);
  assert.equal(agent.includes("Below your minimum score"), false);
  assert.equal(agent.includes('status: "skipped"'), false);

  const ai = readFileSync(resolve(root, "artifacts/api-server/src/lib/ai.ts"), "utf8");
  assert.equal(ai.includes("keepHiringDraft"), true);
  assert.equal(ai.includes("keepFreelanceDraft"), true);
  assert.equal(ai.includes("Weak fit:"), false);
  assert.equal(ai.includes("If under 7, no proposal"), false);

  const emails = readFileSync(resolve(root, "artifacts/api-server/src/routes/emails.ts"), "utf8");
  assert.equal(emails.includes("too weak a fit"), false);

  for (const rel of ["artifacts/hirerun/src/lib/fit.ts", "artifacts/jobcaptain-mobile/lib/fit.ts"]) {
    const source = readFileSync(resolve(root, rel), "utf8");
    assert.equal(source.includes(LOW_FIT_NOTE), true, rel);
    assert.equal(source.includes(LOW_FIT_ACTION), true, rel);
    assert.equal(source.includes("score < minMatchScore"), true, rel);
  }

  const quiet = [
    "artifacts/hirerun/src/components/low-fit-note.tsx",
    "artifacts/hirerun/src/components/match-card.tsx",
    "artifacts/hirerun/src/pages/match-detail.tsx",
    "artifacts/hirerun/src/components/outreach-item.tsx",
    "artifacts/hirerun/src/components/profile-fields.tsx",
    "artifacts/jobcaptain-mobile/components/LowFitNote.tsx",
    "artifacts/jobcaptain-mobile/app/(app)/(tabs)/matches.tsx",
    "artifacts/jobcaptain-mobile/app/(app)/match/[id].tsx",
    "artifacts/jobcaptain-mobile/app/(app)/new-post.tsx",
  ];
  for (const rel of quiet) {
    const source = readFileSync(resolve(root, rel), "utf8");
    assert.equal(source.includes("Your time is better spent elsewhere"), false, rel);
    assert.equal(source.includes("too weak a fit"), false, rel);
    assert.equal(source.includes("The fit is too weak"), false, rel);
    assert.equal(source.includes("Matches below this are hidden"), false, rel);
  }
});
