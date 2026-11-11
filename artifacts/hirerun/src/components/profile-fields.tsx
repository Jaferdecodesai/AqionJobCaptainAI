import type { ReactNode } from "react";
import type { Profile, ProfileInput, Seniority, VisaStatus, WorkMode } from "@workspace/api-client-react";
import { Field, Segmented, TagInput } from "@/components/hr";
import { cn } from "@/lib/utils";
import { seniorityLabel, visaLabel, workModeLabel } from "@/lib/format";

export type ProfileDraft = {
  fullName: string;
  phone: string;
  city: string;
  nationality: string;
  headline: string;
  targetTitles: string[];
  targetLocations: string[];
  workModes: WorkMode[];
  seniority: Seniority | "";
  minSalaryAed: string;
  visaStatus: VisaStatus | "";
  noticePeriodDays: string;
  excludedCompanies: string[];
  excludedTitles: string[];
  autoPrepareScore: number | null;
  minMatchScore: number;
  scheduleSlots: Array<"09:00" | "18:00">;
  notifyMatches: boolean;
  notifyDrafts: boolean;
};

export function toDraft(p?: Profile | null): ProfileDraft {
  return {
    fullName: p?.fullName ?? "",
    phone: p?.phone ?? "",
    city: p?.city ?? "",
    nationality: p?.nationality ?? "",
    headline: p?.headline ?? "",
    targetTitles: p?.targetTitles ?? [],
    targetLocations: p?.targetLocations ?? [],
    workModes: p?.workModes ?? [],
    seniority: p?.seniority ?? "",
    minSalaryAed: p?.minSalaryAed != null ? String(p.minSalaryAed) : "",
    visaStatus: p?.visaStatus ?? "",
    noticePeriodDays: p?.noticePeriodDays != null ? String(p.noticePeriodDays) : "",
    excludedCompanies: p?.excludedCompanies ?? [],
    excludedTitles: p?.excludedTitles ?? [],
    autoPrepareScore: p?.autoPrepareScore ?? null,
    minMatchScore: p?.minMatchScore ?? 60,
    scheduleSlots: p?.scheduleSlots ?? ["09:00", "18:00"],
    notifyMatches: p?.notifyMatches ?? true,
    notifyDrafts: p?.notifyDrafts ?? true,
  };
}

const nul = (s: string) => (s.trim() ? s.trim() : null);
const num = (s: string) => (s.trim() && !Number.isNaN(Number(s)) ? Number(s) : null);

export function fromDraft(d: ProfileDraft): ProfileInput {
  return {
    fullName: nul(d.fullName),
    phone: nul(d.phone),
    city: nul(d.city),
    nationality: nul(d.nationality),
    headline: nul(d.headline),
    targetTitles: d.targetTitles,
    targetLocations: d.targetLocations,
    workModes: d.workModes,
    seniority: d.seniority || null,
    minSalaryAed: num(d.minSalaryAed),
    visaStatus: d.visaStatus || null,
    noticePeriodDays: num(d.noticePeriodDays),
    excludedCompanies: d.excludedCompanies,
    excludedTitles: d.excludedTitles,
    autoPrepareScore: d.autoPrepareScore == null ? null : Math.round(d.autoPrepareScore),
    minMatchScore: Math.round(d.minMatchScore),
    scheduleSlots: d.scheduleSlots,
    notifyMatches: d.notifyMatches,
    notifyDrafts: d.notifyDrafts,
  };
}

