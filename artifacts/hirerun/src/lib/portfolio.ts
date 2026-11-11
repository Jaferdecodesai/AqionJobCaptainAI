import { useEffect } from "react";
import type { PortfolioContent } from "@workspace/api-client-react";

export const emptyPortfolio = (): PortfolioContent => ({
  fullName: "",
  headline: "",
  location: "",
  email: "",
  website: "",
  linkedin: "",
  github: "",
  avatarUrl: "",
  summary: "",
  skills: [],
  achievements: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
});

/** Fill any missing keys so the server always receives the full required shape. */
export function normalizePortfolio(c: Partial<PortfolioContent> | null | undefined): PortfolioContent {
  const base = emptyPortfolio();
  if (!c) return base;
  return {
    ...base,
    ...c,
    skills: c.skills ?? [],
    achievements: c.achievements ?? [],
    experience: (c.experience ?? []).map((e) => ({ title: e.title ?? "", company: e.company ?? "", period: e.period ?? "", highlights: e.highlights ?? [] })),
    projects: (c.projects ?? []).map((p) => ({ name: p.name ?? "", role: p.role ?? "", description: p.description ?? "", technologies: p.technologies ?? [], outcome: p.outcome ?? "", url: p.url ?? "" })),
    education: (c.education ?? []).map((e) => ({ qualification: e.qualification ?? "", institution: e.institution ?? "", period: e.period ?? "" })),
    certifications: c.certifications ?? [],
  };
}

/** Drop blank list rows so empty placeholders are never saved or published. */
export function cleanPortfolio(c: PortfolioContent): PortfolioContent {
  const t = (s: string) => s.trim();
  const list = (a: string[]) => a.map(t).filter(Boolean);
  return {
    ...c,
    fullName: t(c.fullName),
    headline: t(c.headline),
    location: t(c.location),
    email: t(c.email),
    website: t(c.website),
    linkedin: t(c.linkedin),
    github: t(c.github),
    avatarUrl: t(c.avatarUrl),
    summary: c.summary.trim(),
    skills: list(c.skills),
    achievements: list(c.achievements),
    certifications: list(c.certifications),
    experience: c.experience
      .map((e) => ({ title: t(e.title), company: t(e.company), period: t(e.period), highlights: list(e.highlights) }))
      .filter((e) => e.title || e.company || e.highlights.length),
    projects: c.projects
      .map((p) => ({ name: t(p.name), role: t(p.role), description: p.description.trim(), technologies: list(p.technologies), outcome: p.outcome.trim(), url: t(p.url) }))
      .filter((p) => p.name || p.description),
    education: c.education.map((e) => ({ qualification: t(e.qualification), institution: t(e.institution), period: t(e.period) })).filter((e) => e.qualification || e.institution),
  };
}

const isHttps = (u: string) => {
  if (!u.trim()) return true;
  try {
    return new URL(u.trim()).protocol === "https:";
  } catch {
    return false;
  }
};

export type PortfolioErrors = Partial<Record<string, string>>;

export function validatePortfolio(c: PortfolioContent): PortfolioErrors {
  const e: PortfolioErrors = {};
  if (!c.fullName.trim()) e.fullName = "Your name is required.";
  if (!c.headline.trim()) e.headline = "A headline is required.";
  if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) e.email = "That email does not look right.";
  for (const k of ["website", "linkedin", "github", "avatarUrl"] as const) if (!isHttps(c[k])) e[k] = "Use a full https:// link.";
  c.projects.forEach((p, i) => { if (!isHttps(p.url)) e[`project-${i}`] = "Project link must start with https://"; });
  return e;
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{2,59}$/;

export function publicPortfolioUrl(slug: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${window.location.origin}${base}/p/${slug}`;
}

/** Download a vCard built only from what the owner chose to publish. */
export function downloadVCard(c: PortfolioContent) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${esc(c.fullName)}`, `TITLE:${esc(c.headline)}`];
  if (c.location) lines.push(`ADR;TYPE=WORK:;;;${esc(c.location)};;;`);
  if (c.email) lines.push(`EMAIL;TYPE=INTERNET:${c.email}`);
  for (const u of [c.website, c.linkedin, c.github]) if (u) lines.push(`URL:${u}`);
  lines.push("END:VCARD");
  const blob = new Blob([lines.join("\r\n")], { type: "text/vcard" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${slugify(c.fullName) || "contact"}.vcf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Page title and meta description for a route. Restores the previous values on unmount. */
export function usePageMeta(title: string, description: string, noindex = false) {
  useEffect(() => {
    if (!noindex) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [noindex]);
  useEffect(() => {
    const prevTitle = document.title;
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement("meta");
      tag.name = "description";
      document.head.appendChild(tag);
    }
    const prevDesc = tag.content;
    document.title = title;
    tag.content = description;
    return () => {
      document.title = prevTitle;
      if (tag) tag.content = prevDesc;
    };
  }, [title, description]);
}
