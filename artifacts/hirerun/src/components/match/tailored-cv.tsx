import type { ReactNode } from "react";
import { Printer } from "lucide-react";
import type { MatchDetailCandidate, TailoredCv } from "@workspace/api-client-react";

/** Clean, printable CV. Print stylesheet shows only #print-cv. */
export function TailoredCvView({ cv, candidate }: { cv: TailoredCv; candidate: MatchDetailCandidate }) {
  const contact = [candidate.email, candidate.phone, candidate.city].filter(Boolean) as string[];
  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] text-dim">Print or choose "Save as PDF" in the print dialog. Only the CV is printed.</p>
        <button className="hr-btn hr-btn-sm hr-btn-dark" onClick={() => window.print()} data-testid="button-print-cv"><Printer size={13} /> Print / save PDF</button>
      </div>
      <article id="print-cv" className="rounded-[14px] border border-line bg-white p-6 text-[#18181A] md:p-9" style={{ fontFamily: "'DM Sans', sans-serif" }} data-testid="tailored-cv">
        <header className="border-b border-[#18181A] pb-4">
          <h2 className="text-[24px] leading-tight" style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600, letterSpacing: "-0.03em" }}>{candidate.fullName ?? "Your name"}</h2>
          <div className="mt-1 text-[14px] font-medium">{cv.headline}</div>
          {contact.length > 0 && <div className="mt-1.5 text-[12px] text-[#36363B]">{contact.join("  ·  ")}</div>}
        </header>
        {cv.summary && <CvSection title="Summary"><p className="text-[13px] leading-relaxed">{cv.summary}</p></CvSection>}
        {cv.skills.length > 0 && <CvSection title="Skills"><p className="text-[13px] leading-relaxed">{cv.skills.join(" · ")}</p></CvSection>}
        {cv.experience.length > 0 && (
          <CvSection title="Experience">
            <div className="grid gap-4">
              {cv.experience.map((x, i) => (
                <div key={i} style={{ breakInside: "avoid" }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-[13.5px]"><span className="font-semibold">{x.title}</span> · {x.company}</div>
                    <div className="text-[12px] text-[#36363B]">{x.dates}</div>
                  </div>
                  <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-[12.5px] leading-relaxed">{x.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                </div>
              ))}
            </div>
          </CvSection>
        )}
        {cv.education.length > 0 && (
          <CvSection title="Education">
            <div className="grid gap-1.5">
              {cv.education.map((e, i) => (
                <div key={i} className="flex flex-wrap justify-between gap-2 text-[13px]"><span><span className="font-semibold">{e.degree}</span> · {e.school}</span><span className="text-[12px] text-[#36363B]">{e.dates}</span></div>
              ))}
            </div>
          </CvSection>
        )}
        {cv.certifications.length > 0 && <CvSection title="Certifications"><ul className="grid list-disc gap-0.5 pl-5 text-[13px]">{cv.certifications.map((c) => <li key={c}>{c}</li>)}</ul></CvSection>}
        {cv.languages.length > 0 && <CvSection title="Languages"><p className="text-[13px]">{cv.languages.join(" · ")}</p></CvSection>}
      </article>
    </div>
  );
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5" style={{ breakInside: "avoid-page" }}>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#36363B]" style={{ fontFamily: "'DM Sans', sans-serif" }}>{title}</h3>
      {children}
    </section>
  );
}
