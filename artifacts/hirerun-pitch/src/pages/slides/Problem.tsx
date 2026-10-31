export default function Problem() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] grid grid-cols-12 gap-x-[2vw]">
        <div className="col-span-5 flex flex-col justify-between">
          <h2 className="font-display font-semibold text-[4.6vw] leading-[1.02] tracking-tight text-balance">
            Job hunting in the UAE is a volume game nobody wins
          </h2>
          <div className="h-[0.5vh] w-[7vw] bg-primary" />
        </div>
        <div className="col-span-7 col-start-6 flex flex-col justify-center">
          <div className="border-t border-line py-[3.2vh]">
            <p className="text-[2.2vw] leading-snug text-pretty">
              Candidates mass-apply with the same CV to hundreds of listings
            </p>
          </div>
          <div className="border-t border-line py-[3.2vh]">
            <p className="text-[2.2vw] leading-snug text-pretty">
              Bots stretch experience to match keywords; recruiters learn to ignore them
            </p>
          </div>
          <div className="border-t border-line py-[3.2vh]">
            <p className="text-[2.2vw] leading-snug text-pretty">
              Good roles sit on employers' own career sites, not just the big portals
            </p>
          </div>
          <div className="border-t border-b border-line py-[3.2vh]">
            <p className="text-[2.2vw] leading-snug text-pretty">
              Every application still needs a tailored CV, a cover note and the same form answers
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
