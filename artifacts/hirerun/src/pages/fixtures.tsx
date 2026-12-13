import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Wordmark } from "@/components/hr";

type PublicStatus = {
  customerAuth?: string;
  customerAuthReason?: string;
  fixtureMode?: boolean;
  fixtureLabel?: string;
  runtime?: string;
  mailboxes?: {
    gmail?: { configured: boolean; missing: string[] };
    outlook?: { configured: boolean; missing: string[] };
  };
};

const LABELS = [
  { name: "Gmail", state: "Not configured", note: "The server has no Google OAuth client. Connect is unavailable." },
  { name: "Outlook", state: "Not configured", note: "The server has no Microsoft OAuth client. Connect is unavailable." },
  { name: "Local draft", state: "Only in Aqion JobHunter AI", note: "Not in a mailbox. Not sent." },
  { name: "Provider draft", state: "In Drafts", note: "Saved after approval. Not sent." },
];

export default function FixturesPage() {
  const [status, setStatus] = useState<PublicStatus | null>(null);
  const [fixtureUser, setFixtureUser] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/public/status")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return res.json() as Promise<PublicStatus>;
      })
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  const openFixture = async () => {
    setError(null);
    const res = await fetch("/api/fixtures/session", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { label?: string; error?: string; userId?: number };
    if (!res.ok) {
      setError(body.error ?? "Fixture session is not available.");
      return;
    }
    setFixtureUser(`${body.label ?? "Test fixture"} User ${body.userId ?? ""}`.trim());
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <Wordmark />
      <div className="mt-6 rounded-[16px] border border-[#E7B008] bg-[#FFF8E8] px-4 py-3 text-[13.5px]" role="status">
        Test fixture. Not a customer session. Clerk is not configured, so customer sign-in stays closed. This page does not impersonate a Clerk user.
      </div>
      <h1 className="mt-6 text-[32px] leading-tight">Public status</h1>
      <p className="mt-2 text-[14px] text-dim">
        {status?.customerAuthReason ?? "The API status route is not reachable from this preview. The cards below are labeled fixtures, not live mailbox connections."}
      </p>
      {status?.runtime && <p className="mono mt-2 text-[12px] text-dim">Runtime: {status.runtime}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {LABELS.map((item) => (
          <article key={item.name} className="hr-card p-4">
            <div className="text-[12px] uppercase tracking-wide text-dim">{item.state}</div>
            <h2 className="mt-1 text-[16px] font-medium">{item.name}</h2>
            <p className="mt-1 text-[13px] text-dim">{item.note}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className="hr-btn hr-btn-primary" type="button" onClick={openFixture}>Open labeled test fixture</button>
        <Link href="/" className="hr-btn">Back to the public page</Link>
      </div>
      {fixtureUser && <p className="mt-3 text-[13px]">{fixtureUser}</p>}
      {error && <p className="mt-3 text-[13px] text-[#9A3412]">{error}</p>}
      <div className="mx-auto mt-10 w-full max-w-[390px] rounded-[28px] border border-[#2A2A32] bg-[#101014] p-5 text-[#F6F4EF]" data-testid="mobile-fixture-frame">
        <div className="text-[12px] text-[#D6F25C]">Mobile fixture</div>
        <h2 className="mt-2 text-[28px] font-semibold tracking-tight">Mailbox</h2>
        <p className="mt-2 text-[13px] text-[#A7A3B0]">Connect stays disabled until Google or Microsoft credentials exist. Nothing on this screen is a customer login.</p>
        {(status?.mailboxes ? [
          ["Gmail", status.mailboxes.gmail],
          ["Outlook", status.mailboxes.outlook],
        ] : [["Gmail", undefined], ["Outlook", undefined]]).map(([name, row]) => (
          <div key={String(name)} className="mt-3 rounded-2xl border border-[#32323C] bg-[#1A1A21] p-4">
            <div className="text-[16px] font-medium">{String(name)}</div>
            <div className="mt-1 text-[13px] text-[#A7A3B0]">
              {row && typeof row === "object" && "configured" in row && row.configured ? "Authorized only after a real consent." : "Not configured"}
            </div>
            <button className="mt-3 rounded-xl bg-[#32323C] px-3 py-2 text-[13px] text-[#A7A3B0]" type="button" disabled>Connect unavailable</button>
          </div>
        ))}
      </div>
    </div>
  );
}
