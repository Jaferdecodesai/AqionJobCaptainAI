import { formatDistanceToNowStrict } from "date-fns";

const tz = "Asia/Dubai";

export function gulfTime(iso?: string | null): string {
  if (!iso) return "--:--";
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

export function gulfDay(iso?: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

export function gulfDateTime(iso?: string | null): string {
  if (!iso) return "Never";
  return `${gulfDay(iso)} · ${gulfTime(iso)}`;
}

export function gulfToday(): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
}

export function gulfHour(): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hour12: false }).format(new Date()));
}

export function ago(iso?: string | null): string {
  if (!iso) return "";
  try {
    return formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
  } catch {
    return "";
  }
}

export function countdown(iso: string, now: number): string {
  const ms = Math.max(0, new Date(iso).getTime() - now);
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600).toString().padStart(2, "0");
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

export function initials(name?: string | null): string {
  if (!name) return "·";
  const parts = name.replace(/[^\p{L}\p{N}& ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return name.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 3);
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function scoreTone(score: number): string {
  if (score >= 80) return "#009E5B";
  if (score >= 65) return "#673DE6";
  if (score >= 50) return "#C46C00";
  return "#797980";
}

export const workModeLabel: Record<string, string> = { onsite: "On-site", hybrid: "Hybrid", remote: "Remote" };
export const seniorityLabel: Record<string, string> = { entry: "Entry", mid: "Mid-level", senior: "Senior", lead: "Lead", executive: "Executive" };
export const visaLabel: Record<string, string> = {
  uae_resident: "UAE resident visa",
  visit_visa: "On a visit visa",
  outside_uae: "Outside the UAE",
  needs_sponsorship: "Needs sponsorship",
};
export const portalLabel: Record<string, string> = { indeed: "Indeed", naukrigulf: "Naukrigulf", bayt: "Bayt", linkedin: "LinkedIn" };
export const sourceLabel: Record<string, string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  linkedin: "LinkedIn",
  indeed: "Indeed",
  naukrigulf: "Naukrigulf",
  bayt: "Bayt",
};
export const channelLabel: Record<string, string> = {
  company_site: "Company site", email: "Email", indeed: "Indeed", naukrigulf: "Naukrigulf", bayt: "Bayt", linkedin: "LinkedIn",
};
export const answerCategoryLabel: Record<string, string> = {
  personal: "Personal", work_authorization: "Work authorisation", experience: "Experience", compensation: "Compensation",
  availability: "Availability", motivation: "Motivation", other: "Other",
};
export const aed = (n?: number | null) => (n == null ? "—" : `AED ${n.toLocaleString("en-US")}`);

export const bucketMeta: Record<string, { label: string; short: string; range: string; bg: string; fg: string }> = {
  apply_now: { label: "Apply now", short: "Apply", range: "80+", bg: "#DCF8E3", fg: "#007A49" },
  tailor: { label: "Tailor first", short: "Tailor", range: "65-79", bg: "#E6E8FF", fg: "#331C74" },
  stretch: { label: "Stretch", short: "Stretch", range: "50-64", bg: "#FFEEC8", fg: "#9B4600" },
  skip: { label: "Skip", short: "Skip", range: "<50", bg: "#E9E9EC", fg: "#58585E" },
};
