const base = import.meta.env.BASE_URL;

export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg text-text font-body">
      <img
        src={`${base}cover-night.jpg`}
        crossOrigin="anonymous"
        alt="Dubai Marina at night seen from a quiet desk"
        className="absolute right-0 top-0 h-full w-[50vw] object-cover"
      />
      <div className="absolute right-0 top-0 h-full w-[50vw] bg-gradient-to-r from-bg via-bg/30 to-transparent" />
      <div className="absolute left-[6vw] top-[8vh]">
        <img
          src={`${base}logo.svg`}
          crossOrigin="anonymous"
          alt="HireRun logo"
          className="w-[4.2vw] h-[4.2vw]"
        />
      </div>
      <div className="absolute left-[6vw] bottom-[10vh] w-[48vw] flex flex-col">
        <h1 className="font-display font-semibold text-[11vw] leading-[0.9] tracking-tighter text-text">
          HireRun
        </h1>
        <div className="mt-[4vh] h-[0.5vh] w-[7vw] bg-primary" />
        <p className="mt-[4vh] text-[2.6vw] leading-snug font-semibold text-text text-balance">
          The truthful AI job agent for the UAE.
        </p>
        <p className="mt-[1.5vh] font-serif italic text-[2.9vw] leading-snug text-accent text-balance">
          A recruiter who works overnight, and never lies for you.
        </p>
      </div>
    </div>
  );
}
