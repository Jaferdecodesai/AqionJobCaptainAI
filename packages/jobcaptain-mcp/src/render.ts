import { createRequire } from 'node:module';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import fs from 'node:fs';

const require = createRequire(import.meta.url);

interface PdfDocument {
  font(name: string): PdfDocument;
  fontSize(size: number): PdfDocument;
  text(value: string, options?: { lineGap?: number }): PdfDocument;
  moveDown(lines?: number): PdfDocument;
  end(): void;
  on(event: 'end' | 'error', listener: (error?: Error) => void): PdfDocument;
  pipe(stream: fs.WriteStream): PdfDocument;
}

type PdfConstructor = new (options?: { compress?: boolean; margin?: number }) => PdfDocument;

const PDFDocument = require('pdfkit') as PdfConstructor;

export async function writeDocx(file: string, markdown: string): Promise<void> {
  const doc = new Document({
    sections: [{ children: markdownToParagraphs(markdown) }],
  });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(file, buffer);
}

export async function writePdf(file: string, markdown: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ compress: false, margin: 56 });
    const stream = fs.createWriteStream(file);
    doc.pipe(stream);
    doc.font('Times-Roman');
    for (const line of markdown.replaceAll('\r\n', '\n').split('\n')) {
      if (!line.trim()) {
        doc.moveDown(0.6);
        continue;
      }
      if (line.startsWith('# ')) {
        doc.font('Times-Bold').fontSize(18).text(line.slice(2).trim(), { lineGap: 4 });
        doc.font('Times-Roman').fontSize(11);
        continue;
      }
      if (line.startsWith('## ')) {
        doc.font('Times-Bold').fontSize(14).text(line.slice(3).trim(), { lineGap: 3 });
        doc.font('Times-Roman').fontSize(11);
        continue;
      }
      if (line.startsWith('### ')) {
        doc.font('Times-Bold').fontSize(12).text(line.slice(4).trim(), { lineGap: 2 });
        doc.font('Times-Roman').fontSize(11);
        continue;
      }
      const bullet = line.match(/^[-*]\s+(.*)$/);
      doc.fontSize(11).text(bullet ? `• ${bullet[1]}` : line, { lineGap: 2 });
    }
    doc.end();
    stream.on('finish', () => resolve());
    stream.on('error', (error) => reject(error));
  });
}

function markdownToParagraphs(markdown: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  for (const line of markdown.replaceAll('\r\n', '\n').split('\n')) {
    if (!line.trim()) continue;
    if (line.startsWith('# ')) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(line.slice(2).trim())] }));
      continue;
    }
    if (line.startsWith('## ')) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(line.slice(3).trim())] }));
      continue;
    }
    if (line.startsWith('### ')) {
      paragraphs.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(line.slice(4).trim())] }));
      continue;
    }
    const bullet = line.match(/^[-*]\s+(.*)$/);
    if (bullet?.[1]) {
      paragraphs.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun(bullet[1])] }));
      continue;
    }
    paragraphs.push(new Paragraph({ children: [new TextRun(line)] }));
  }
  if (paragraphs.length === 0) {
    paragraphs.push(new Paragraph({ children: [new TextRun('')] }));
  }
  return paragraphs;
}
