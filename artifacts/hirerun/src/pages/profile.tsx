import { useEffect, useRef, useState } from "react";
import { Check, Pause, Play } from "lucide-react";
import { useGetProfile, useUpdateProfile, type Plan, type Portal } from "@workspace/api-client-react";
import { AnswersBank } from "@/components/answers-bank";
import { CvManager } from "@/components/cv-manager";
import { ProfileFields, fromDraft, toDraft, type ProfileDraft } from "@/components/profile-fields";
import { Card, ErrorState, PageHeader, Segmented, SkelCards } from "@/components/hr";
import { portalLabel } from "@/lib/format";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Tab = "profile" | "cvs" | "answers" | "plan";

export default function ProfilePage() {
  const [tab, setTab] = useState<Tab>("profile");
  const q = useGetProfile();
  const update = useUpdateProfile();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [draft, setDraft] = useState<ProfileDraft>(toDraft(null));
  const initFor = useRef<number | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    if (q.data && initFor.current !== q.data.id) {
      initFor.current = q.data.id;
      setDraft(toDraft(q.data));
    }
  }, [q.data]);

  const p = q.data;
  const dirty = p ? JSON.stringify(fromDraft(draft)) !== JSON.stringify(fromDraft(toDraft(p))) : false;

  const saveProfile = () =>
    update.mutate({ data: fromDraft(draft) }, {
      onSuccess: () => { refresh("profile", "summary", "activity"); setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1600); },
      onError: (e) => toast({ title: "Could not save", description: errMsg(e) }),
    });
  const patch = (data: { plan?: Plan; selectedPortal?: Portal | null; agentPaused?: boolean }, msg: string) =>
    update.mutate({ data }, { onSuccess: () => { refresh("profile", "summary", "activity"); toast({ title: msg }); }, onError: (e) => toast({ title: "Could not save", description: errMsg(e) }) });

  return (
    <div>
      <PageHeader eyebrow="Profile" title={<>The facts the agent <span className="serif text-sand">works from</span>.</>} sub={p?.email ? `Signed in as ${p.email}` : undefined} />
      <div className="mb-6 overflow-x-auto">
        <Segmented testId="tabs-profile" value={tab} onChange={setTab} options={[{ value: "profile", label: "Profile & targets" }, { value: "cvs", label: "CVs" }, { value: "answers", label: "Answers bank" }, { value: "plan", label: "Plan & agent" }]} />
      </div>
      {q.isLoading ? <SkelCards n={2} h="h-64" /> : q.isError || !p ? <ErrorState onRetry={() => q.refetch()} /> : (
        <div key={tab} className="hr-rise">
          {tab === "profile" && (
            <>
              <Card className="p-6 md:p-8"><ProfileFields value={draft} onChange={setDraft} /></Card>
              <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+72px)] z-10 mt-4 flex items-center justify-between gap-3 rounded-[16px] border border-line bg-white px-4 py-3 shadow-[0_12px_32px_-14px_rgba(24,24,26,.3)] lg:bottom-4">
                <span className="text-[12.5px] text-dim">{savedFlash ? <span className="flex items-center gap-1.5 text-mint"><Check size={14} /> Saved</span> : dirty ? "You have unsaved changes." : "All changes saved."}</span>
                <div className="flex gap-2">
                  <button className="hr-btn hr-btn-sm hr-btn-ghost" disabled={!dirty} onClick={() => setDraft(toDraft(p))} data-testid="button-reset-profile">Reset</button>
                  <button className="hr-btn hr-btn-sm hr-btn-primary" disabled={!dirty || update.isPending} onClick={saveProfile} data-testid="button-save-profile">{update.isPending ? "Saving..." : "Save changes"}</button>
                </div>
              </div>
            </>
          )}
          {tab === "cvs" && <CvManager />}
          {tab === "answers" && <AnswersBank />}
          {tab === "plan" && (
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <Card className="p-6">
                <h2 className="text-[15px] font-medium">Plan</h2>
                <p className="mt-1 text-[12.5px] text-dim">Payments and portals roll out in stages. You will not be charged until your portals are live.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {([["single", "One portal", "50", "Indeed, Naukrigulf or Bayt · 20/day incl. emails"], ["all", "All portals", "100", "All four incl. LinkedIn · 20/day each"]] as [Plan, string, string, string][]).map(([v, n, price, d]) => (
                    <button key={v} type="button" disabled={update.isPending} onClick={() => p.plan !== v && patch({ plan: v, selectedPortal: v === "single" ? p.selectedPortal && p.selectedPortal !== "linkedin" ? p.selectedPortal : "bayt" : null }, `Plan changed to ${n}`)} className={cn("hr-card hr-hover p-5 text-left", p.plan === v && "!border-indigo bg-pink-soft")} data-testid={`button-plan-${v}`}>
                      <div className="flex items-center justify-between"><span className="text-[14px] font-medium">{n}</span>{p.plan === v && <Check size={15} className="text-indigo-soft" />}</div>
                      <div className="mt-3 flex items-baseline gap-1"><span className="text-[11px] text-dim">AED</span><span className="mono text-[30px] leading-none">{price}</span><span className="text-[11px] text-dim">/mo</span></div>
                      <p className="mt-2 text-[12px] text-dim">{d}</p>
                    </button>
                  ))}
                </div>
                {p.plan === "single" && (
                  <div className="mt-5">
                    <div className="mb-2 text-[12px] font-medium text-[#36363B]">Your portal</div>
                    <div className="flex flex-wrap gap-2">
                      {(["indeed", "naukrigulf", "bayt"] as Portal[]).map((x) => (
                        <button key={x} className={cn("hr-btn hr-btn-sm", p.selectedPortal === x && "!border-indigo !bg-pink-soft !text-indigo-soft")} disabled={update.isPending} onClick={() => patch({ selectedPortal: x }, `Portal set to ${portalLabel[x]}`)} data-testid={`button-portal-${x}`}>{portalLabel[x]}</button>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
              <Card className="flex flex-col p-6">
                <h2 className="text-[15px] font-medium">Agent</h2>
                <p className="mt-1 text-[12.5px] text-dim">Pause any time: on holiday, mid-offer, or just need a breather. Nothing already approved is lost.</p>
                <div className={cn("mt-5 flex items-center gap-3 rounded-[14px] border p-4", p.agentPaused ? "border-amber bg-[#FFEEC8]" : "border-mint bg-mint-soft")}>
                  <span className={cn("h-2 w-2 rounded-full", p.agentPaused ? "bg-amber" : "bg-mint hr-pulse")} />
                  <span className="text-[13px]" data-testid="text-agent-state">{p.agentPaused ? "Paused. No scans are running." : "On. Scanning at 09:00 and 18:00 Gulf time."}</span>
                </div>
                <button className={cn("hr-btn mt-auto", p.agentPaused ? "hr-btn-mint" : "")} style={{ marginTop: 20 }} disabled={update.isPending} onClick={() => patch({ agentPaused: !p.agentPaused }, p.agentPaused ? "Agent resumed" : "Agent paused")} data-testid="button-pause-agent">
                  {p.agentPaused ? <><Play size={14} /> Resume agent</> : <><Pause size={14} /> Pause agent</>}
                </button>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
