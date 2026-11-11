import { useEffect, useState, type ReactNode, type HTMLAttributes } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, Copy, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bucketMeta, scoreTone } from "@/lib/format";

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="JobCaptain">
      <path d="M8 40c3.2-16 12-22 24-22s20.8 6 24 22c-7 2.6-15 4.2-24 4.2S15 42.6 8 40Z" fill="#673DE6" />
      <path d="M6 38.5h52c1.6 7.2-2.4 13-11.5 15.2H17.5C8.4 51.5 4.4 45.7 6 38.5Z" fill="#673DE6" />
      <rect x="14" y="36" width="36" height="4.5" rx="1.2" fill="#18181A" />
      <circle cx="32" cy="27" r="6.2" fill="#F7F3EC" />
      <path d="M32 22.4 33.5 26h3.7l-3 2.2 1.1 3.5L32 29.4l-3.3 2.3 1.1-3.5-3-2.2h3.7L32 22.4Z" fill="#673DE6" />
    </svg>
  );
}

export function Wordmark({ className, size = 30 }: { className?: string; size?: number }) {
  return (
    <span className={cn("flex items-center gap-2 select-none", className)}>
      <LogoMark size={size} />
      <span className="text-[21px] font-semibold tracking-[-0.045em] text-text">JobCaptain</span>
    </span>
  );
}

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("hr-card", className)} {...rest}>
      {children}
    </div>
  );
}

/** Large soft-gray container that holds white cards. */
export function Shell({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("hr-shell", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionLabel({ children, right, className }: { children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3 px-1", className)}>
      <span className="eyebrow">{children}</span>
      {right}
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 pb-6 pt-1 md:flex-row md:items-end md:justify-between md:gap-5 md:pb-8 md:pt-2 hr-rise">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-3 hidden lg:block">{eyebrow}</div>}
        <h1 className="text-[24px] leading-[1.2] text-text md:text-[34px] md:leading-[1.15]">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-[13.5px] text-dim md:mt-3 md:text-[14px]">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 max-md:[&>*]:flex-1">{actions}</div>}
    </div>
  );
}

export function ScoreRing({ score, size = 52, stroke = 4, color }: { score: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = color ?? scoreTone(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} data-testid="score-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E9E9EC" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, score)) / 100) }}
          transition={{ type: "spring", stiffness: 140, damping: 22 }}
        />
      </svg>
      <span className="mono absolute inset-0 grid place-items-center font-medium" style={{ color: tone, fontSize: size * 0.3 }}>
        {Math.round(score)}
      </span>
    </div>
  );
}

export function RunRing({ size = 44, label }: { size?: number; label?: ReactNode }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 hr-spin">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E9E9EC" strokeWidth={3} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#673DE6" strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${c * 0.3} ${c}`} />
      </svg>
      {label}
    </div>
  );
}

export function CheckBurst({ size = 44 }: { size?: number }) {
  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 20 }}
      className="grid place-items-center rounded-full bg-mint-soft text-mint"
      style={{ width: size, height: size }}
    >
      <Check size={size * 0.48} strokeWidth={2.4} />
    </motion.div>
  );
}

export function Chip({ children, tone, bg, className, testId }: { children: ReactNode; tone?: string; bg?: string; className?: string; testId?: string }) {
  return (
    <span className={cn("hr-chip", className)} style={tone || bg ? { color: tone, background: bg ?? (tone ? tone + "18" : undefined) } : undefined} data-testid={testId}>
      {children}
    </span>
  );
}

export function BucketBadge({ bucket, className }: { bucket: string; className?: string }) {
  const b = bucketMeta[bucket] ?? bucketMeta.skip;
  return (
    <span className={cn("hr-chip", className)} style={{ background: b.bg, color: b.fg }} data-testid={`badge-bucket-${bucket}`}>
      {b.label}
    </span>
  );
}

