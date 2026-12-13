import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { useClerk, useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, GraduationCap, IdCard, BriefcaseBusiness, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, LayoutDashboard, Link2, LoaderCircle, LogOut, Mail, Megaphone, MoreHorizontal, Pause, Play, ShieldCheck, UserRound } from "lucide-react";
import { useGetDashboardSummary, useGetProfile, useUpdateProfile, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { LogoMark, Wordmark } from "@/components/hr";
import { cn } from "@/lib/utils";
import { initials, portalLabel } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

type NavItem = { href: string; label: string; short?: string; icon: typeof LayoutDashboard; exact?: boolean; count?: "new" | "q" };

const primary: NavItem[] = [
  { href: "/app", label: "Today", icon: LayoutDashboard, exact: true },
  { href: "/app/approvals", label: "Approvals", icon: CheckCheck, count: "new" },
  { href: "/app/pending", label: "Questions", icon: CircleHelp, count: "q" },
  { href: "/app/applications", label: "Applications", icon: BriefcaseBusiness },
  { href: "/app/outreach", label: "Outreach", icon: Megaphone },
  { href: "/interview-coach", label: "Interview Coach", short: "Coach", icon: GraduationCap },
  { href: "/portfolio-vitae", label: "Portfolio Vitae", short: "Portfolio", icon: IdCard },
];
const secondary: NavItem[] = [
  { href: "/app/insights", label: "Insights", icon: BarChart3 },
  { href: "/app/drafts", label: "Drafts", icon: Mail },
  { href: "/app/connections", label: "Connections", icon: Link2 },
  { href: "/app/profile", label: "Profile", icon: UserRound },
];
// Phone tab bar keeps Interview Coach and Portfolio Vitae one tap away.
const mobileMain: NavItem[] = [primary[0], primary[1], primary[5], primary[6]];
const mobileMore: NavItem[] = [primary[2], primary[3], primary[4], ...secondary];
const tid = (label: string) => label.toLowerCase().replace(/\s+/g, "-");

/** Screen title + optional back target for the mobile app bar (stack-style navigation). */
function screenFor(loc: string): { title: string; back?: { href: string; label: string } } {
  if (loc.startsWith("/app/matches/")) return { title: "Match", back: { href: "/app/approvals", label: "Approvals" } };
  const all = [...primary, ...secondary];
  const hit = all.find((n) => (n.exact ? loc === n.href : loc === n.href || loc.startsWith(n.href + "/")));
  return { title: hit?.label ?? "Aqion JobHunter AI" };
}

/** Pull-to-refresh for touch screens below the desktop breakpoint. */
function usePullToRefresh(onRefresh: () => Promise<unknown>) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const start = useRef<number | null>(null);
  const pullRef = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const onStart = (e: TouchEvent) => {
      if (!mq.matches || busy.current || window.scrollY > 0) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("[data-no-ptr], input, textarea, select, [role=dialog]")) return;
      start.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current === null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) { pullRef.current = 0; setPull(0); return; }
      const eased = Math.min(110, dy * 0.45);
      pullRef.current = eased;
      setPull(eased);
    };
    const onEnd = async () => {
      if (start.current === null) return;
      start.current = null;
      const reached = pullRef.current >= 64;
      pullRef.current = 0;
      setPull(0);
      if (!reached) return;
      busy.current = true;
      setRefreshing(true);
      try { navigator.vibrate?.(8); } catch { /* not supported */ }
      try { await onRefresh(); } finally { busy.current = false; setRefreshing(false); }
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [onRefresh]);

  return { pull, refreshing };
}

export function AppShell({ children }: { children: ReactNode }) {
  if (import.meta.env.VITE_LOCAL_PREVIEW === "1") {
    return <AppShellFrame clerkName={null} onSignOut={null}>{children}</AppShellFrame>;
  }
  return <ClerkBoundShell>{children}</ClerkBoundShell>;
}

function ClerkBoundShell({ children }: { children: ReactNode }) {
  const { signOut } = useClerk();
  const { user } = useUser();
  return (
    <AppShellFrame
      clerkName={user?.fullName || user?.primaryEmailAddress?.emailAddress || null}
      onSignOut={() => signOut({ redirectUrl: basePath || "/" })}
    >
      {children}
    </AppShellFrame>
  );
}

