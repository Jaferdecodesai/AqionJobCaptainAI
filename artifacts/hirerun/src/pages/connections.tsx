import { motion } from "framer-motion";
import { BriefcaseBusiness, ExternalLink, Globe2, Link2, Lock, Mail, MessageCircle } from "lucide-react";
import { useListConnections, useListEmployers } from "@workspace/api-client-react";
import { MailboxPanel } from "@/components/mailbox-panel";
import { Card, Chip, ErrorState, PageHeader, Skel, SkelCards } from "@/components/hr";
import { ago, sourceLabel } from "@/lib/format";

const icons: Record<string, typeof Globe2> = { company_sites: Globe2, gmail: Mail, outlook: Mail, indeed: BriefcaseBusiness, naukrigulf: BriefcaseBusiness, bayt: BriefcaseBusiness, linkedin: Link2, whatsapp: MessageCircle };
const modeLabel: Record<string, string> = { discover: "Discover", auto: "Autopilot", approve: "You approve", assist: "Assist", alerts: "Alerts" };

export default function Connections() {
  const c = useListConnections();
  const e = useListEmployers();
  const employers = [...(e.data ?? [])].sort((a, b) => b.uaeOpenings - a.uaeOpenings);
  return (
    <div>
      <PageHeader eyebrow="Connections" title={<>Your channels, <span className="serif text-sand">in stages</span>.</>} sub="Company career sites are scanned today. Gmail and Outlook save drafts only after you connect them and approve an application. Portals stay on the plan you already have: AED 50 or AED 100." />
      <MailboxPanel />
      {c.isLoading ? <SkelCards n={2} /> : c.isError ? <ErrorState onRetry={() => c.refetch()} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {c.data?.map((x, i) => {
            const Icon = icons[x.key] ?? Globe2;
            const active = x.state === "active" || x.state === "connected";
            const pct = x.dailyLimit ? Math.min(1, x.usedToday / x.dailyLimit) : 0;
            return (
              <motion.div key={x.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, type: "spring", stiffness: 320, damping: 30 }} className={`hr-card flex min-h-[210px] flex-col p-6 ${active ? "" : "opacity-[.82]"}`} data-testid={`card-connection-${x.key}`}>
                <div className="flex items-center justify-between">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${active ? "bg-mint/12 text-mint" : "bg-[#F5F5F6] text-dim"}`}><Icon size={18} /></span>
                  {active || x.state === "connected" ? <Chip tone="#009E5B"><span className="h-1.5 w-1.5 rounded-full bg-mint" /> {x.state === "connected" ? "Authorized" : "Active"}</Chip> : x.state === "needs_reauth" ? <Chip tone="#C46C00">Reconnect</Chip> : x.state === "not_configured" ? <Chip>Not configured</Chip> : x.state === "disconnected" ? <Chip>Not connected</Chip> : x.state === "error" ? <Chip tone="#E73A47">Error</Chip> : x.state === "available_soon" ? <Chip tone="#C46C00">Stage {x.stage} · soon</Chip> : <Chip><Lock size={10} /> Not in plan</Chip>}
                </div>
                <h3 className="mt-5 text-[15px] font-medium">{x.name}</h3>
                <p className="mt-1 text-[12.5px] text-dim">{x.description}</p>
                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between text-[11.5px] text-dim">
                    <span>{modeLabel[x.mode] ?? x.mode}</span>
                    {x.dailyLimit != null ? <span className="mono"><span className="text-text">{x.usedToday}</span>/{x.dailyLimit} today</span> : <span className="mono">{x.usedToday} today</span>}
                  </div>
                  {x.dailyLimit != null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F5F5F6]"><motion.div className="h-full rounded-full bg-indigo" style={{ transformOrigin: "left" }} initial={{ scaleX: 0 }} animate={{ scaleX: pct }} /></div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <Card className="mt-8 overflow-hidden" data-testid="card-employers">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line p-6">
          <div>
            <h2 className="text-[15px] font-medium">Tracked UAE employers</h2>
            <p className="mt-1 text-[12px] text-dim">Read straight from their own career sites, twice a day.</p>
          </div>
          {e.data && <span className="mono text-[12px] text-dim">{e.data.length} employers · {e.data.reduce((s, x) => s + x.uaeOpenings, 0)} UAE openings</span>}
        </div>
        {e.isLoading ? (
          <div className="grid gap-2 p-6">{[0, 1, 2, 3].map((i) => <Skel key={i} className="h-10" />)}</div>
        ) : e.isError ? (
          <div className="p-6"><ErrorState onRetry={() => e.refetch()} /></div>
        ) : !employers.length ? (
          <p className="serif p-10 text-center text-[24px] text-sand">The employer list is warming up.</p>
        ) : (
          <div className="max-h-[560px] overflow-y-auto">
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 bg-surface text-left text-[11px] uppercase tracking-wider text-dim">
                <tr><th className="px-6 py-3 font-medium">Employer</th><th className="hidden px-3 py-3 font-medium sm:table-cell">Platform</th><th className="px-3 py-3 text-right font-medium">UAE openings</th><th className="hidden px-3 py-3 font-medium md:table-cell">Last scanned</th><th className="px-6 py-3" /></tr>
              </thead>
              <tbody>
                {employers.map((x) => (
                  <tr key={x.id} className="border-t border-line transition-colors hover:bg-[#F5F5F6]" data-testid={`row-employer-${x.id}`}>
                    <td className="px-6 py-3 font-medium">{x.name}</td>
                    <td className="hidden px-3 py-3 text-dim sm:table-cell">{sourceLabel[x.source]}</td>
                    <td className="mono px-3 py-3 text-right">{x.uaeOpenings}</td>
                    <td className="hidden px-3 py-3 text-dim md:table-cell">{x.lastScannedAt ? ago(x.lastScannedAt) : "Not yet"}</td>
                    <td className="px-6 py-3 text-right"><a href={x.careersUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-indigo-soft hover:text-text" data-testid={`link-careers-${x.id}`}>Careers <ExternalLink size={11} /></a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
