export default function Approach() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute left-0 top-0 w-full h-[46vh] bg-primary" />
      <div className="absolute left-[6vw] top-[8vh] w-[80vw] h-[30vh] flex items-end">
        <h2 className="font-display font-semibold text-[5vw] leading-[1.02] tracking-tight text-bg text-balance">
          HireRun does the opposite: fewer, better, honest applications
        </h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[54vh] bottom-[8vh] grid grid-cols-4 gap-x-[2.4vw]">
        <div className="flex flex-col">
          <svg viewBox="0 0 24 24" className="w-[3vw] h-[3vw] text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <p className="mt-[2.4vh] text-[2vw] leading-snug text-pretty">
            Scans UAE employers' own career sites at 09:00 and 18:00 Gulf time
          </p>
        </div>
        <div className="flex flex-col">
          <svg viewBox="0 0 24 24" className="w-[3vw] h-[3vw] text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 17a8 8 0 1 1 16 0" />
            <path d="M12 17l4-5" />
          </svg>
          <p className="mt-[2.4vh] text-[2vw] leading-snug text-pretty">
            Scores every opening against the candidate's real CV
          </p>
        </div>
        <div className="flex flex-col">
          <svg viewBox="0 0 24 24" className="w-[3vw] h-[3vw] text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 19l1-4L16 5l3 3L9 18l-4 1Z" />
            <path d="M14 7l3 3" />
          </svg>
          <p className="mt-[2.4vh] text-[2vw] leading-snug text-pretty">
            Writes tailored material using only facts the candidate can back up
          </p>
        </div>
        <div className="flex flex-col">
          <svg viewBox="0 0 24 24" className="w-[3vw] h-[3vw] text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12.5l2.6 2.5L16 9.5" />
          </svg>
          <p className="mt-[2.4vh] text-[2vw] leading-snug text-pretty">
            The candidate approves or skips in a few minutes a day
          </p>
        </div>
      </div>
    </div>
  );
}
