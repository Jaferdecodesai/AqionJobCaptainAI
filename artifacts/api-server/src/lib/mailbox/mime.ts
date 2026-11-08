export interface DraftMessage {
  fromAddress: string;
  to: string;
  subject: string;
  text: string;
  filename: string;
  pdf: Uint8Array;
}

const CRLF = "\r\n";

function headerValue(value: string): string {
  const clean = value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  if (/^[\u0020-\u007E]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

export function safeFilename(name: string): string {
  const clean = name.replace(/[\r\n"]/g, "").replace(/[\\/]/g, "-").trim().slice(0, 120);
  return clean.toLowerCase().endsWith(".pdf") ? clean : `${clean || "cv"}.pdf`;
}

function wrapBase64(buf: Uint8Array): string {
  const b64 = Buffer.from(buf).toString("base64");
  return b64.replace(/(.{76})/g, `$1${CRLF}`);
}

/** RFC 5322 message. The cover letter is the text part. The CV is a PDF attachment. */
export function buildRfc822(message: DraftMessage): string {
  const boundary = `jobcaptain_${Buffer.from(message.pdf.subarray(0, 8)).toString("hex")}_${message.pdf.byteLength}`;
  const filename = safeFilename(message.filename);
  const lines = [
    `From: ${headerValue(message.fromAddress)}`,
    `To: ${headerValue(message.to)}`,
    `Subject: ${headerValue(message.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    message.text.replace(/\r?\n/g, CRLF),
    "",
    `--${boundary}`,
    `Content-Type: application/pdf; name="${filename}"`,
    `Content-Disposition: attachment; filename="${filename}"`,
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(message.pdf),
    "",
    `--${boundary}--`,
    "",
  ];
  return lines.join(CRLF);
}

export function toBase64Url(value: string | Uint8Array): string {
  return Buffer.from(value).toString("base64url");
}

export interface HttpRequest {
  url: string;
  method: "POST" | "PUT";
  headers: Record<string, string>;
  body: string;
}

/** Gmail drafts.create or drafts.update. Never the send endpoint. */
export function gmailDraftRequest(accessToken: string, message: DraftMessage, draftId?: string): HttpRequest {
  const raw = toBase64Url(buildRfc822(message));
  const url = draftId
    ? `https://gmail.googleapis.com/gmail/v1/users/me/drafts/${encodeURIComponent(draftId)}`
    : "https://gmail.googleapis.com/gmail/v1/users/me/drafts";
  return {
    url,
    method: draftId ? "PUT" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message: { raw } }),
  };
}

export function outlookMessageBody(message: DraftMessage): Record<string, unknown> {
  return {
    subject: message.subject.replace(/[\r\n]+/g, " ").trim().slice(0, 255),
    body: { contentType: "Text", content: message.text },
    toRecipients: [{ emailAddress: { address: message.to } }],
  };
}

export function outlookAttachmentBody(message: DraftMessage): Record<string, unknown> {
  return {
    "@odata.type": "#microsoft.graph.fileAttachment",
    name: safeFilename(message.filename),
    contentType: "application/pdf",
    contentBytes: Buffer.from(message.pdf).toString("base64"),
  };
}

export const GMAIL_DRAFTS_URL = "https://mail.google.com/mail/u/0/#drafts";
export const OUTLOOK_DRAFTS_URL = "https://outlook.office.com/mail/drafts";
