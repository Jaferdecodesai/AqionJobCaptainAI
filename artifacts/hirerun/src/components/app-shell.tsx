import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { BriefcaseBusiness, CheckCheck, CircleHelp, LayoutDashboard, Link2, LogOut, Pause, Play, Presentation, ShieldCheck, UserRound } from "lucide-react";
import { useGetDashboardSummary, useGetProfile, useUpdateProfile, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Wordmark } from "@/components/hr";
import { cn } from "@/lib/utils";
import { initials, portalLabel } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const nav = [
  { href: "/app", label: "Today", icon: LayoutDashboard, exact: true },
  { href: "/app/approvals", label: "Approvals", icon: CheckCheck, count: "new" as const },
  { href: "/app/pending", label: "Questions", icon: CircleHelp, count: "q" as const },
  { href: "/app/applications", label: "Applications", icon: BriefcaseBusiness },
  { href: "/app/connections", label: "Connections", icon: Link2 },
  { href: "/app/profile", label: "Profile", icon: UserRound },
  { href: "/pitch", label: "Pitch deck", short: "Pitch", icon: Presentation, divider: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data: profile } = useGetProfile();
  const { data: summary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey(), refetchInterval: (q) => (q.state.data?.runInProgress ? 5000 : 60000) },
  });
  const update = useUpdateProfile();
  const refresh = useRefresh();
  const { toast } = useToast();
  const name = profile?.fullName || user?.fullName || user?.primaryEmailAddress?.emailAddress || "You";
  const paused = profile?.agentPaused ?? summary?.agentPaused ?? false;
  const running = summary?.runInProgress ?? false;
  const isActive = (href: string, exact?: boolean) => (exact ? loc === href : loc === href || loc.startsWith(href + "/") || (href === "/app/approvals" && loc.startsWith("/app/matches")));
  const count = (c?: "new" | "q") => (c === "new" ? summary?.newMatches ?? 0 : c === "q" ? summary?.needsAnswer ?? 0 : 0);

  const togglePause = () =>
    update.mutate(
      { data: { agentPaused: !paused } },
      {
        onSuccess: (p) => {
          refresh("profile", "summary", "activity");
          toast({ title: p.agentPaused ? "Agent paused" : "Agent resumed", description: p.agentPaused ? "No scans until you resume. Nothing is lost." : "Next scan runs at 09:00 or 18:00 Gulf time." });
        },
        onError: (e) => toast({ title: "Could not change that", description: errMsg(e) }),
      },
    );

  const planLine = profile ? (profile.plan === "all" ? "All portals · AED 100/mo" : `${profile.selectedPortal ? portalLabel[profile.selectedPortal] : "One portal"} · AED 50/mo`) : "";

  return (
    <div className="min-h-[100dvh]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[244px] flex-col border-r border-[#1D2029] bg-[#0E1016]/90 px-4 pb-5 pt-7 lg:flex">
        <Link href="/app" className="px-3" data-testid="link-home"><Wordmark /></Link>
        <nav className="mt-9 flex flex-col gap-1" aria-label="Main">
          {nav.map(({ href, label, icon: Icon, exact, count: c, divider }, i) => {
            const active = isActive(href, exact);
            const n = count(c);
            return (
              <div key={href}>
                {(i === 4 || divider) && <div className="mx-3 my-3 h-px bg-line" />}
                <Link
                  href={href}
                  data-testid={`link-nav-${label.toLowerCase()}`}
                  className={cn(
                    "flex items-center gap-3 rounded-[11px] border px-3.5 py-2.5 text-[13.5px] transition-colors",
                    active ? "border-[#353250] bg-[#1F1E35] text-indigo-soft" : "border-transparent text-[#9BA0B0] hover:bg-[#171A23] hover:text-text",
                  )}
                >
                  <Icon size={17} strokeWidth={1.7} />
                  {label}
                  {n > 0 && (
                    <span className={cn("mono ml-auto rounded-md px-1.5 text-[10.5px]", c === "q" ? "bg-[#352D22] text-sand" : "bg-[#302F4E] text-[#C4C2FF]")}>{n}</span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="mt-auto">
          <div className="border-t border-line px-3 py-4 text-[11.5px] leading-relaxed text-[#9BA0B0]">
            <div className="mb-1.5 flex items-center gap-2 font-medium text-[#C8CCD8]"><ShieldCheck size={14} className="text-mint" /> Never invented.</div>
            Every line is grounded in your CV or confirmed by you.
          </div>
          <div className="flex items-center gap-3 border-t border-line px-2 pt-4">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#302B26] text-[12px] font-semibold text-sand">{initials(name)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px]" data-testid="text-user-name">{name}</div>
              <div className="truncate text-[11px] text-dim">{planLine}</div>
            </div>
            <button className="hr-btn hr-btn-ghost hr-btn-sm !px-2" onClick={() => signOut({ redirectUrl: basePath || "/" })} aria-label="Sign out" title="Sign out" data-testid="button-sign-out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[244px]">
        <header className="hr-glass sticky top-0 z-20 border-b border-[#1D2029]">
          <div className="mx-auto flex h-[64px] max-w-[1380px] items-center justify-between gap-3 px-5 md:px-10">
            <Link href="/app" className="lg:hidden"><Wordmark /></Link>
            <div className="hidden items-center gap-2 text-[12px] text-dim lg:flex">
              <span className={cn("h-1.5 w-1.5 rounded-full", paused ? "bg-amber" : running ? "bg-indigo hr-pulse" : "bg-mint")} />
              <span data-testid="status-agent">{paused ? "Agent paused" : running ? "Agent is scanning career sites" : "Agent is on · scans at 09:00 and 18:00"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="mono hidden text-[10.5px] text-dim sm:inline">GST · UTC+4</span>
              <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={togglePause} disabled={update.isPending || !profile} data-testid="button-toggle-pause">
                {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Resume" : "Pause"}
              </button>
              <button className="hr-btn hr-btn-sm hr-btn-ghost !px-2 lg:hidden" onClick={() => signOut({ redirectUrl: basePath || "/" })} aria-label="Sign out" data-testid="button-sign-out-mobile">
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1380px] px-5 pb-32 pt-8 md:px-10 lg:pb-16">{children}</main>
      </div>

      <nav className="hr-glass fixed inset-x-3 bottom-3 z-30 flex justify-between rounded-[20px] border border-[#2A2E3C] px-2 py-1.5 lg:hidden" aria-label="Mobile">
        {nav.map(({ href, label, short, icon: Icon, exact, count: c }) => {
          const active = isActive(href, exact);
          const n = count(c);
          return (
            <Link key={href} href={href} className={cn("relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px]", active ? "text-indigo-soft" : "text-dim")} data-testid={`link-mnav-${label.toLowerCase()}`}>
              <Icon size={18} strokeWidth={1.7} />
              {short ?? label}
              {n > 0 && <span className="mono absolute right-[18%] top-0.5 rounded bg-indigo px-1 text-[9px] text-white">{n}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
