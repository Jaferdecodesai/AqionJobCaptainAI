import assert from "node:assert/strict";
import test from "node:test";
import {
  ScheduleConfigError,
  classifyScheduleFailure,
  currentSlotKey,
  nextRunAt,
  parseScheduleSlots,
  planScheduledUsers,
  readScheduleSlots,
} from "./scheduleSlots";

const nineTenGst = new Date(Date.UTC(2026, 10, 8, 5, 10));

test("schedule rejects unknown times and treats an empty list as off", () => {
  assert.throws(() => parseScheduleSlots(["10:00"]), ScheduleConfigError);
  assert.match(readScheduleSlots(["09:00", "noon"]).error ?? "", /09:00 and 18:00/);
  assert.deepEqual(parseScheduleSlots(["18:00", "18:00", "09:00"]), ["09:00", "18:00"]);
  assert.deepEqual(parseScheduleSlots([]), []);
  assert.equal(nextRunAt(nineTenGst, []), null);
  assert.equal(currentSlotKey(nineTenGst, []), null);
});

test("scheduling starts only enabled Gulf slots and records invalid configuration", () => {
  const plan = planScheduledUsers(nineTenGst, [
    { id: 1, slots: ["09:00", "18:00"], paused: false, onboarded: true },
    { id: 2, slots: ["18:00"], paused: false, onboarded: true },
    { id: 3, slots: ["10:00"], paused: false, onboarded: true },
    { id: 4, slots: [], paused: false, onboarded: true },
    { id: 5, slots: ["09:00"], paused: true, onboarded: true },
    { id: 6, slots: ["09:00"], paused: false, onboarded: false },
  ]);
  assert.deepEqual(plan.start, [{ id: 1, slotKey: "2026-11-08T09" }]);
  assert.equal(plan.errors.length, 1);
  assert.equal(plan.errors[0].id, 3);
  assert.match(plan.errors[0].message, /10:00/);
  const evening = nextRunAt(nineTenGst, ["18:00"]);
  assert.equal(evening?.toISOString(), "2026-11-08T14:00:00.000Z");
  assert.equal(classifyScheduleFailure({ code: "23505" }), "duplicate_slot");
  assert.equal(
    classifyScheduleFailure(new Error("UNIQUE constraint failed: runs.user_id, runs.slot_key")),
    "duplicate_slot",
  );
  assert.equal(classifyScheduleFailure(new Error("board down")), "error");
});
