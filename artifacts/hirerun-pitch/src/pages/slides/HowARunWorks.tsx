export default function HowARunWorks() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] grid grid-cols-12 gap-x-[2vw]">
        <div className="col-span-7 flex flex-col">
          <h2 className="font-display font-semibold text-[3.6vw] leading-tight tracking-tight">
            How a run works
          </h2>
          <div className="mt-[4vh] flex flex-col gap-[2.6vh]">
            <div className="flex items-baseline gap-[1.6vw]">
              <span className="font-mono text-[2vw] text-primary w-[2vw]">1</span>
              <p className="text-[2vw] leading-snug text-pretty"><span className="font-semibold">Discover:</span> new UAE openings from employer job boards (Greenhouse, Lever, Ashby)</p>
            </div>
            <div className="flex items-baseline gap-[1.6vw]">
              <span className="font-mono text-[2vw] text-primary w-[2vw]">2</span>
              <p className="text-[2vw] leading-snug text-pretty"><span className="font-semibold">Score:</span> AI rates fit out of 100, with strengths and honest gaps</p>
            </div>
            <div className="flex items-baseline gap-[1.6vw]">
              <span className="font-mono text-[2vw] text-primary w-[2vw]">3</span>
              <p className="text-[2vw] leading-snug text-pretty"><span className="font-semibold">Ask:</span> if an application needs a fact the CV lacks, the agent asks once</p>
            </div>
            <div className="flex items-baseline gap-[1.6vw]">
              <span className="font-mono text-[2vw] text-primary w-[2vw]">4</span>
              <p className="text-[2vw] leading-snug text-pretty"><span className="font-semibold">Tailor:</span> CV summary, highlights and cover note for each approved role</p>
            </div>
            <div className="flex items-baseline gap-[1.6vw]">
              <span className="font-mono text-[2vw] text-primary w-[2vw]">5</span>
              <p className="text-[2vw] leading-snug text-pretty"><span className="font-semibold">Track:</span> every application from ready to submitted to interview to offer</p>
            </div>
          </div>
        </div>
        <div className="col-span-5 col-start-8 flex flex-col justify-center">
          <div className="rounded-[1.2vw] bg-surface border border-line p-[2vw] flex flex-col">
            <div className="flex items-baseline justify-between">
              <span className="font-display font-semibold text-[2.4vw]">Today</span>
              <span className="font-mono text-[1.5vw] text-muted">Next run 18:00</span>
            </div>
            <div className="mt-[2.4vh] grid grid-cols-2 gap-[1vw]">
              <div className="rounded-[0.8vw] bg-bg border border-line px-[1.2vw] py-[1.6vh]">
                <div className="font-mono text-[3.2vw] leading-none text-text">221</div>
                <div className="mt-[1vh] text-[1.5vw] text-muted">roles scanned</div>
              </div>
              <div className="rounded-[0.8vw] bg-primary px-[1.2vw] py-[1.6vh]">
                <div className="font-mono text-[3.2vw] leading-none text-bg">13</div>
                <div className="mt-[1vh] text-[1.5vw] text-bg">matches</div>
              </div>
            </div>
            <div className="mt-[2.4vh] flex items-center justify-between border-t border-line pt-[1.8vh]">
              <span className="text-[1.6vw]">Tamara</span>
              <span className="font-mono text-[1.6vw] text-soft">Ready</span>
            </div>
            <div className="mt-[1.4vh] flex items-center justify-between border-t border-line pt-[1.8vh]">
              <span className="text-[1.6vw]">Careem</span>
              <span className="font-mono text-[1.6vw] text-accent">Question</span>
            </div>
            <div className="mt-[1.4vh] flex items-center justify-between border-t border-line pt-[1.8vh]">
              <span className="text-[1.6vw]">Aldar</span>
              <span className="font-mono text-[1.6vw] text-mint">Submitted</span>
            </div>
          </div>
          <p className="mt-[1.6vh] text-[1.5vw] text-muted">Illustrative Today dashboard</p>
        </div>
      </div>
    </div>
  );
}
