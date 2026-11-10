import { useGetProfile } from "@workspace/api-client-react";
import { isLowFit, LOW_FIT_ACTION, LOW_FIT_NOTE } from "@/lib/fit";

export function LowFitNote({
  score,
  pending = false,
  onApply,
}: {
  score: number;
  pending?: boolean;
  onApply: () => void;
}) {
  const profile = useGetProfile();
  const min = profile.data?.minMatchScore ?? 60;
  if (!isLowFit(score, min)) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="note-low-fit">
      <p className="text-[12.5px] leading-relaxed text-dim">{LOW_FIT_NOTE}</p>
      <button type="button" className="hr-btn hr-btn-sm" onClick={onApply} disabled={pending} data-testid="button-tailor-apply">
        {pending ? "Tailoring" : LOW_FIT_ACTION}
      </button>
    </div>
  );
}
