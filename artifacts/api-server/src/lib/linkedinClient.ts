import { parseLinkedInSearchPayload, redactSecrets, type LinkedInPost } from "./linkedinPosts";
import { logger } from "./logger";

export interface LinkedInSession {
  liAt: string;
  jsessionId: string;
}

const SEARCH =
  "https://www.linkedin.com/voyager/api/search/blended?count=10&filters=List(resultType-%3ECONTENT)&origin=GLOBAL_SEARCH_HEADER&q=all&start=0&keywords=";

/**
 * Reads the operator's own LinkedIn session from the environment.
 * The cookie values are not returned to logs.
 */
export function linkedInSessionFromEnv(env: NodeJS.ProcessEnv = process.env): LinkedInSession | null {
  const liAt = env.AQION_LINKEDIN_LI_AT?.trim() ?? "";
  if (!liAt) return null;
  return { liAt, jsessionId: env.AQION_LINKEDIN_JSESSIONID?.trim() ?? "" };
}

export function sessionSecrets(session: LinkedInSession | null): string[] {
  if (!session) return [];
  return [session.liAt, session.jsessionId].filter((value) => value.length >= 6);
}

export async function discoverLinkedInPosts(input: {
  session: LinkedInSession;
  query: string;
  targets: string[];
  score: (text: string, targets: string[]) => number;
  fetchImpl?: typeof fetch;
}): Promise<LinkedInPost[]> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const keywords = input.query.trim().slice(0, 120);
  if (!keywords) return [];
  let body: unknown;
  try {
    const res = await fetchImpl(`${SEARCH}${encodeURIComponent(keywords)}`, {
      headers: linkedInHeaders(input.session),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      logger.warn({ status: res.status }, "LinkedIn post search was refused");
      return [];
    }
    body = await res.json();
  } catch (err) {
    logger.warn({ message: redactSecrets(err instanceof Error ? err.message : "LinkedIn search failed", sessionSecrets(input.session)) }, "LinkedIn post search failed");
    return [];
  }
  return parseLinkedInSearchPayload(body).map((post) => ({
    ...post,
    score: input.score(`${post.role} ${post.company}`, input.targets),
  }));
}

export async function sendLinkedInDm(input: {
  session: LinkedInSession;
  posterProfileUrl: string;
  text: string;
  fetchImpl?: typeof fetch;
}): Promise<{ id: string }> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const slug = profileSlug(input.posterProfileUrl);
  if (!slug) throw new Error("Poster profile URL is not a LinkedIn /in/ link");
  const headers = linkedInHeaders(input.session);
  const profile = await fetchImpl(
    `https://www.linkedin.com/voyager/api/identity/dash/profiles?q=memberIdentity&memberIdentity=${encodeURIComponent(slug)}`,
    { headers, signal: AbortSignal.timeout(20_000) },
  );
  if (!profile.ok) throw new Error(`LinkedIn profile lookup failed (${profile.status})`);
  const profileBody = (await profile.json()) as { elements?: { entityUrn?: string }[] };
  const recipientUrn = profileBody.elements?.find((row) => typeof row.entityUrn === "string")?.entityUrn;
  if (!recipientUrn) throw new Error("LinkedIn profile lookup did not return a member id");
  const me = await fetchImpl("https://www.linkedin.com/voyager/api/me", { headers, signal: AbortSignal.timeout(20_000) });
  if (!me.ok) throw new Error(`LinkedIn session lookup failed (${me.status})`);
  const meBody = (await me.json()) as { miniProfile?: { entityUrn?: string } };
  const mailboxUrn = meBody.miniProfile?.entityUrn;
  if (!mailboxUrn) throw new Error("LinkedIn session lookup did not return the signed-in member");
  const created = await fetchImpl(
    "https://www.linkedin.com/voyager/api/voyagerMessagingDashMessengerMessages?action=createMessage",
    {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({
        message: { body: { attributes: [], text: input.text.slice(0, 1500) }, renderContentUnions: [] },
        mailboxUrn,
        trackingId: crypto.randomUUID(),
        dedupeByClientGeneratedToken: false,
        hostRecipientUrns: [recipientUrn],
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!created.ok) throw new Error(`LinkedIn message was refused (${created.status})`);
  return { id: `dm-${slug}` };
}

function profileSlug(url: string): string {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const inAt = parts.indexOf("in");
    return inAt >= 0 ? (parts[inAt + 1] ?? "") : "";
  } catch {
    return "";
  }
}

function linkedInHeaders(session: LinkedInSession): Record<string, string> {
  const csrf = session.jsessionId.replace(/^"|"$/g, "");
  const cookie = [`li_at=${session.liAt}`, csrf ? `JSESSIONID="${csrf}"` : ""].filter(Boolean).join("; ");
  return {
    accept: "application/vnd.linkedin.normalized+json+2.1",
    cookie,
    "csrf-token": csrf,
    "x-restli-protocol-version": "2.0.0",
    "user-agent": "AqionJobCaptainAI/1.0",
  };
}
