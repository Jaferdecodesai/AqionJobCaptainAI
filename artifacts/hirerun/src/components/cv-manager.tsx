import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Pencil, Star, Trash2, UploadCloud, Check, X } from "lucide-react";
import { useDeleteCv, useListCvs, useUpdateCv, useUploadCv, type Cv } from "@workspace/api-client-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Chip, Skel } from "@/components/hr";
import { CvReviewPanel } from "@/components/cv-review";
import { useRefresh, errMsg } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { ago } from "@/lib/format";

const MAX = 5 * 1024 * 1024;
const mimeFor = (name: string, t: string) => {
  if (t) return t;
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "application/pdf";
  if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return "text/plain";
};

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result ?? "");
      resolve(s.includes(",") ? s.slice(s.indexOf(",") + 1) : s);
    };
    r.onerror = () => reject(new Error("Could not read that file."));
    r.readAsDataURL(file);
  });
}

export function CvManager({ compact }: { compact?: boolean }) {
  const { data: cvs, isLoading } = useListCvs();
  const upload = useUploadCv();
  const refresh = useRefresh();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const full = (cvs?.length ?? 0) >= 3;

  const pick = (f: File | undefined | null) => {
    setError(null);
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "txt"].includes(ext ?? "")) return setError("Use a PDF, DOCX or TXT file.");
    if (f.size > MAX) return setError("That file is over 5 MB. Export a lighter version and try again.");
    setFile(f);
    if (!label) setLabel(f.name.replace(/\.[^.]+$/, "").slice(0, 60));
  };

  const submit = async () => {
    if (!file || !label.trim()) return;
    setError(null);
    try {
      const fileBase64 = await readBase64(file);
      upload.mutate(
        { data: { label: label.trim().slice(0, 60), fileName: file.name, mimeType: mimeFor(file.name, file.type), fileBase64 } },
        {
          onSuccess: (cv) => {
            setFile(null);
            setLabel("");
            refresh("cvs", "summary", "activity");
            toast({ title: "CV read and saved", description: `${cv.label}: ${cv.skills.length} skills, ${cv.wordCount} words.` });
          },
          onError: (e) => setError(errMsg(e, "We could not parse that CV.")),
        },
      );
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="grid gap-4">
      {isLoading ? (
        <div className="hr-card p-6"><Skel className="h-4 w-1/3" /><Skel className="mt-3 h-3 w-2/3" /></div>
      ) : (
        <AnimatePresence initial={false}>
          {cvs?.map((cv) => <CvRow key={cv.id} cv={cv} compact={compact} />)}
        </AnimatePresence>
      )}

      {!full ? (
        <div
          className={`hr-card border-dashed p-5 transition-colors ${drag ? "!border-pink-deep bg-pink-soft" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        >
          <input ref={inputRef} type="file" accept=".pdf,.docx,.txt" className="hidden" data-testid="input-cv-file" onChange={(e) => pick(e.target.files?.[0])} />
          {!file ? (
            <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center gap-2 py-6 text-center" data-testid="button-pick-cv">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pink-soft text-pink-deep"><UploadCloud size={20} /></span>
              <span className="text-[14px] font-medium">Drop a CV here, or browse</span>
              <span className="text-[12px] text-dim">PDF, DOCX or TXT · up to 5 MB · {3 - (cvs?.length ?? 0)} of 3 slots left</span>
            </button>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[12.5px] text-dim">
                  <FileText size={14} /> <span className="truncate">{file.name}</span>
                  <span className="mono">· {(file.size / 1024).toFixed(0)} KB</span>
                </div>
                <input className="hr-input" maxLength={60} data-testid="input-cv-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label, e.g. Finance Manager" />
              </div>
              <div className="flex gap-2">
                <button className="hr-btn hr-btn-ghost" onClick={() => setFile(null)} disabled={upload.isPending}>Cancel</button>
                <button className="hr-btn hr-btn-primary" onClick={submit} disabled={upload.isPending || !label.trim()} data-testid="button-upload-cv">
                  {upload.isPending ? "Reading your CV..." : "Upload and read"}
                </button>
              </div>
              {upload.isPending && (
                <div className="h-1 overflow-hidden rounded-full bg-[#E4E6EE] sm:col-span-2"><div className="hr-indet h-full w-full rounded-full bg-pink-deep" /></div>
              )}
            </div>
          )}
          {error && <p className="mt-3 text-[12.5px] text-rose" data-testid="text-cv-error">{error}</p>}
        </div>
      ) : (
        <p className="text-center text-[12px] text-dim">Three CVs is the limit. Delete one to upload another.</p>
      )}
    </div>
  );
}

function CvRow({ cv, compact }: { cv: Cv; compact?: boolean }) {
  const update = useUpdateCv();
  const del = useDeleteCv();
  const refresh = useRefresh();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(cv.label);
  const [confirm, setConfirm] = useState(false);
  const save = (data: { label?: string; isDefault?: boolean }) =>
    update.mutate({ id: cv.id, data }, { onSuccess: () => { setEditing(false); refresh("cvs"); }, onError: (e) => toast({ title: "Could not update", description: errMsg(e) }) });

  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }} className="hr-card p-5" data-testid={`card-cv-${cv.id}`}>
      <div className="flex items-start gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pink-soft text-pink-deep"><FileText size={18} /></span>
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex gap-2">
              <input autoFocus className="hr-input !py-1.5" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} data-testid={`input-rename-cv-${cv.id}`} />
              <button className="hr-btn hr-btn-sm" onClick={() => name.trim() && save({ label: name.trim() })} aria-label="Save name"><Check size={14} /></button>
              <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => { setEditing(false); setName(cv.label); }} aria-label="Cancel"><X size={14} /></button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[15px]">{cv.label}</span>
              {cv.isDefault && <Chip bg="#DCF5E9" tone="#136C48"><Star size={10} /> Default</Chip>}
              {cv.yearsExperience != null && <Chip><span className="mono">{cv.yearsExperience}</span> yrs</Chip>}
            </div>
          )}
          <div className="mt-1 text-[11.5px] text-dim">{cv.fileName} · <span className="mono">{cv.wordCount}</span> words · uploaded {ago(cv.createdAt)}</div>
          {cv.summary && <p className="mt-3 text-[13px] leading-relaxed text-[#2F3340]">{cv.summary}</p>}
          {cv.titles.length > 0 && <div className="mt-3 text-[12px] text-dim">Roles held: <span className="text-[#2F3340]">{cv.titles.join(" · ")}</span></div>}
          {cv.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cv.skills.slice(0, compact ? 10 : 24).map((s) => <span key={s} className="hr-chip">{s}</span>)}
              {cv.skills.length > (compact ? 10 : 24) && <span className="hr-chip">+{cv.skills.length - (compact ? 10 : 24)}</span>}
            </div>
          )}
        </div>
        {!editing && (
          <div className="flex shrink-0 gap-1">
            {!cv.isDefault && (
              <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => save({ isDefault: true })} data-testid={`button-default-cv-${cv.id}`} title="Make default"><Star size={14} /></button>
            )}
            <button className="hr-btn hr-btn-sm hr-btn-ghost" onClick={() => setEditing(true)} data-testid={`button-rename-cv-${cv.id}`} title="Rename"><Pencil size={14} /></button>
            <button className="hr-btn hr-btn-sm hr-btn-ghost hover:!text-rose" onClick={() => setConfirm(true)} data-testid={`button-delete-cv-${cv.id}`} title="Delete"><Trash2 size={14} /></button>
          </div>
        )}
      </div>
      {!compact && <CvReviewPanel cv={cv} />}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="rounded-[20px] border-line bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{cv.label}"?</AlertDialogTitle>
            <AlertDialogDescription>Matches scored against this CV stay, but new matches will use your other CVs.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-rose text-white hover:bg-rose/90"
              data-testid={`button-confirm-delete-cv-${cv.id}`}
              onClick={() => del.mutate({ id: cv.id }, { onSuccess: () => { refresh("cvs", "summary"); toast({ title: "CV deleted" }); }, onError: (e) => toast({ title: "Could not delete", description: errMsg(e) }) })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
