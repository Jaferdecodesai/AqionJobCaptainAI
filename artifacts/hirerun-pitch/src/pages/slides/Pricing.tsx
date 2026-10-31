export default function Pricing() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] flex flex-col">
        <h2 className="font-display font-semibold text-[3.6vw] leading-tight tracking-tight">
          Simple monthly pricing in AED
        </h2>
        <div className="mt-[5vh] grid grid-cols-2 gap-x-[2.4vw] flex-1">
          <div className="rounded-[1.2vw] bg-surface border border-line p-[2.6vw] flex flex-col">
            <span className="font-display font-semibold text-[2.4vw]">Single Portal</span>
            <div className="mt-[2vh] flex items-baseline gap-[1vw]">
              <span className="font-display font-semibold text-[6.4vw] leading-none tracking-tight">AED 50</span>
              <span className="text-[2vw] text-muted">/month</span>
            </div>
            <p className="mt-auto text-[2vw] leading-snug text-pretty">One of Indeed, Naukrigulf or Bayt, up to 20 applications a day including emails</p>
          </div>
          <div className="rounded-[1.2vw] bg-primary p-[2.6vw] flex flex-col text-bg">
            <span className="font-display font-semibold text-[2.4vw]">All Portals</span>
            <div className="mt-[2vh] flex items-baseline gap-[1vw]">
              <span className="font-display font-semibold text-[6.4vw] leading-none tracking-tight">AED 100</span>
              <span className="text-[2vw]">/month</span>
            </div>
            <p className="mt-auto text-[2vw] leading-snug text-pretty">Indeed, Naukrigulf, Bayt and LinkedIn, up to 20 a day per portal</p>
          </div>
        </div>
        <p className="mt-[4vh] font-serif italic text-[2.8vw] leading-none text-accent">
          Company career sites included in both plans
        </p>
      </div>
    </div>
  );
}
