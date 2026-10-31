export default function Roadmap() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] flex flex-col">
        <h2 className="font-display font-semibold text-[3.6vw] leading-tight tracking-tight">
          Roadmap
        </h2>
        <div className="relative mt-[8vh] h-[2vh]">
          <div className="absolute left-0 right-0 top-1/2 h-[0.3vh] -translate-y-1/2 bg-line" />
          <div className="absolute left-0 w-[30.1vw] top-1/2 h-[0.5vh] -translate-y-1/2 bg-primary" />
          <div className="absolute left-0 top-0 w-[2vh] h-[2vh] rounded-full bg-primary" />
          <div className="absolute left-[30.1vw] top-0 w-[2vh] h-[2vh] rounded-full bg-bg border-[0.3vh] border-soft" />
          <div className="absolute left-[60.3vw] top-0 w-[2vh] h-[2vh] rounded-full bg-bg border-[0.3vh] border-muted" />
        </div>
        <div className="mt-[4vh] grid grid-cols-3 gap-x-[2.4vw] flex-1">
          <div className="flex flex-col">
            <span className="font-serif italic text-[10vw] leading-[0.8] text-primary">1</span>
            <div className="mt-[3vh] flex items-center gap-[1vw]">
              <span className="font-display font-semibold text-[2.4vw]">Stage 1</span>
              <span className="rounded-full bg-primary px-[1vw] py-[0.4vh] font-mono text-[1.5vw] text-bg">live</span>
            </div>
            <p className="mt-[2vh] text-[2vw] leading-snug text-pretty">discovery, AI matching, truthful tailoring, approvals, tracker</p>
          </div>
          <div className="flex flex-col">
            <span className="font-serif italic text-[10vw] leading-[0.8] text-soft">2</span>
            <span className="mt-[3vh] font-display font-semibold text-[2.4vw]">Stage 2</span>
            <p className="mt-[2vh] text-[2vw] leading-snug text-pretty">auto-submission on approval, Gmail send-only outreach</p>
          </div>
          <div className="flex flex-col">
            <span className="font-serif italic text-[10vw] leading-[0.8] text-accent">3</span>
            <span className="mt-[3vh] font-display font-semibold text-[2.4vw]">Stage 3</span>
            <p className="mt-[2vh] text-[2vw] leading-snug text-pretty">Stripe billing, Bayt, Naukrigulf and Indeed, LinkedIn assist extension, WhatsApp alerts</p>
          </div>
        </div>
      </div>
    </div>
  );
}
