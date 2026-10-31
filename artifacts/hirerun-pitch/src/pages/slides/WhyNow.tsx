export default function WhyNow() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] flex flex-col">
        <h2 className="font-display font-semibold text-[5.4vw] leading-none tracking-tight">
          Why now, why us
        </h2>
        <div className="mt-auto flex flex-col">
          <div className="grid grid-cols-12 gap-x-[2vw] border-t border-line py-[3vh]">
            <span className="col-span-3 font-mono text-[1.6vw] uppercase tracking-[0.1em] text-soft pt-[0.4vh]">Why now</span>
            <p className="col-span-9 text-[2.2vw] leading-snug text-pretty">AI can now read a CV and a job post as well as a junior recruiter, at a fraction of the cost</p>
          </div>
          <div className="grid grid-cols-12 gap-x-[2vw] border-t border-line py-[3vh]">
            <span className="col-span-3 font-mono text-[1.6vw] uppercase tracking-[0.1em] text-soft pt-[0.4vh]">Why now</span>
            <p className="col-span-9 text-[2.2vw] leading-snug text-pretty">UAE hiring runs through employer ATS boards that are public and structured</p>
          </div>
          <div className="grid grid-cols-12 gap-x-[2vw] border-t border-line py-[3vh]">
            <span className="col-span-3 font-mono text-[1.6vw] uppercase tracking-[0.1em] text-accent pt-[0.4vh]">Why us</span>
            <p className="col-span-9 text-[2.2vw] leading-snug text-pretty">Built by Aqion Labs, based in the UAE</p>
          </div>
          <div className="grid grid-cols-12 gap-x-[2vw] border-t border-b border-line py-[3vh]">
            <span className="col-span-3 font-mono text-[1.6vw] uppercase tracking-[0.1em] text-accent pt-[0.4vh]">Why us</span>
            <p className="col-span-9 text-[2.2vw] leading-snug text-muted">[Team and traction details to add]</p>
          </div>
        </div>
      </div>
    </div>
  );
}
