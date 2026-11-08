import assert from "node:assert/strict";
import test from "node:test";
import { dedupeDiscoveredJobs, jobIdentity } from "./dedupeJobs";

test("the same board posting is kept once", () => {
  const { kept, duplicates } = dedupeDiscoveredJobs([
    { source: "greenhouse", externalId: "42", title: "Analyst" },
    { source: "greenhouse", externalId: "42", title: "Analyst duplicate" },
    { source: "lever", externalId: "42", title: "Other board" },
  ]);
  assert.equal(duplicates, 1);
  assert.deepEqual(
    kept.map((job) => jobIdentity(job.source, job.externalId)),
    ["greenhouse\u000042", "lever\u000042"],
  );
  assert.equal(kept[0].title, "Analyst");
});