function Section({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="grid gap-6 border-t border-line py-8 first:border-t-0 first:pt-0 md:grid-cols-[220px_1fr]">
      <div>
        <div className="font-display text-[15px]">{title}</div>
        <p className="mt-1 text-[12px] text-dim">{sub}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

export function ProfileFields({ value: d, onChange }: { value: ProfileDraft; onChange: (d: ProfileDraft) => void }) {
  const set = <K extends keyof ProfileDraft>(k: K, v: ProfileDraft[K]) => onChange({ ...d, [k]: v });
  const toggleMode = (m: WorkMode) => set("workModes", d.workModes.includes(m) ? d.workModes.filter((x) => x !== m) : [...d.workModes, m]);
  return (
    <div>
      <Section title="About you" sub="Used to fill application forms. Only facts you give us.">
        <Field label="Full name">
          <input className="hr-input" data-testid="input-fullName" value={d.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Name as on your passport" />
        </Field>
        <Field label="Phone">
          <input className="hr-input" data-testid="input-phone" value={d.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+971 5x xxx xxxx" />
        </Field>
        <Field label="City">
          <select className="hr-input" data-testid="select-city" value={d.city} onChange={(e) => set("city", e.target.value)}>
            <option value="">Choose a city</option>
            {["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Al Ain", "Outside the UAE"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Nationality">
          <input className="hr-input" data-testid="input-nationality" value={d.nationality} onChange={(e) => set("nationality", e.target.value)} placeholder="e.g. Indian, British, Egyptian" />
        </Field>
        <Field label="Headline" className="sm:col-span-2" hint="One line, in your own words. The agent will not embellish it.">
          <input className="hr-input" data-testid="input-headline" value={d.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Finance manager, 9 years in FMCG across the GCC" />
        </Field>
      </Section>

      <Section title="What you are after" sub="The agent only surfaces roles that fit these.">
        <Field label="Target job titles" className="sm:col-span-2" hint="Press Enter after each title.">
          <TagInput testId="input-targetTitles" value={d.targetTitles} onChange={(v) => set("targetTitles", v)} placeholder="e.g. Product Manager" />
        </Field>
        <Field label="Locations" className="sm:col-span-2">
          <TagInput testId="input-targetLocations" value={d.targetLocations} onChange={(v) => set("targetLocations", v)} placeholder="Add a city" suggestions={["Dubai", "Abu Dhabi", "Sharjah"]} />
        </Field>
        <Field label="Work mode">
          <div className="flex flex-wrap gap-2">
            {(["onsite", "hybrid", "remote"] as WorkMode[]).map((m) => (
              <button
                type="button"
                key={m}
                data-testid={`toggle-workmode-${m}`}
                onClick={() => toggleMode(m)}
                className={cn("hr-btn hr-btn-sm hr-btn-outline", d.workModes.includes(m) && "!border-transparent !bg-indigo !text-white")}
              >
                {workModeLabel[m]}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Seniority">
          <select className="hr-input" data-testid="select-seniority" value={d.seniority} onChange={(e) => set("seniority", e.target.value as Seniority | "")}>
            <option value="">Any</option>
            {Object.entries(seniorityLabel).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="Minimum monthly salary (AED)" hint="Roles that clearly pay less are hidden.">
          <input className="hr-input mono" inputMode="numeric" data-testid="input-minSalary" value={d.minSalaryAed} onChange={(e) => set("minSalaryAed", e.target.value.replace(/[^0-9]/g, ""))} placeholder="25000" />
        </Field>
        <Field label="Visa status">
          <select className="hr-input" data-testid="select-visa" value={d.visaStatus} onChange={(e) => set("visaStatus", e.target.value as VisaStatus | "")}>
            <option value="">Choose</option>
            {Object.entries(visaLabel).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="Notice period (days)">
          <input className="hr-input mono" inputMode="numeric" data-testid="input-notice" value={d.noticePeriodDays} onChange={(e) => set("noticePeriodDays", e.target.value.replace(/[^0-9]/g, ""))} placeholder="30" />
        </Field>
        <Field label="Never apply to" hint="Current employer, places you have left, anyone you would rather avoid.">
          <TagInput testId="input-excluded" value={d.excludedCompanies} onChange={(v) => set("excludedCompanies", v)} placeholder="Company name" />
        </Field>
        <Field label={`Minimum match score · ${d.minMatchScore}`} className="sm:col-span-2" hint="Jobs below this still show in your list, with a short note. You decide whether to tailor and apply.">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            data-testid="input-minMatchScore"
            value={d.minMatchScore}
            onChange={(e) => set("minMatchScore", Number(e.target.value))}
            className="w-full accent-[#673DE6]"
          />
        </Field>
        <Field label="Never match these titles" className="sm:col-span-2" hint="Whole titles or single words, e.g. Intern, Sales Executive, Night shift.">
          <TagInput testId="input-excludedTitles" value={d.excludedTitles} onChange={(v) => set("excludedTitles", v)} placeholder="Job title or word" />
        </Field>
      </Section>

      <Section title="Auto-prepare rule" sub="Strong matches get their full pack ready before you look. You still press submit.">
        <div className="sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px]" data-testid="text-autoprepare">
              {d.autoPrepareScore == null ? "Off. Nothing is prepared until you ask." : <>Matches scoring <span className="mono font-medium">{d.autoPrepareScore}+</span> get a tailored CV, cover letter and form answers, queued as ready to apply.</>}
            </span>
            <button type="button" className={cn("hr-btn hr-btn-sm", d.autoPrepareScore == null ? "hr-btn-mint" : "hr-btn-outline")} onClick={() => set("autoPrepareScore", d.autoPrepareScore == null ? 80 : null)} data-testid="button-toggle-autoprepare">
              {d.autoPrepareScore == null ? "Turn on" : "Turn off"}
            </button>
          </div>
          {d.autoPrepareScore != null && (
            <input type="range" min={50} max={100} step={1} value={d.autoPrepareScore} onChange={(e) => set("autoPrepareScore", Number(e.target.value))} className="mt-4 w-full accent-[#673DE6]" data-testid="input-autoPrepareScore" />
          )}
          <p className="mt-2 text-[12px] text-dim">80 is a sensible start: it matches the Apply now bucket. Nothing is ever submitted for you.</p>
        </div>
      </Section>

      <Section title="Scan schedule" sub="Gulf time only. Turning both off stops the automatic scans. Run now still works.">
        <div className="sm:col-span-2 grid gap-3">
          {(["09:00", "18:00"] as const).map((slot) => {
            const on = d.scheduleSlots.includes(slot);
            return (
              <label key={slot} className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-white px-4 py-3">
                <span>
                  <span className="block text-[14px] font-medium">{slot} Gulf time</span>
                  <span className="text-[12px] text-dim">{slot === "09:00" ? "Morning scan of employer career sites." : "Evening scan of employer career sites."}</span>
                </span>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#673DE6]"
                  checked={on}
                  data-testid={`input-schedule-${slot}`}
                  onChange={() =>
                    set(
                      "scheduleSlots",
                      on ? d.scheduleSlots.filter((item) => item !== slot) : [...d.scheduleSlots, slot].sort(),
                    )
                  }
                />
              </label>
            );
          })}
          <p className="text-[12px] text-dim">In-app alerts only. Phone push is not configured in this build.</p>
          <label className="flex items-center justify-between text-[13.5px]">
            Strong-match alerts
            <input type="checkbox" className="h-4 w-4 accent-[#673DE6]" checked={d.notifyMatches} onChange={(e) => set("notifyMatches", e.target.checked)} data-testid="input-notify-matches" />
          </label>
          <label className="flex items-center justify-between text-[13.5px]">
            Mailbox-draft alerts
            <input type="checkbox" className="h-4 w-4 accent-[#673DE6]" checked={d.notifyDrafts} onChange={(e) => set("notifyDrafts", e.target.checked)} data-testid="input-notify-drafts" />
          </label>
        </div>
      </Section>
    </div>
  );
}
