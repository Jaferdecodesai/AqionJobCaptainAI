import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { EmailCandidate, TailoredCv } from "@workspace/db";

/** Standard PDF fonts only cover WinAnsi; swap common typographic characters
 * and drop anything else so a stray emoji or Arabic letter cannot break the
 * attachment. */
function clean(s: string): string {
  return s
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u00A0\u2007\u202F]/g, " ")
    .replace(/[^\x20-\x7E\u00A1-\u00FF\u2022]/g, "")
    .trim();
}

const A4 = { w: 595.28, h: 841.89 };
const M = 50;
const INK = rgb(0.09, 0.09, 0.1);
const SOFT = rgb(0.35, 0.35, 0.38);
const ACCENT = rgb(0.4, 0.24, 0.9);

class Writer {
  page: PDFPage;
  y: number;
  constructor(
    private doc: PDFDocument,
    private regular: PDFFont,
    private bold: PDFFont,
  ) {
    this.page = doc.addPage([A4.w, A4.h]);
    this.y = A4.h - M;
  }
  private ensure(h: number) {
    if (this.y - h < M) {
      this.page = this.doc.addPage([A4.w, A4.h]);
      this.y = A4.h - M;
    }
  }
  private wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const lines: string[] = [];
    for (const para of text.split(/\n+/)) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) <= width) line = next;
        else {
          if (line) lines.push(line);
          line = word;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }
  text(raw: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const s = clean(raw);
    if (!s) return;
    const size = opts.size ?? 10;
    const font = opts.bold ? this.bold : this.regular;
    const indent = opts.indent ?? 0;
    const lh = size * 1.35;
    for (const line of this.wrap(s, font, size, A4.w - 2 * M - indent)) {
      this.ensure(lh);
      this.page.drawText(line, { x: M + indent, y: this.y - size, size, font, color: opts.color ?? INK });
      this.y -= lh;
    }
    this.y -= opts.gap ?? 0;
  }
  bullet(raw: string) {
    const s = clean(raw);
    if (!s) return;
    this.ensure(13);
    this.page.drawText("\u2022", { x: M + 4, y: this.y - 10, size: 10, font: this.regular, color: ACCENT });
    this.text(s, { indent: 16 });
    this.y -= 2;
  }
  section(title: string) {
    this.y -= 8;
    this.ensure(30);
    this.page.drawText(clean(title).toUpperCase(), { x: M, y: this.y - 10, size: 9.5, font: this.bold, color: ACCENT });
    this.y -= 15;
    this.page.drawLine({ start: { x: M, y: this.y }, end: { x: A4.w - M, y: this.y }, thickness: 0.6, color: rgb(0.85, 0.85, 0.88) });
    this.y -= 8;
  }
}

/** Renders a tailored CV as a clean, ATS-friendly single-column PDF. */
export async function renderCvPdf(cv: TailoredCv, who: EmailCandidate): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${who.fullName ?? "Candidate"} - CV`);
  doc.setCreator("Aqion JobHunter AI");
  doc.setProducer("Aqion JobHunter AI");
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold));

  w.text(who.fullName ?? "Candidate", { size: 20, bold: true, gap: 2 });
  if (cv.headline) w.text(cv.headline, { size: 11.5, color: ACCENT, gap: 2 });
  const contact = [who.email, who.phone, who.city].filter(Boolean).join("  |  ");
  if (contact) w.text(contact, { size: 9.5, color: SOFT });

  if (cv.summary) {
    w.section("Summary");
    w.text(cv.summary);
  }
  if (cv.skills.length) {
    w.section("Skills");
    w.text(cv.skills.join("  \u2022  "));
  }
  if (cv.experience.length) {
    w.section("Experience");
    for (const e of cv.experience) {
      w.text([e.title, e.company].filter(Boolean).join(" - "), { bold: true, size: 10.5 });
      if (e.dates) w.text(e.dates, { size: 9, color: SOFT, gap: 2 });
      for (const b of e.bullets) w.bullet(b);
      w.y -= 4;
    }
  }
  if (cv.education.length) {
    w.section("Education");
    for (const e of cv.education) {
      w.text([e.degree, e.school].filter(Boolean).join(" - "), { bold: true });
      if (e.dates) w.text(e.dates, { size: 9, color: SOFT, gap: 3 });
    }
  }
  if (cv.certifications.length) {
    w.section("Certifications");
    for (const c of cv.certifications) w.bullet(c);
  }
  if (cv.languages.length) {
    w.section("Languages");
    w.text(cv.languages.join(", "));
  }
  return doc.save();
}

export function attachmentNameFor(fullName: string | null, company: string | null): string {
  const part = (s: string) => clean(s).replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
  return [part(fullName ?? "") || "Candidate", "CV", company ? part(company) : ""].filter(Boolean).join("_") + ".pdf";
}
