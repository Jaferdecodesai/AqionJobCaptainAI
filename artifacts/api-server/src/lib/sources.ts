import type { EmployerRow } from "@workspace/db";

export type JobSource = "greenhouse" | "lever" | "ashby";

export interface FetchedJob {
  externalId: string;
  title: string;
  location: string;
  department: string | null;
  workMode: "onsite" | "hybrid" | "remote" | null;
  url: string;
  description: string;
  postedAt: Date | null;
}

const UAE_KEYWORDS = [
  "dubai",
  "abu dhabi",
  "abudhabi",
  "sharjah",
  "ajman",
  "ras al khaimah",
  "fujairah",
  "umm al quwain",
  "united arab emirates",
  "uae",
];

export function isUaeLocation(text: string): boolean {
  const t = text.toLowerCase();
  return UAE_KEYWORDS.some((k) =>
    k === "uae" ? /\buae\b/.test(t) : t.includes(k),
  );
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
  "&rsquo;": "'",
  "&lsquo;": "'",
  "&ldquo;": '"',
  "&rdquo;": '"',
  "&ndash;": "-",
  "&mdash;": "-",
  "&bull;": "-",
};

function decodeEntities(s: string): string {
  return s
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? " ")
    .replace(/&#(\d+);/g, (_m, d) => String.fromCharCode(Number(d)));
}

export function htmlToText(html: string): string {
  // Greenhouse content is HTML-escaped once, so decode first, then strip tags.
  const decoded = decodeEntities(html);
  return decodeEntities(
    decoded
      .replace(/<(br|\/p|\/li|\/h[1-6]|\/div)[^>]*>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

function normaliseWorkMode(v: unknown): FetchedJob["workMode"] {
  const s = String(v ?? "").toLowerCase();
  if (s.includes("remote")) return "remote";
  if (s.includes("hybrid")) return "hybrid";
  if (s.includes("onsite") || s.includes("on-site") || s.includes("in office"))
    return "onsite";
  return null;
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": "AqionJobCaptainAI/1.0 (+job discovery)" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res.json();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function fetchGreenhouse(slug: string): Promise<FetchedJob[]> {
  const data = (await getJson(
    `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`,
  )) as any;
  const jobs: any[] = Array.isArray(data?.jobs) ? data.jobs : [];
  return jobs
    .filter((j) => isUaeLocation(String(j?.location?.name ?? "")))
    .map((j) => ({
      externalId: String(j.id),
      title: String(j.title ?? "").trim(),
      location: String(j.location?.name ?? ""),
      department: j.departments?.[0]?.name ?? null,
      workMode: normaliseWorkMode(j.location?.name),
      url: String(j.absolute_url ?? ""),
      description: htmlToText(String(j.content ?? "")),
      postedAt: j.first_published
        ? new Date(j.first_published)
        : j.updated_at
          ? new Date(j.updated_at)
          : null,
    }));
}

async function fetchLever(slug: string): Promise<FetchedJob[]> {
  const data = (await getJson(
    `https://api.lever.co/v0/postings/${slug}?mode=json`,
  )) as any;
  const jobs: any[] = Array.isArray(data) ? data : [];
  return jobs
    .filter((j) => {
      const locs = [
        j?.categories?.location,
        ...(Array.isArray(j?.categories?.allLocations)
          ? j.categories.allLocations
          : []),
        j?.country === "AE" ? "uae" : "",
      ].join(" ");
      return isUaeLocation(locs);
    })
    .map((j) => {
      const lists = Array.isArray(j.lists)
        ? j.lists
            .map(
              (l: any) =>
                `${l.text}\n${htmlToText(String(l.content ?? ""))}`,
            )
            .join("\n\n")
        : "";
      return {
        externalId: String(j.id),
        title: String(j.text ?? "").trim(),
        location: String(j.categories?.location ?? "UAE"),
        department: j.categories?.team ?? j.categories?.department ?? null,
        workMode: normaliseWorkMode(j.workplaceType),
        url: String(j.hostedUrl ?? ""),
        description: [j.descriptionPlain, lists, j.additionalPlain]
          .filter(Boolean)
          .join("\n\n")
          .trim(),
        postedAt: j.createdAt ? new Date(Number(j.createdAt)) : null,
      };
    });
}

async function fetchAshby(slug: string): Promise<FetchedJob[]> {
  const data = (await getJson(
    `https://api.ashbyhq.com/posting-api/job-board/${slug}`,
  )) as any;
  const jobs: any[] = Array.isArray(data?.jobs) ? data.jobs : [];
  return jobs
    .filter((j) => j?.isListed !== false)
    .filter((j) => {
      const locs = JSON.stringify([
        j?.location,
        j?.secondaryLocations,
        j?.address,
      ]);
      return isUaeLocation(locs);
    })
    .map((j) => ({
      externalId: String(j.id),
      title: String(j.title ?? "").trim(),
      location: String(j.location ?? "UAE"),
      department: j.department ?? j.team ?? null,
      workMode: j.isRemote ? "remote" : normaliseWorkMode(j.workplaceType),
      url: String(j.jobUrl ?? j.applyUrl ?? ""),
      description: String(
        j.descriptionPlain ?? htmlToText(String(j.descriptionHtml ?? "")),
      ).trim(),
      postedAt: j.publishedAt ? new Date(j.publishedAt) : null,
    }));
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function fetchEmployerJobs(
  employer: Pick<EmployerRow, "source" | "slug">,
): Promise<FetchedJob[]> {
  switch (employer.source as JobSource) {
    case "greenhouse":
      return fetchGreenhouse(employer.slug);
    case "lever":
      return fetchLever(employer.slug);
    case "ashby":
      return fetchAshby(employer.slug);
    default:
      throw new Error(`Unknown source ${employer.source}`);
  }
}
