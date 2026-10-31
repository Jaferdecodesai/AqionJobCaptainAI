const base = import.meta.env.BASE_URL;

export default function TheAsk() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-primary text-bg font-body">
      <div className="absolute inset-0 px-[6vw] py-[8vh] grid grid-cols-12 gap-x-[2vw]">
        <div className="col-span-7 flex flex-col justify-between">
          <img
            src={`${base}logo.svg`}
            crossOrigin="anonymous"
            alt="HireRun logo"
            className="w-[4.2vw] h-[4.2vw]"
          />
          <h2 className="font-display font-semibold text-[11vw] leading-[0.9] tracking-tighter">
            The ask
          </h2>
        </div>
        <div className="col-span-5 col-start-8 flex flex-col justify-end">
          <div className="border-t border-bg/30 py-[3vh]">
            <p className="text-[2.4vw] leading-snug text-pretty">Raising [amount] to [use of funds]</p>
          </div>
          <div className="border-t border-bg/30 py-[3vh]">
            <p className="text-[2.4vw] leading-snug">[Contact name, email]</p>
          </div>
          <div className="border-t border-bg/30 pt-[3vh]">
            <p className="font-mono text-[2vw]">hirerun.aqionlabs.ai</p>
          </div>
        </div>
      </div>
    </div>
  );
}
