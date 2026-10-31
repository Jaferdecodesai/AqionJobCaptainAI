import { useEffect, useState, type ReactNode, type HTMLAttributes } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { scoreTone } from "@/lib/format";

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <g transform="rotate(-13 32 32)">
        <path d="M17 48 30 15h12l-6.5 14.5H50L36.5 50h-11l7.5-12.5h-8L20 48Z" fill="#6E6BFF" />
        <circle cx="47" cy="17" r="3.5" fill="#E8C9A0" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 select-none", className)}>
      <LogoMark size={30} />
      <span className="text-[21px] font-semibold tracking-[-0.045em] text-text">HireRun</span>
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

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 pb-7 pt-2 md:flex-row md:items-end md:justify-between hr-rise">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-3">{eyebrow}</div>}
        <h1 className="text-[28px] md:text-[32px] font-medium leading-[1.15] tracking-[-0.035em] text-text">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-[13.5px] text-dim">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function ScoreRing({ score, size = 52, stroke = 4 }: { score: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = scoreTone(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} data-testid="score-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#262A36" strokeWidth={stroke} fill="none" />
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

/** Spinning progress ring shown while an agent run is live. */
export function RunRing({ size = 44, label }: { size?: number; label?: ReactNode }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 hr-spin">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#2B2B40" strokeWidth={3} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#8E8AFF" strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${c * 0.3} ${c}`} />
      </svg>
      {label}
    </div>
  );
}

export function CheckBurst({ size = 44 }: { size?: number }) {
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className="grid place-items-center rounded-full bg-mint/15 text-mint"
      style={{ width: size, height: size }}
    >
      <Check size={size * 0.48} strokeWidth={2.4} />
    </motion.div>
  );
}

export function Chip({ children, tone, className }: { children: ReactNode; tone?: string; className?: string }) {
  return (
    <span className={cn("hr-chip", className)} style={tone ? { color: tone, borderColor: tone + "40", background: tone + "12" } : undefined}>
      {children}
    </span>
  );
}

export function Empty({ title, body, action, icon }: { title: string; body?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="hr-card flex flex-col items-center px-6 py-16 text-center hr-rise" data-testid="empty-state">
      {icon && <div className="mb-5 text-mint">{icon}</div>}
      <div className="serif text-[34px] leading-tight text-sand md:text-[40px]">{title}</div>
      {body && <p className="mt-3 max-w-md text-[13px] text-dim">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  return (
    <div className="hr-card flex flex-col items-center gap-3 px-6 py-12 text-center" data-testid="error-state">
      <AlertTriangle className="text-amber" size={26} />
      <div className="text-[15px] font-medium">That did not load.</div>
      <p className="max-w-sm text-[12.5px] text-dim">{message ?? "The agent is fine; this view could not reach it. Try again in a moment."}</p>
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
    <div className="grid gap-4">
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
      <span className="mb-1.5 block text-[12px] font-medium text-[#C3C7D4]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11.5px] text-dim">{hint}</span>}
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
          <span key={t} className="inline-flex items-center gap-1 rounded-full border border-[#3A3760] bg-[#22213A] py-0.5 pl-2.5 pr-1 text-[12px] text-indigo-soft">
            {t}
            <button type="button" aria-label={`Remove ${t}`} className="grid h-4 w-4 place-items-center rounded-full hover:bg-white/10" onClick={() => onChange(value.filter((x) => x !== t))}>
              <X size={10} />
            </button>
          </span>
        ))}
        <input
          data-testid={testId}
          className="min-w-[120px] flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#6B7184]"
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
            <button type="button" key={s} onClick={() => add(s)} className="rounded-full border border-dashed border-[#353a4b] px-2.5 py-0.5 text-[11.5px] text-dim transition-colors hover:border-indigo hover:text-indigo-soft">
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
    <div className="inline-flex flex-wrap gap-1 rounded-[13px] border border-line bg-[#10121A] p-1" data-testid={testId}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          data-testid={`${testId ?? "seg"}-${o.value}`}
          className={cn(
            "relative rounded-[9px] px-3 py-1.5 text-[12.5px] transition-colors",
            value === o.value ? "text-text" : "text-dim hover:text-text",
          )}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${testId ?? "x"}`} className="absolute inset-0 rounded-[9px] border border-[#3A3760] bg-[#232239]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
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

export function CompanyBadge({ name, size = 40 }: { name: string; size?: number }) {
  const palette = [
    ["#302B26", "#E8C9A0"],
    ["#26263F", "#B5B3FF"],
    ["#1D2E28", "#7FE6B9"],
    ["#33291D", "#FFC978"],
    ["#2A2433", "#D3BCE8"],
  ];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = palette[h % palette.length];
  const ini = name.replace(/[^\p{L}\p{N}& ]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "·";
  return (
    <div className="grid shrink-0 place-items-center rounded-[11px] font-semibold" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.3 }}>
      {ini}
    </div>
  );
}
