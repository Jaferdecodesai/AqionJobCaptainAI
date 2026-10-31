export default function TruthfulPromise() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] flex flex-col">
        <h2 className="font-display font-semibold text-[3.6vw] leading-tight tracking-tight">
          The truthful promise is the product
        </h2>
        <p className="mt-[7vh] w-[78vw] font-serif italic text-[6vw] leading-[1.05] text-accent text-balance">
          If it is not in your CV and you did not tell us, we do not say it
        </p>
        <div className="mt-auto grid grid-cols-3 gap-x-[2.4vw]">
          <div className="border-t border-line pt-[2.4vh]">
            <p className="text-[2vw] leading-snug text-pretty">Gaps are shown to the candidate, never papered over</p>
          </div>
          <div className="border-t border-line pt-[2.4vh]">
            <p className="text-[2vw] leading-snug text-pretty">One answer bank, reused across every application</p>
          </div>
          <div className="border-t border-line pt-[2.4vh]">
            <p className="text-[2vw] leading-snug text-pretty">Gmail is send-only; LinkedIn is assist-only in the candidate's own browser</p>
          </div>
        </div>
      </div>
    </div>
  );
}
