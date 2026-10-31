export default function StageOne() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] grid grid-cols-12 gap-x-[2vw]">
        <div className="col-span-7 flex flex-col">
          <h2 className="font-display font-semibold text-[3.6vw] leading-tight tracking-tight">
            Stage 1 is built and running
          </h2>
          <div className="mt-auto flex flex-col">
            <div className="border-t border-line py-[2.4vh]">
              <p className="text-[2vw] leading-snug text-pretty">Sign-in, onboarding, up to 3 CVs per user, answer bank</p>
            </div>
            <div className="border-t border-line py-[2.4vh]">
              <p className="text-[2vw] leading-snug text-pretty">18 UAE employers tracked, including Careem, Tamara, Aldar, Binance, Deliveroo, Ziina</p>
            </div>
            <div className="border-t border-line py-[2.4vh]">
              <p className="text-[2vw] leading-snug text-pretty">About 220 live UAE openings scanned per run</p>
            </div>
            <div className="border-t border-line pt-[2.4vh]">
              <p className="text-[2vw] leading-snug text-pretty">In testing, one run scored 25 openings and surfaced 13 matches in under a minute</p>
            </div>
          </div>
        </div>
        <div className="col-span-5 col-start-8 flex flex-col justify-center">
          <div className="rounded-[1.2vw] bg-surface border border-line p-[2.2vw] flex flex-col">
            <div className="flex items-start justify-between gap-[1vw]">
              <div className="flex flex-col">
                <span className="font-display font-semibold text-[2.2vw] leading-tight">Product Analyst</span>
                <span className="mt-[0.8vh] text-[1.6vw] text-muted">Tamara · Dubai</span>
              </div>
              <div className="flex items-baseline">
                <span className="font-mono text-[7vw] leading-none text-primary">84</span>
                <span className="font-mono text-[1.6vw] text-muted">/100</span>
              </div>
            </div>
            <div className="mt-[3vh] border-t border-line pt-[2vh]">
              <span className="font-mono text-[1.5vw] uppercase tracking-[0.1em] text-mint">Strengths</span>
              <p className="mt-[1vh] text-[1.6vw] leading-snug">SQL and dashboard work at a payments company</p>
            </div>
            <div className="mt-[2vh] border-t border-line pt-[2vh]">
              <span className="font-mono text-[1.5vw] uppercase tracking-[0.1em] text-accent">Honest gap</span>
              <p className="mt-[1vh] text-[1.6vw] leading-snug">No Arabic listed on the CV</p>
            </div>
          </div>
          <p className="mt-[1.6vh] text-[1.5vw] text-muted">Illustrative match card</p>
        </div>
      </div>
    </div>
  );
}
