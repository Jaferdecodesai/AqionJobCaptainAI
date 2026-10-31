import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Wordmark } from "@/components/hr";
import { cn } from "@/lib/utils";

const base = import.meta.env.BASE_URL;
const TOTAL = 15;
const slideSrc = (n: number) => `${base}pitch/slide-${String(n).padStart(2, "0")}.jpg`;
const pdfHref = `${base}pitch/HireRun-Pitch-Deck.pdf`;
const pages = Array.from({ length: TOTAL }, (_, i) => i + 1);

export function PitchDeckViewer() {
  const [page, setPage] = useState(1);
  const go = useCallback((n: number) => setPage(Math.min(TOTAL, Math.max(1, n))), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(page + 1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, go]);

  useEffect(() => {
    if (page < TOTAL) new Image().src = slideSrc(page + 1);
  }, [page]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mono text-[11px] uppercase tracking-[0.12em] text-dim">Investor pitch</div>
          <h1 className="mt-2 text-[28px] font-medium tracking-[-0.02em] md:text-[34px]">
            HireRun pitch deck <span className="serif text-sand">by AqionLabs</span>
          </h1>
        </div>
        <a href={pdfHref} download className="hr-btn hr-btn-primary" data-testid="link-download-pitch">
          <Download size={15} /> Download PDF
        </a>
      </div>

      <div className="hr-card mx-auto w-full max-w-[max(560px,calc((100dvh-300px)*16/9))] overflow-hidden !rounded-[18px] p-0">
        <div className="relative aspect-video w-full bg-[#0B0D12]">
          <img
            key={page}
            src={slideSrc(page)}
            alt={`HireRun pitch deck, slide ${page} of ${TOTAL}`}
            className="absolute inset-0 h-full w-full object-contain"
            data-testid="img-pitch-slide"
          />
          <button
            type="button"
            onClick={() => go(page - 1)}
            disabled={page === 1}
            aria-label="Previous slide"
            className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize disabled:cursor-default"
            data-testid="button-pitch-prev-area"
          />
          <button
            type="button"
            onClick={() => go(page + 1)}
            disabled={page === TOTAL}
            aria-label="Next slide"
            className="absolute inset-y-0 right-0 w-1/3 cursor-e-resize disabled:cursor-default"
            data-testid="button-pitch-next-area"
          />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => go(page - 1)} disabled={page === 1} data-testid="button-pitch-prev">
            <ChevronLeft size={15} /> Previous
          </button>
          <span className="mono text-[12px] text-dim" data-testid="text-pitch-page">
            {String(page).padStart(2, "0")} / {TOTAL}
          </span>
          <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => go(page + 1)} disabled={page === TOTAL} data-testid="button-pitch-next">
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2" aria-label="All slides">
        {pages.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => go(n)}
            aria-label={`Go to slide ${n}`}
            aria-current={n === page}
            className={cn(
              "relative aspect-video w-[132px] shrink-0 overflow-hidden rounded-[10px] border transition-colors",
              n === page ? "border-indigo" : "border-line opacity-60 hover:opacity-100",
            )}
            data-testid={`button-pitch-thumb-${n}`}
          >
            <img src={slideSrc(n)} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="mono absolute bottom-1 right-1.5 rounded bg-black/60 px-1 text-[10px] text-white">{n}</span>
          </button>
        ))}
      </div>
      <p className="text-[12px] text-dim">Use the arrow keys or click the left and right sides of a slide to move through the deck.</p>
    </div>
  );
}

/** Public version for visitors who are not signed in. */
export function PublicPitchPage() {
  return (
    <div className="min-h-[100dvh]">
      <header className="hr-glass sticky top-0 z-40 border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 md:px-8">
          <Link href="/"><Wordmark /></Link>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="hr-btn hr-btn-ghost hr-btn-sm">Sign in</Link>
            <Link href="/sign-up" className="hr-btn hr-btn-primary hr-btn-sm">Start free setup</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-5 pb-16 pt-10 md:px-8">
        <PitchDeckViewer />
      </main>
    </div>
  );
}
