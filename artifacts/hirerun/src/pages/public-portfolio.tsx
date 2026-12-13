import { useParams } from "wouter";
import { Link2Off, RotateCw } from "lucide-react";
import { getGetPublicPortfolioQueryKey, useGetPublicPortfolio } from "@workspace/api-client-react";
import { Skel, Wordmark } from "@/components/hr";
import { PortfolioView } from "@/components/portfolio-view";
import { errStatus } from "@/lib/api";
import { usePageMeta } from "@/lib/portfolio";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function PublicPortfolio() {
  const params = useParams<{ slug: string }>();
  const slug = (params.slug ?? "").toLowerCase();
  const q = useGetPublicPortfolio(slug, { query: { enabled: !!slug, retry: false, refetchOnWindowFocus: false, queryKey: getGetPublicPortfolioQueryKey(slug) } });
  const c = q.data?.content;
  usePageMeta(c ? `${c.fullName} · ${c.headline}` : "Portfolio · Aqion JobHunter AI", c ? `${c.fullName}: ${c.headline}. Portfolio published with Aqion JobHunter AI.` : "A portfolio published with Aqion JobHunter AI.", true);
  const notFound = q.isError && (errStatus(q.error) === 404 || errStatus(q.error) === 410);

  return (
    <div className="min-h-[100dvh] px-4 pb-16 pt-5 md:px-8 md:pt-8">
      <div className="no-print mx-auto mb-6 flex max-w-[960px] items-center justify-between">
        <a href={basePath || "/"} data-testid="link-public-home"><Wordmark size={24} /></a>
        <span className="text-[11.5px] text-dim">Portfolio Vitae</span>
      </div>
      <main className="mx-auto max-w-[960px]">
        {q.isLoading ? (
          <div className="hr-card p-8" data-testid="loading-public-portfolio">
            <div className="flex items-center gap-5"><Skel className="h-24 w-24 !rounded-[22px]" /><div className="flex-1"><Skel className="h-8 w-1/2" /><Skel className="mt-3 h-4 w-2/3" /></div></div>
            <Skel className="mt-8 h-4 w-full" /><Skel className="mt-2 h-4 w-5/6" /><Skel className="mt-2 h-4 w-3/4" />
          </div>
        ) : notFound || (!q.isError && !q.data) ? (
          <div className="hr-card flex flex-col items-center px-6 py-16 text-center" data-testid="state-portfolio-unavailable">
            <span className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-pink-soft text-pink-deep"><Link2Off size={22} /></span>
            <h1 className="text-[26px]">This portfolio is not available</h1>
            <p className="mt-3 max-w-md text-[14px] text-dim">The link may be mistyped, or the owner has unpublished or deleted it. Only the owner can make it public again.</p>
          </div>
        ) : q.isError ? (
          <div className="hr-card flex flex-col items-center px-6 py-16 text-center" data-testid="state-portfolio-error">
            <h1 className="text-[22px]">This page could not load</h1>
            <p className="mt-2 text-[14px] text-dim">Check your connection and try again.</p>
            <button className="hr-btn mt-5" onClick={() => q.refetch()} data-testid="button-retry-public"><RotateCw size={14} /> Retry</button>
          </div>
        ) : q.data ? (
          <PortfolioView content={q.data.content} publishedAt={q.data.publishedAt} />
        ) : null}
      </main>
      <footer className="no-print mx-auto mt-8 flex max-w-[960px] flex-wrap items-center justify-between gap-2 text-[11.5px] text-dim">
        <span>Built with Aqion JobHunter AI. The owner wrote and approved this content.</span>
        <span className="flex gap-3"><a href={`${basePath}/privacy`} className="hover:text-text" data-testid="link-public-privacy">Privacy</a><a href={`${basePath}/terms`} className="hover:text-text" data-testid="link-public-terms">Terms</a></span>
      </footer>
    </div>
  );
}
