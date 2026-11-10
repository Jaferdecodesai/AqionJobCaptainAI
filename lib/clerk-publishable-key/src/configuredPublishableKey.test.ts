import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { configuredPublishableKey } from "./configuredPublishableKey.ts";

const LIVE = "pk_live_TEST_NOT_A_SECRET";
const DEV = "pk_test_TEST_NOT_A_SECRET";

/** The old helper's output for a host: pk_live_ + base64(`clerk.<host>$`). */
function hostDerivedLiveKey(host: string): string {
  const encoded = Buffer.from(`clerk.${host}$`, "utf8").toString("base64").replace(/=+$/, "");
  return `pk_live_${encoded}`;
}

test("keeps a production publishable key unchanged", () => {
  const host = "new.example.com";
  const key = configuredPublishableKey(LIVE);
  assert.equal(key, LIVE);
  assert.notEqual(key, hostDerivedLiveKey(host));
});

test("keeps a development publishable key unchanged", () => {
  assert.equal(configuredPublishableKey(DEV), DEV);
  assert.notEqual(configuredPublishableKey(DEV), hostDerivedLiveKey("localhost"));
});

test("trims only surrounding whitespace", () => {
  assert.equal(configuredPublishableKey(`  ${LIVE}\n`), LIVE);
});

test("treats a missing key as not configured", () => {
  assert.equal(configuredPublishableKey(undefined), undefined);
  assert.equal(configuredPublishableKey(null), undefined);
  assert.equal(configuredPublishableKey(""), undefined);
  assert.equal(configuredPublishableKey("   "), undefined);
});

test("sign-in entry points use the configured key and do not derive one from the host", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
  const files = [
    "artifacts/hirerun/src/App.tsx",
    "artifacts/api-server/src/app.ts",
    "artifacts/jobcaptain-mobile/app/_layout.tsx",
  ];
  for (const rel of files) {
    const source = readFileSync(resolve(root, rel), "utf8");
    assert.equal(source.includes("publishableKeyFromHost"), false, rel);
    assert.equal(source.includes("EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!"), false, rel);
    assert.equal(source.includes("configuredPublishableKey"), true, rel);
  }
});