function AppShellFrame({ children, clerkName, onSignOut }: { children: ReactNode; clerkName: string | null; onSignOut: (() => void) | null }) {
  const [loc] = useLocation();
  const qc = useQueryClient();
  const { data: profile } = useGetProfile();
  const { data: summary } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey(), refetchInterval: (q) => (q.state.data?.runInProgress ? 5000 : 60000) },
  });
  const update = useUpdateProfile();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const refreshAll = useRef(() => qc.invalidateQueries());
  const { pull, refreshing } = usePullToRefresh(refreshAll.current);

  useEffect(() => { setMenu(false); setSheet(false); window.scrollTo(0, 0); }, [loc]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [menu]);
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [sheet]);

  const name = profile?.fullName || clerkName || "You";
  const paused = profile?.agentPaused ?? summary?.agentPaused ?? false;
  const running = summary?.runInProgress ?? false;
  const isActive = (href: string, exact?: boolean) => (exact ? loc === href : loc === href || loc.startsWith(href + "/") || (href === "/app/approvals" && loc.startsWith("/app/matches")));
  const count = (c?: "new" | "q") => (c === "new" ? summary?.newMatches ?? 0 : c === "q" ? summary?.needsAnswer ?? 0 : 0);
  const secondaryActive = secondary.some((s) => isActive(s.href));
  const moreActive = mobileMore.some((s) => isActive(s.href, s.exact));
  const screen = screenFor(loc);
  const statusDot = paused ? "bg-amber" : running ? "bg-pink-deep hr-pulse" : "bg-mint";
  const statusText = paused ? "Paused" : running ? "Scanning now" : "On · 09:00 / 18:00";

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
  const out = onSignOut ?? (() => undefined);
  const planLine = profile ? (profile.plan === "all" ? "All portals · AED 100/mo" : `${profile.selectedPortal ? portalLabel[profile.selectedPortal] : "One portal"} · AED 50/mo`) : "";
  const onSheetDrag = (_: unknown, info: PanInfo) => { if (info.offset.y > 90 || info.velocity.y > 600) setSheet(false); };

  return (
    <div className="min-h-[100dvh]">
      {/* Desktop header */}
      <header className="sticky top-0 z-30 hidden px-5 pt-3 lg:block">
        <div className="hr-glass mx-auto flex h-[56px] max-w-[1320px] items-center gap-3 rounded-full border border-[#E9E9EC] px-3 pl-4 shadow-[0_6px_24px_-16px_rgba(24,24,26,.3)]">
          <Link href="/app" data-testid="link-home" className="shrink-0"><Wordmark size={28} /></Link>
          <nav className="mx-auto flex items-center gap-0.5" aria-label="Main">
            {primary.map(({ href, label, exact, count: c }) => {
              const active = isActive(href, exact);
              const n = count(c);
              return (
                <Link key={href} href={href} data-testid={`link-nav-${tid(label)}`} className={cn("relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] transition-colors xl:px-3", active ? "text-text" : "text-[#58585E] hover:text-text")}>
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-[#E9E9EC]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                  <span className="relative">{label}</span>
                  {n > 0 && <span className={cn("relative rounded-full px-1.5 text-[10px] leading-[16px]", c === "q" ? "bg-mint-soft text-[#007A49]" : "bg-indigo text-white")}>{n}</span>}
                </Link>
              );
            })}
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu((m) => !m)} className={cn("flex items-center gap-1 rounded-full px-3 py-2 text-[13px]", secondaryActive || menu ? "bg-[#E9E9EC] text-text" : "text-[#58585E] hover:text-text")} data-testid="button-nav-more">
                More <ChevronDown size={12} className={cn("transition-transform", menu && "rotate-180")} />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="absolute right-0 top-11 w-60 rounded-[18px] border border-[#E9E9EC] bg-white p-1.5 shadow-[0_20px_40px_-20px_rgba(24,24,26,.35)]">
                    {secondary.map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] hover:bg-[#F5F5F6]", isActive(href) && "bg-[#F5F5F6]")} data-testid={`link-nav-${tid(label)}`}>
                        <Icon size={16} strokeWidth={1.7} /> {label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-2 rounded-full bg-[#F5F5F6] px-3 py-1.5 text-[10.5px] text-dim xl:flex" data-testid="status-agent">
              <span className={cn("h-1.5 w-1.5 rounded-full", statusDot)} />
              {paused ? "Paused" : running ? "Scanning" : "On · 09:00 / 18:00"}
            </span>
            <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={togglePause} disabled={update.isPending || !profile} data-testid="button-toggle-pause" title={paused ? "Resume agent" : "Pause agent"}>
              {paused ? <Play size={13} /> : <Pause size={13} />} <span className="hidden xl:inline">{paused ? "Resume" : "Pause"}</span>
            </button>
            <div className="mono grid h-8 w-8 place-items-center rounded-full bg-pink-soft text-[11px] font-semibold text-[#331C74]" title={`${name} · ${planLine}`} data-testid="text-user-name">{initials(name)}</div>
            {onSignOut && (
              <button className="hr-btn hr-btn-sm hr-btn-ghost !px-2" onClick={out} aria-label="Sign out" title="Sign out" data-testid="button-sign-out">
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile app bar */}
      <header className={cn("hr-glass hr-safe-top sticky top-0 z-30 transition-[border-color,box-shadow] lg:hidden", scrolled ? "border-b border-[#DEDEE2] shadow-[0_8px_20px_-18px_rgba(24,24,26,.5)]" : "border-b border-transparent")} data-testid="mobile-app-bar">
        <div className="relative flex h-[52px] items-center px-2">
          <div className="flex min-w-0 flex-1 items-center">
            {screen.back ? (
              <Link href={screen.back.href} className="hr-tap flex items-center gap-0.5 rounded-full py-2 pl-1 pr-3 text-[15px] text-pink-deep" data-testid="button-app-back">
                <ChevronLeft size={22} strokeWidth={2} /> {screen.back.label}
              </Link>
            ) : (
              <Link href="/app" className="hr-tap grid h-10 w-10 place-items-center rounded-full" aria-label="Home" data-testid="link-home-mobile"><LogoMark size={24} /></Link>
            )}
          </div>
          <div className="pointer-events-none absolute left-1/2 max-w-[45%] -translate-x-1/2 truncate text-[16px] font-semibold tracking-[-0.01em] text-text" data-testid="text-screen-title">{screen.title}</div>
          <div className="flex flex-1 items-center justify-end gap-1">
            <button className="hr-tap grid h-10 w-10 place-items-center rounded-full text-[#36363B]" onClick={togglePause} disabled={update.isPending || !profile} aria-label={paused ? "Resume agent" : "Pause agent"} data-testid="button-toggle-pause-mobile">
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
            <button className="hr-tap relative grid h-10 w-10 place-items-center rounded-full" onClick={() => setSheet(true)} aria-label="Account" data-testid="button-account-mobile">
              <span className="mono grid h-8 w-8 place-items-center rounded-full bg-pink-soft text-[11px] font-semibold text-[#331C74]">{initials(name)}</span>
              <span className={cn("absolute bottom-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#F7F3EC]", statusDot)} />
            </button>
          </div>
        </div>
      </header>

      {/* Pull-to-refresh indicator */}
      <div className="pointer-events-none fixed inset-x-0 z-20 flex justify-center lg:hidden" style={{ top: "calc(env(safe-area-inset-top) + 60px)" }} aria-hidden={!refreshing}>
        {(pull > 0 || refreshing) && (
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#DEDEE2] bg-white shadow-[0_8px_20px_-10px_rgba(24,24,26,.35)]" style={{ transform: `translateY(${refreshing ? 6 : pull * 0.5 - 20}px)`, opacity: refreshing ? 1 : Math.min(1, pull / 64) }} data-testid="ptr-indicator">
            <LoaderCircle size={18} className={cn("text-pink-deep", refreshing && "animate-spin")} style={refreshing ? undefined : { transform: `rotate(${pull * 4}deg)` }} />
          </span>
        )}
      </div>

      <motion.main
        initial={{ opacity: 0, x: screen.back ? 28 : 0, y: screen.back ? 0 : 8 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="hr-main mx-auto max-w-[1320px] px-4 pt-4 md:px-8 lg:pb-20 lg:pt-8"
      >
        <div style={pull > 0 ? { transform: `translateY(${pull * 0.35}px)` } : undefined}>{children}</div>
      </motion.main>

      <footer className="mx-auto hidden max-w-[1320px] items-center justify-between px-8 pb-10 text-[12px] text-dim lg:flex">
        <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-mint" /> Never invented. Every line is grounded in your CV or confirmed by you.</span>
        <span className="flex items-center gap-4"><Link href="/privacy" className="hover:text-text" data-testid="link-footer-privacy">Privacy</Link><Link href="/terms" className="hover:text-text" data-testid="link-footer-terms">Terms</Link><span>{planLine} · GST UTC+4</span></span>
      </footer>

      {/* Mobile tab bar */}
      <nav className="hr-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-[#DEDEE2] lg:hidden" aria-label="Mobile">
        <div className="flex h-[60px] items-stretch px-1">
          {mobileMain.map(({ href, label, short, icon: Icon, exact, count: c }) => {
            const active = isActive(href, exact);
            const n = count(c);
            return (
              <Link key={href} href={href} className={cn("hr-tap relative flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-medium", active ? "text-pink-deep" : "text-[#797980]")} aria-current={active ? "page" : undefined} data-testid={`link-mnav-${tid(label)}`}>
                <span className={cn("relative grid h-7 w-14 place-items-center rounded-full transition-colors", active && "bg-pink-soft")}>
                  <Icon size={20} strokeWidth={active ? 2.1 : 1.7} />
                  {n > 0 && <span className="mono absolute -top-1 right-2 min-w-[17px] rounded-full border-2 border-white bg-[#E73A47] px-1 text-center text-[9.5px] font-semibold leading-[13px] text-white">{n > 99 ? "99+" : n}</span>}
                </span>
                {short ?? label}
              </Link>
            );
          })}
          <button onClick={() => setSheet(true)} className={cn("hr-tap flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-medium", moreActive ? "text-pink-deep" : "text-[#797980]")} data-testid="button-mnav-more">
            <span className={cn("relative grid h-7 w-14 place-items-center rounded-full", moreActive && "bg-pink-soft")}>
              <MoreHorizontal size={20} strokeWidth={moreActive ? 2.1 : 1.7} />
              {count("q") > 0 && <span className="absolute -top-0.5 right-3 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#E73A47]" aria-label="Questions waiting" />}
            </span>
            More
          </button>
        </div>
      </nav>

      {/* Mobile account / more sheet */}
      <AnimatePresence>
        {sheet && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-[#18181A]/30 lg:hidden" onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-label="More"
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={onSheetDrag}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="hr-safe-bottom fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-[24px] bg-[#F5F5F6] px-4 pt-2 lg:hidden"
              data-testid="sheet-more"
            >
              <div className="mx-auto mb-4 mt-1 h-1.5 w-10 rounded-full bg-[#C6C6CC]" />
              <div className="flex items-center gap-3 rounded-[16px] bg-white p-4">
                <span className="mono grid h-12 w-12 shrink-0 place-items-center rounded-full bg-pink-soft text-[14px] font-semibold text-[#331C74]">{initials(name)}</span>
                <div className="min-w-0">
                  <div className="truncate text-[16px] font-medium">{name}</div>
                  <div className="text-[12px] text-dim">{planLine}</div>
                </div>
              </div>

              <div className="mt-3 overflow-hidden rounded-[16px] bg-white">
                <button className="hr-tap flex w-full items-center gap-3 px-4 py-3.5 text-left" onClick={togglePause} disabled={update.isPending || !profile} data-testid="button-sheet-pause">
                  <span className={cn("grid h-8 w-8 place-items-center rounded-[9px] text-white", paused ? "bg-amber" : "bg-mint")}>{paused ? <Pause size={15} /> : <Play size={15} />}</span>
                  <span className="flex-1">
                    <span className="block text-[15px]">Agent</span>
                    <span className="block text-[12px] text-dim">{statusText}</span>
                  </span>
                  <span className={cn("relative h-[30px] w-[50px] rounded-full transition-colors", paused ? "bg-[#DEDEE2]" : "bg-mint")} aria-hidden>
                    <span className={cn("absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-[left]", paused ? "left-[3px]" : "left-[23px]")} />
                  </span>
                </button>
              </div>

              <div className="mt-3 overflow-hidden rounded-[16px] bg-white">
                {mobileMore.map(({ href, label, icon: Icon, exact, count: c }, i) => {
                  const active = isActive(href, exact);
                  const n = count(c);
                  return (
                    <Link key={href} href={href} className={cn("hr-tap flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-[#E9E9EC]")} data-testid={`link-mnav-${tid(label)}`}>
                      <span className={cn("grid h-8 w-8 place-items-center rounded-[9px]", active ? "bg-indigo text-white" : "bg-pink-soft text-pink-deep")}><Icon size={16} strokeWidth={1.8} /></span>
                      <span className={cn("flex-1 text-[15px]", active && "font-medium")}>{label}</span>
                      {n > 0 && <span className="mono rounded-full bg-mint-soft px-2 py-0.5 text-[10.5px] font-semibold text-[#007A49]">{n}</span>}
                      <ChevronRight size={17} className="text-[#9D9EA4]" />
                    </Link>
                  );
                })}
              </div>

              {onSignOut && (
                <div className="mt-3 overflow-hidden rounded-[16px] bg-white">
                  <button className="hr-tap flex w-full items-center justify-center gap-2 px-4 py-3.5 text-[15px] font-medium text-[#E73A47]" onClick={out} data-testid="button-sign-out-mobile"><LogOut size={16} /> Sign out</button>
                </div>
              )}
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[11.5px] text-dim"><ShieldCheck size={13} className="text-mint" /> Never invents experience · GST UTC+4</p>
              <p className="mt-2 flex justify-center gap-4 pb-2 text-[11.5px] text-dim"><Link href="/privacy" data-testid="link-sheet-privacy">Privacy</Link><Link href="/terms" data-testid="link-sheet-terms">Terms</Link></p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
