import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { useClerk, useUser } from "@clerk/react";
import { BarChart3, BriefcaseBusiness, CheckCheck, ChevronDown, CircleHelp, LayoutDashboard, Link2, LogOut, Megaphone, MoreHorizontal, Pause, Play, ShieldCheck, UserRound, X } from "lucide-react";
import { useGetDashboardSummary, useGetProfile, useUpdateProfile, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Wordmark } from "@/components/hr";
import { cn } from "@/lib/utils";
import { initials, portalLabel } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; count?: "new" | "q" };

const primary: NavItem[] = [
  { href: "/app", label: "Today", icon: LayoutDashboard, exact: true },
  { href: "/app/approvals", label: "Approvals", icon: CheckCheck, count: "new" },
  { href: "/app/pending", label: "Questions", icon: CircleHelp, count: "q" },
  { href: "/app/applications", label: "Applications", icon: BriefcaseBusiness },
  { href: "/app/outreach", label: "Outreach", icon: Megaphone },
  { href: "/app/insights", label: "Insights", icon: BarChart3 },
];
const secondary: NavItem[] = [
  { href: "/app/connections", label: "Connections", icon: Link2 },
  { href: "/app/profile", label: "Profile", icon: UserRound },
];
const mobileMain: NavItem[] = [primary[0], primary[1], primary[2], primary[4]];
const mobileMore: NavItem[] = [primary[3], primary[5], ...secondary];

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
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenu(false); setSheet(false); }, [loc]);
  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [menu]);

  const name = profile?.fullName || user?.fullName || user?.primaryEmailAddress?.emailAddress || "You";
  const paused = profile?.agentPaused ?? summary?.agentPaused ?? false;
  const running = summary?.runInProgress ?? false;
  const isActive = (href: string, exact?: boolean) => (exact ? loc === href : loc === href || loc.startsWith(href + "/") || (href === "/app/approvals" && loc.startsWith("/app/matches")));
  const count = (c?: "new" | "q") => (c === "new" ? summary?.newMatches ?? 0 : c === "q" ? summary?.needsAnswer ?? 0 : 0);
  const secondaryActive = secondary.some((s) => isActive(s.href));
  const moreActive = mobileMore.some((s) => isActive(s.href, s.exact));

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
  const out = () => signOut({ redirectUrl: basePath || "/" });
  const planLine = profile ? (profile.plan === "all" ? "All portals · AED 100/mo" : `${profile.selectedPortal ? portalLabel[profile.selectedPortal] : "One portal"} · AED 50/mo`) : "";

  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 px-3 pt-3 md:px-5">
        <div className="hr-glass mx-auto flex h-[56px] max-w-[1320px] items-center gap-3 rounded-full border border-[#E6E5E2] px-3 pl-4 shadow-[0_6px_24px_-16px_rgba(22,22,22,.3)]">
          <Link href="/app" data-testid="link-home" className="shrink-0"><Wordmark size={26} /></Link>
          <nav className="mx-auto hidden items-center gap-0.5 lg:flex" aria-label="Main">
            {primary.map(({ href, label, exact, count: c }) => {
              const active = isActive(href, exact);
              const n = count(c);
              return (
                <Link key={href} href={href} data-testid={`link-nav-${label.toLowerCase()}`} className={cn("mono relative flex items-center gap-1.5 rounded-full px-3 py-2 text-[11.5px] uppercase tracking-[0.05em] transition-colors", active ? "text-text" : "text-[#5F5D5A] hover:text-text")}>
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[#EBEBE9]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                  <span className="relative">{label}</span>
                  {n > 0 && <span className={cn("relative rounded-full px-1.5 text-[10px] leading-[16px]", c === "q" ? "bg-mint-soft text-[#1E5C42]" : "bg-pink text-text")}>{n}</span>}
                </Link>
              );
            })}
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu((m) => !m)} className={cn("mono flex items-center gap-1 rounded-full px-3 py-2 text-[11.5px] uppercase tracking-[0.05em]", secondaryActive || menu ? "bg-[#EBEBE9] text-text" : "text-[#5F5D5A] hover:text-text")} data-testid="button-nav-more">
                More <ChevronDown size={12} className={cn("transition-transform", menu && "rotate-180")} />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="absolute right-0 top-11 w-60 rounded-[18px] border border-[#E6E5E2] bg-white p-1.5 shadow-[0_20px_40px_-20px_rgba(22,22,22,.35)]">
                    {secondary.map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] hover:bg-[#F3F3F1]", isActive(href) && "bg-[#F3F3F1]")} data-testid={`link-nav-${label.toLowerCase()}`}>
                        <Icon size={16} strokeWidth={1.7} /> {label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <span className="mono hidden items-center gap-2 rounded-full bg-[#F1F1EF] px-3 py-1.5 text-[10.5px] uppercase tracking-[0.04em] text-dim xl:flex" data-testid="status-agent">
              <span className={cn("h-1.5 w-1.5 rounded-full", paused ? "bg-amber" : running ? "bg-pink-deep hr-pulse" : "bg-mint")} />
              {paused ? "Paused" : running ? "Scanning" : "On · 09:00 / 18:00"}
            </span>
            <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={togglePause} disabled={update.isPending || !profile} data-testid="button-toggle-pause" title={paused ? "Resume agent" : "Pause agent"}>
              {paused ? <Play size={13} /> : <Pause size={13} />} <span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span>
            </button>
            <div className="mono hidden h-8 w-8 place-items-center rounded-full bg-pink-soft text-[11px] font-semibold text-[#8E2C49] md:grid" title={`${name} · ${planLine}`} data-testid="text-user-name">{initials(name)}</div>
            <button className="hr-btn hr-btn-sm hr-btn-ghost !px-2" onClick={out} aria-label="Sign out" title="Sign out" data-testid="button-sign-out">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pb-32 pt-8 md:px-8 lg:pb-20">{children}</main>

      <footer className="mx-auto hidden max-w-[1320px] items-center justify-between px-8 pb-10 text-[12px] text-dim lg:flex">
        <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-mint" /> Never invented. Every line is grounded in your CV or confirmed by you.</span>
        <span className="mono uppercase tracking-[0.04em]">{planLine} · GST UTC+4</span>
      </footer>

      {/* Mobile bottom nav */}
      <nav className="hr-glass fixed inset-x-3 bottom-3 z-40 flex justify-between rounded-full border border-[#E3E2DF] px-2 py-1.5 shadow-[0_10px_30px_-14px_rgba(22,22,22,.35)] lg:hidden" aria-label="Mobile">
        {mobileMain.map(({ href, label, icon: Icon, exact, count: c }) => {
          const active = isActive(href, exact);
          const n = count(c);
          return (
            <Link key={href} href={href} className={cn("mono relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[9.5px] uppercase tracking-[0.04em]", active ? "bg-pink text-text" : "text-dim")} data-testid={`link-mnav-${label.toLowerCase()}`}>
              <Icon size={18} strokeWidth={1.7} />
              {label}
              {n > 0 && <span className="absolute right-[16%] top-0 rounded-full bg-text px-1 text-[9px] text-paper">{n}</span>}
            </Link>
          );
        })}
        <button onClick={() => setSheet(true)} className={cn("mono flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[9.5px] uppercase tracking-[0.04em]", moreActive ? "bg-pink text-text" : "text-dim")} data-testid="button-mnav-more">
          <MoreHorizontal size={18} /> More
        </button>
      </nav>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-[#161616]/25 lg:hidden" onClick={() => setSheet(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-[#EFEFED] p-3 pb-6 lg:hidden" data-testid="sheet-more">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CFCDC9]" />
              <div className="flex items-center justify-between px-3 pb-3">
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium">{name}</div>
                  <div className="mono text-[10.5px] uppercase text-dim">{planLine}</div>
                </div>
                <button className="hr-btn hr-btn-sm hr-btn-ghost !px-2" onClick={() => setSheet(false)} aria-label="Close"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {mobileMore.map(({ href, label, icon: Icon, exact }) => (
                  <Link key={href} href={href} className={cn("hr-card flex items-center gap-3 p-4 text-[14px]", isActive(href, exact) && "!border-pink-deep")} data-testid={`link-mnav-${label.toLowerCase()}`}>
                    <Icon size={18} strokeWidth={1.7} /> {label}
                  </Link>
                ))}
              </div>
              <button className="hr-btn mt-3 w-full" onClick={out} data-testid="button-sign-out-mobile"><LogOut size={14} /> Sign out</button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
