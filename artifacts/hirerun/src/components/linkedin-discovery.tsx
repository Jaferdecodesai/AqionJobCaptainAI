import { useEffect, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListEmailsQueryKey,
  getListOutreachQueryKey,
  useCreateEmail,
  useCreateOutreach,
  type Outreach,
} from "@workspace/api-client-react";
import { ScoreRing } from "@/components/hr";
import { errMsg } from "@/lib/api";
import { gulfDateTime } from "@/lib/format";
import { LOW_FIT_NOTE } from "@/lib/fit";
import { useToast } from "@/hooks/use-toast";

export interface DiscoveredPost {
  posterName: string | null;
  company: string | null;
  role: string | null;
  location: string | null;
  url: string;
  postedAt: string | null;
  contactEmail: string | null;
  text: string;
  score: number;
  verdict: string;
  lowFit: boolean;
}

interface DiscoveryPayload {
  enabled: boolean;
  message: string | null;
  posts?: DiscoveredPost[];
  error?: string;
}

async function readDiscovery(res: Response): Promise<DiscoveryPayload> {
  const body = (await res.json().catch(() => ({}))) as DiscoveryPayload;
  if (!res.ok) {
    throw new Error(body.error || "Could not search LinkedIn posts.");
  }
  return body;
}

export function LinkedInDiscovery({ onPrepared }: { onPrepared: (outreach: Outreach) => void }) {
  const create = useCreateOutreach();
  const email = useCreateEmail();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [status, setStatus] = useState<DiscoveryPayload | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [posts, setPosts] = useState<DiscoveredPost[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [preparingUrl, setPreparingUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/linkedin-posts")
      .then(readDiscovery)
      .then((body) => {
        if (!cancelled) setStatus(body);
      })
      .catch((err: unknown) => {
        if (!cancelled) setStatusError(err instanceof Error ? err.message : "Could not check LinkedIn search.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const search = async () => {
    setSearching(true);
    setStatusError(null);
    try {
      const body = await readDiscovery(await fetch("/api/linkedin-posts/discover", { method: "POST" }));
      setStatus(body);
      setPosts(body.posts ?? []);
    } catch (err) {
      toast({ title: "Could not search", description: err instanceof Error ? err.message : "Try again." });
    } finally {
      setSearching(false);
    }
  };

  const prepare = async (post: DiscoveredPost) => {
    setPreparingUrl(post.url);
    try {
      const outreach = await create.mutateAsync({ data: { kind: "hiring_post", text: post.text, url: post.url } });
      if (outreach.contactEmail) {
        await email.mutateAsync({ data: { outreachId: outreach.id, toEmail: outreach.contactEmail } });
        qc.invalidateQueries({ queryKey: getListEmailsQueryKey() });
        toast({ title: "Draft ready", description: "Tailored CV and cover letter are in Drafts. Nothing was sent." });
      } else {
        toast({
          title: "Message drafted",
          description: "This post has no email address, so JobCaptain saved a direct message. Nothing was sent.",
        });
      }
      qc.setQueryData<Outreach[]>(getListOutreachQueryKey(), (old) => [outreach, ...(old ?? []).filter((row) => row.id !== outreach.id)]);
      onPrepared(outreach);
    } catch (err) {
      toast({ title: "Could not prepare that draft", description: errMsg(err) });
    } finally {
      setPreparingUrl(null);
    }
  };

  const enabled = status?.enabled === true;
  const busy = searching || create.isPending || email.isPending;

  return (
    <section className="hr-card mb-4 p-5 md:p-7" data-testid="card-linkedin-discovery">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px]">Find LinkedIn hiring posts</h2>
          <p className="mt-1 max-w-xl text-[13px] text-dim">
            Public posts from the last 7 days for your target roles in the UAE. Not the Jobs tab. A post you keep is scored and drafted the same way as one you paste. Nothing is sent.
          </p>
        </div>
        <button
          type="button"
          className="hr-btn hr-btn-primary"
          disabled={!enabled || busy}
          onClick={search}
          data-testid="button-find-linkedin-posts"
        >
          <Search size={14} /> {searching ? "Searching" : "Search the last 7 days"}
        </button>
      </div>
      {statusError && <p className="mt-4 text-[13px] text-dim">{statusError}</p>}
      {status && !status.enabled && (
        <p className="mt-4 text-[13px] leading-relaxed text-dim" data-testid="text-linkedin-discovery-off">
          {status.message}
        </p>
      )}
      {status?.enabled && status.message && (
        <p className="mt-4 text-[12.5px] text-dim" data-testid="text-linkedin-discovery-note">
          {status.message}
        </p>
      )}
      {status?.enabled && posts && posts.length === 0 && (
        <p className="mt-4 text-[13px] text-dim" data-testid="text-linkedin-discovery-empty">
          No hiring posts in the last 7 days for those roles.
        </p>
      )}
      {posts && posts.length > 0 && (
        <div className="mt-5 grid gap-3" data-testid="list-discovered-posts">
          {posts.map((post) => (
            <article key={post.url} className="rounded-[16px] border border-[#DEDEE2] p-4" data-testid="row-discovered-post">
              <div className="flex items-start gap-3">
                <ScoreRing score={post.score} size={52} stroke={4} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-medium">{post.role ?? "Hiring post"}</h3>
                  <p className="mt-0.5 text-[12.5px] text-dim">
                    {[post.company, post.location, post.postedAt ? gulfDateTime(post.postedAt) : "Date not on the snippet"].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-1 text-[12.5px] text-dim">
                    {[post.posterName, post.contactEmail].filter(Boolean).join(" · ") || "No poster name on the snippet"}
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed">{post.verdict}</p>
                  {post.lowFit && (
                    <p className="mt-2 text-[12.5px] leading-relaxed text-dim" data-testid="note-discovered-low-fit">
                      {LOW_FIT_NOTE}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={post.url} target="_blank" rel="noreferrer" className="hr-btn hr-btn-sm">
                      <ExternalLink size={12} /> Open post
                    </a>
                    <button
                      type="button"
                      className="hr-btn hr-btn-sm hr-btn-primary"
                      disabled={busy}
                      onClick={() => prepare(post)}
                      data-testid="button-prepare-discovered-draft"
                    >
                      {preparingUrl === post.url ? "Preparing draft" : "Prepare draft"}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
