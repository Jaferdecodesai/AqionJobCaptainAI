import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export class CvParseError extends Error {}

export async function extractCvText(
  fileName: string,
  mimeType: string,
  buffer: Buffer,
): Promise<string> {
  if (buffer.length === 0) throw new CvParseError("The file is empty.");
  if (buffer.length > MAX_CV_BYTES) throw new CvParseError("The file is larger than 5 MB.");
  const name = fileName.toLowerCase();
  let text = "";
  if (mimeType === "application/pdf" || name.endsWith(".pdf")) {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      text = result.text;
    } finally {
      await parser.destroy();
    }
  } else if (
    name.endsWith(".docx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else if (name.endsWith(".txt") || mimeType.startsWith("text/")) {
    text = buffer.toString("utf8");
  } else {
    throw new CvParseError("Please upload a PDF, DOCX or TXT file.");
  }
  text = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 200) {
    throw new CvParseError(
      "We could not read enough text from this file. If it is a scanned PDF, please upload a text-based PDF or DOCX.",
    );
  }
  return text;
}