export function Empty({ title, body, action, icon }: { title: string; body?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="hr-shell hr-rise" data-testid="empty-state">
      <div className="hr-card flex flex-col items-center px-6 py-16 text-center">
        {icon && <div className="mb-6 grid h-14 w-14 place-items-center rounded-full bg-pink-soft text-pink-deep">{icon}</div>}
        <div className="font-display text-[22px] leading-tight md:text-[26px]">{title}</div>
        {body && <p className="mt-3 max-w-md text-[13.5px] text-dim">{body}</p>}
        {action && <div className="mt-7">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return (
    <div className="hr-card flex flex-col items-center gap-3 px-6 py-12 text-center" data-testid="error-state">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-[#FFEEC8] text-amber"><AlertTriangle size={20} /></span>
      <div className="text-[15px] font-medium">That did not load.</div>
      <p className="max-w-sm text-[13px] text-dim">{message ?? "Your agent is fine; this view could not reach it. Try again in a moment."}</p>
      {onRetry && (
        <button className="hr-btn hr-btn-sm mt-2" onClick={onRetry} data-testid="button-retry">
          <RotateCw size={13} /> Retry
        </button>
      )}
    </div>
  );
}

export function Skel({ className }: { className?: string }) {
  return <div className={cn("hr-skel", className)} />;
}

export function SkelCards({ n = 3, h = "h-40" }: { n?: number; h?: string }) {
  return (
    <div className="grid gap-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={cn("hr-card p-6", h)}>
          <Skel className="h-4 w-1/3" />
          <Skel className="mt-4 h-3 w-2/3" />
          <Skel className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="eyebrow mb-2 block !text-[10.5px] !text-[#36363B]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-dim">{hint}</span>}
    </label>
  );
}

export function TagInput({ value, onChange, placeholder, suggestions, testId }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; suggestions?: string[]; testId?: string }) {
  const [draft, setDraft] = useState("");
  const add = (t: string) => {
    const v = t.trim();
    if (!v || value.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...value, v]);
  };
  const rest = (suggestions ?? []).filter((s) => !value.includes(s));
  return (
    <div>
      <div className="hr-input flex min-h-[44px] flex-wrap items-center gap-1.5 !py-2">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-pink-soft py-0.5 pl-2.5 pr-1 text-[12.5px] text-[#331C74]">
            {t}
            <button type="button" aria-label={`Remove ${t}`} className="grid h-4 w-4 place-items-center rounded-full hover:bg-[#D9DBFF]" onClick={() => onChange(value.filter((x) => x !== t))}>
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          data-testid={testId}
          className="min-w-[120px] flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#9D9EA4]"
          value={draft}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
              setDraft("");
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => {
            if (draft.trim()) {
              add(draft);
              setDraft("");
            }
          }}
        />
      </div>
      {rest.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {rest.map((s) => (
            <button type="button" key={s} onClick={() => add(s)} className="rounded-full border border-dashed border-[#C6C6CC] px-2.5 py-0.5 text-[12px] text-dim transition-colors hover:border-pink-deep hover:text-pink-deep">
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, testId }: { options: { value: NoInfer<T>; label: ReactNode }[]; value: T; onChange: (v: NoInfer<T>) => void; testId?: string }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#E9E9EC] p-1" data-testid={testId}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          data-testid={`${testId ?? "seg"}-${o.value}`}
          className={cn("relative rounded-full px-3.5 py-1.5 text-[11px] transition-colors", value === o.value ? "text-text" : "text-dim hover:text-text")}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${testId ?? "x"}`} className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(24,24,26,.12)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          <span className="relative flex items-center gap-1.5">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Seconds elapsed while `active` is true. Resets when it turns false. */
export function useElapsed(active: boolean) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!active) { setS(0); return; }
    const t = setInterval(() => setS((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
  return s;
}

/** Honest, step-by-step progress for slow AI actions. */
export function AiProgress({ steps, elapsed, typical = "10 to 40 seconds", testId }: { steps: string[]; elapsed: number; typical?: string; testId?: string }) {
  const idx = Math.min(steps.length - 1, Math.floor(elapsed / 4));
  return (
    <div className="rounded-[16px] bg-[#F5F5F6] p-5" data-testid={testId ?? "ai-progress"}>
      <div className="h-1 overflow-hidden rounded-full bg-[#E9E9EC]"><div className="hr-indet h-full w-full rounded-full bg-pink-deep" /></div>
      <div className="mt-5 grid gap-2.5">
        {steps.map((t, i) => (
          <div key={t} className={cn("flex items-center gap-2.5 text-[13px] transition-opacity duration-300", i <= idx ? "opacity-100" : "opacity-35")}>
            {i < idx ? <Check size={14} className="text-mint" /> : i === idx ? <span className="h-2 w-2 rounded-full bg-pink-deep hr-pulse" /> : <span className="h-2 w-2 rounded-full bg-[#DEDEE2]" />}
            {t}
          </div>
        ))}
      </div>
      <p className="mt-5 text-[11px] text-dim">{elapsed}s elapsed · usually {typical} · please keep this tab open</p>
    </div>
  );
}

export function CopyButton({ text, label = "Copy", testId, onCopied }: { text: string; label?: string; testId?: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="hr-btn hr-btn-sm hr-btn-ghost"
      data-testid={testId}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          onCopied?.();
          setTimeout(() => setDone(false), 1400);
        })
      }
    >
      {done ? <Check size={12} className="text-mint" /> : <Copy size={12} />} {done ? "Copied" : label}
    </button>
  );
}

export function CompanyBadge({ name, size = 40 }: { name: string; size?: number }) {
  const palette = [
    ["#E6E8FF", "#331C74"],
    ["#DCF8E3", "#007A49"],
    ["#E9E9EC", "#222225"],
    ["#FFEEC8", "#9B4600"],
    ["#E6E8FF", "#331C74"],
  ];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = palette[h % palette.length];
  const ini = name.replace(/[^\p{L}\p{N}& ]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "·";
  return (
    <div className="mono grid shrink-0 place-items-center rounded-full font-semibold" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.3 }}>
      {ini}
    </div>
  );
}
