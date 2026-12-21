/** Gulf Standard Time is UTC+4 all year. Scheduled scans are only 09:00 and 18:00. */

export const GST_OFFSET_MS = 4 * 60 * 60 * 1000;
export const ALLOWED_SCHEDULE_SLOTS = ["09:00", "18:00"] as const;
export type ScheduleSlot = (typeof ALLOWED_SCHEDULE_SLOTS)[number];

export class ScheduleConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScheduleConfigError";
  }
}

const SLOT_HOUR: Record<ScheduleSlot, number> = { "09:00": 9, "18:00": 18 };

export function readScheduleSlots(input: readonly string[] | null | undefined): {
  slots: ScheduleSlot[];
  error: string | null;
} {
  if (input == null) return { slots: ["09:00", "18:00"], error: null };
  const slots: ScheduleSlot[] = [];
  const bad: string[] = [];
  for (const raw of input) {
    if (raw === "09:00" || raw === "18:00") {
      if (!slots.includes(raw)) slots.push(raw);
    } else bad.push(String(raw));
  }
  slots.sort();
  if (bad.length) {
    return {
      slots,
      error: `Unsupported schedule time: ${bad.join(", ")}. JobCaptain only runs at 09:00 and 18:00 Gulf time.`,
    };
  }
  return { slots, error: null };
}

/** Rejects unknown times. An empty list is valid and means scheduled runs are off. */
export function parseScheduleSlots(input: readonly string[]): ScheduleSlot[] {
  const parsed = readScheduleSlots(input);
  if (parsed.error) throw new ScheduleConfigError(parsed.error);
  return parsed.slots;
}

function slotKey(y: number, m: number, d: number, h: number): string {
  const iso = new Date(Date.UTC(y, m, d, h)).toISOString();
  return `${iso.slice(0, 10)}T${String(h).padStart(2, "0")}`;
}

export function nextRunAt(from = new Date(), slots: readonly ScheduleSlot[] = ["09:00", "18:00"]): Date | null {
  if (!slots.length) return null;
  const hours = slots.map((s) => SLOT_HOUR[s]).sort((a, b) => a - b);
  const gst = new Date(from.getTime() + GST_OFFSET_MS);
  for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
    for (const h of hours) {
      const candidate =
        Date.UTC(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate() + dayOffset, h) - GST_OFFSET_MS;
      if (candidate > from.getTime()) return new Date(candidate);
    }
  }
  return null;
}

/** Slot key when Gulf time is inside the first 50 minutes of an enabled slot. */
export function currentSlotKey(now = new Date(), slots: readonly ScheduleSlot[] = ["09:00", "18:00"]): string | null {
  if (!slots.length) return null;
  const gst = new Date(now.getTime() + GST_OFFSET_MS);
  const h = gst.getUTCHours();
  const enabled = slots.some((s) => SLOT_HOUR[s] === h);
  if (!enabled || gst.getUTCMinutes() >= 50) return null;
  return slotKey(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate(), h);
}

export function lastSlot(
  now = new Date(),
  slots: readonly ScheduleSlot[] = ["09:00", "18:00"],
): { key: string; at: Date } | null {
  if (!slots.length) return null;
  const hours = slots.map((s) => SLOT_HOUR[s]).sort((a, b) => b - a);
  const gst = new Date(now.getTime() + GST_OFFSET_MS);
  for (let dayOffset = 0; dayOffset >= -1; dayOffset--) {
    for (const h of hours) {
      const atUtc = Date.UTC(gst.getUTCFullYear(), gst.getUTCMonth(), gst.getUTCDate() + dayOffset, h);
      if (atUtc <= gst.getTime()) {
        const ymd = new Date(atUtc);
        return {
          key: slotKey(ymd.getUTCFullYear(), ymd.getUTCMonth(), ymd.getUTCDate(), h),
          at: new Date(atUtc - GST_OFFSET_MS),
        };
      }
    }
  }
  return null;
}

export function classifyScheduleFailure(err: unknown): "duplicate_slot" | "error" {
  const code =
    typeof err === "object" && err && "code" in err ? String((err as { code?: unknown }).code) : "";
  if (code === "23505") return "duplicate_slot";
  const message = err instanceof Error ? err.message : String(err);
  if (/runs_user_slot_idx|duplicate key|unique constraint failed/i.test(message)) return "duplicate_slot";
  return "error";
}

export function scheduleErrorMessage(err: unknown): string {
  if (err instanceof ScheduleConfigError) return err.message;
  if (err instanceof Error && err.message) return err.message.slice(0, 240);
  return "The scheduled scan failed before it could start.";
}

export interface ScheduleCandidate {
  id: number;
  slots: readonly string[] | null;
  paused: boolean;
  onboarded: boolean;
}

/** Decides who a tick may start. Invalid times are errors, not silent scans. */
export function planScheduledUsers(
  now: Date,
  users: readonly ScheduleCandidate[],
): { start: { id: number; slotKey: string }[]; errors: { id: number; message: string }[] } {
  const start: { id: number; slotKey: string }[] = [];
  const errors: { id: number; message: string }[] = [];
  for (const user of users) {
    if (!user.onboarded || user.paused) continue;
    const parsed = readScheduleSlots(user.slots);
    if (parsed.error) {
      errors.push({ id: user.id, message: parsed.error });
      continue;
    }
    const key = currentSlotKey(now, parsed.slots);
    if (key) start.push({ id: user.id, slotKey: key });
  }
  return { start, errors };
}
