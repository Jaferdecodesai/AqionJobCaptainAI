import { test } from "node:test";
import assert from "node:assert/strict";
import type { Request } from "express";
import { SavePortfolioBody, PublishPortfolioBody, CreateInterviewSessionBody, UpdateInterviewProgressBody, type CoachQuestion } from "@workspace/api-zod";
import { validatePortfolioContent, validateQuestionPack } from "./career-tools-validation";
import { localPreviewEnabled, localPreviewUserId } from "./localPreview";

const content = {
  fullName: "Career Test", headline: "Quality engineer", location: "", email: "", website: "", linkedin: "", github: "", avatarUrl: "",
  summary: "I test software.", skills: ["Testing"], achievements: [], experience: [], projects: [], education: [], certifications: [],
};

test("portfolio supports genuinely empty optional contact and career sections", () => {
  const parsed = SavePortfolioBody.parse(content);
  assert.equal(validatePortfolioContent(parsed), null);
});
test("portfolio rejects executable URLs, credentials, HTTP and malformed emails", () => {
  for (const website of ["javascript:alert(1)", "data:text/html,<h1>bad</h1>", "http://example.com", "https://user:pass@example.com"]) {
    assert.ok(validatePortfolioContent({ ...content, website }));
  }
  assert.ok(validatePortfolioContent({ ...content, email: "bad" }));
  assert.ok(validatePortfolioContent({ ...content, fullName: "  " }));
  assert.ok(validatePortfolioContent({ ...content, projects: [{ name: "A", role: "", description: "", technologies: [], outcome: "", url: "javascript:alert(1)" }] }));
  assert.equal(validatePortfolioContent({ ...content, website: "https://example.com", email: "test@example.com" }), null);
});
test("portfolio publishing requires consent field and a safe bounded slug", () => {
  assert.equal(PublishPortfolioBody.safeParse({ slug: "test-person" }).success, false);
  for (const slug of ["UPPERCASE", "ab", "../../profile", "person@domain", "x".repeat(61)]) {
    assert.equal(PublishPortfolioBody.safeParse({ slug, consent: true }).success, false);
  }
  assert.equal(PublishPortfolioBody.parse({ slug: "test-person", consent: true }).consent, true);
});
test("interview input requires a substantial job description; progress is bounded to 50", () => {
  assert.equal(CreateInterviewSessionBody.safeParse({ role: "QA", jobDescription: "too short" }).success, false);
  assert.equal(UpdateInterviewProgressBody.safeParse({ practicedQuestionIds: [0, 51] }).success, false);
  assert.equal(UpdateInterviewProgressBody.safeParse({ practicedQuestionIds: [1, 25, 50] }).success, true);
});

function questions(): CoachQuestion[] {
  const categories = ["Behavioral", "Technical", "Situational", "Company", "AI literacy", "Closing"] as const;
  return Array.from({ length: 50 }, (_, i) => ({
    id: i + 1, category: categories[i % categories.length],
    question: `Explain how you would handle role-specific scenario number ${i + 1}?`,
    whyAsked: "Tests your reasoning.", answerGuide: "Explain a real example and your own contribution.",
    followUp: "What would you do differently?", difficulty: "Intermediate",
  }));
}
test("interview output must have exactly 50 uniquely numbered distinct questions and six areas", () => {
  assert.doesNotThrow(() => validateQuestionPack(questions()));
  assert.throws(() => validateQuestionPack(questions().slice(0, 49)));
  const duplicate = questions(); duplicate[49].question = duplicate[0].question;
  assert.throws(() => validateQuestionPack(duplicate));
  const wrongId = questions(); wrongId[2].id = 1;
  assert.throws(() => validateQuestionPack(wrongId));
  assert.throws(() => validateQuestionPack(questions().map((q) => ({ ...q, category: "Behavioral" }))));
});
test("production never permits local preview authentication bypass", () => {
  const originalEnv = process.env.NODE_ENV;
  const originalId = process.env.LOCAL_PREVIEW_USER_ID;
  try {
    process.env.NODE_ENV = "production";
    process.env.LOCAL_PREVIEW_USER_ID = "123";
    assert.equal(localPreviewEnabled(), false);
    assert.equal(localPreviewUserId({ socket: { remoteAddress: "127.0.0.1" } } as Request), null);
    process.env.NODE_ENV = "development";
    assert.equal(localPreviewEnabled(), true);
    assert.equal(localPreviewUserId({ socket: { remoteAddress: "203.0.113.1" } } as Request), null);
    assert.equal(localPreviewUserId({ socket: { remoteAddress: "127.0.0.1" } } as Request), 123);
  } finally {
    if (originalEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = originalEnv;
    if (originalId === undefined) delete process.env.LOCAL_PREVIEW_USER_ID; else process.env.LOCAL_PREVIEW_USER_ID = originalId;
  }
});
