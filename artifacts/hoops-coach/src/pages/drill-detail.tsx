import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Clock, Check, Megaphone } from "lucide-react";
import { useListDrills } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { addCompletion, useLocalHistory } from "@/lib/storage";
import { cn } from "@/lib/utils";

export default function DrillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useListDrills();
  const { reports, completions } = useLocalHistory();
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [celebrate, setCelebrate] = useState(false);
  const drill = data?.find((d) => d.id === id) ?? reports.find((r) => r.nextDrill?.id === id)?.nextDrill;
  const times = completions.filter((c) => c.drillId === id).length;

  if (isLoading && !drill) return <div className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-40 rounded-2xl" /></div>;
  if (!drill) return (
    <div className="py-16 text-center">
      <p className="font-display text-2xl font-bold">Drill not found</p>
      <Link href="/drills" className="mt-4 inline-block font-semibold text-primary" data-testid="link-back-drills">Back to drills</Link>
    </div>
  );

  const toggle = (i: number) => setChecked((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const complete = () => {
    addCompletion({ drillId: drill.id, title: drill.title, skill: drill.skill, minutes: drill.minutes });
    setCelebrate(true);
    setChecked(new Set());
    setTimeout(() => setCelebrate(false), 2600);
  };

  return (
    <div>
      <Link href="/drills" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground" data-testid="link-back"><ArrowLeft className="h-4 w-4" /> All drills</Link>
      <p className="font-mono-x text-xs uppercase tracking-widest text-primary">{drill.skill}</p>
      <h1 className="font-display mt-1 text-4xl font-extrabold md:text-5xl" data-testid="text-drill-title">{drill.title}</h1>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <span className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1"><Clock className="h-3.5 w-3.5" /> {drill.minutes} min</span>
        <span className="rounded-full bg-secondary px-3 py-1" data-testid="text-times-done">Done {times} time{times === 1 ? "" : "s"}</span>
      </div>
      <p className="mt-5 max-w-2xl text-lg">{drill.description}</p>

      <div className="mt-6 flex gap-3 rounded-2xl bg-accent p-5 text-accent-foreground">
        <Megaphone className="h-6 w-6 shrink-0" />
        <div><p className="text-xs font-bold uppercase tracking-wider">Say this out loud</p><p className="font-display text-2xl font-bold">"{drill.cue}"</p></div>
      </div>

      <ol className="mt-6 space-y-2">
        {drill.steps.map((s, i) => (
          <li key={i}>
            <button onClick={() => toggle(i)} data-testid={`step-${i}`} className={cn("flex w-full items-start gap-4 rounded-2xl border bg-card p-4 text-left transition-all", checked.has(i) ? "border-primary" : "border-card-border")}>
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono-x text-sm font-bold transition-colors", checked.has(i) ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                {checked.has(i) ? <Check className="pop h-4 w-4" /> : i + 1}
              </span>
              <span className={cn("pt-1 transition-opacity", checked.has(i) && "opacity-60")}>{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-24 z-20 mt-8 md:bottom-6">
        <button onClick={complete} data-testid="button-complete" className="relative w-full overflow-hidden rounded-full bg-primary py-4 text-lg font-bold text-primary-foreground shadow-lg transition-transform active:scale-[.97]">
          {celebrate ? <span className="pop inline-flex items-center gap-2"><Check className="h-5 w-5" /> Nice work. Practice logged.</span> : "I finished this drill"}
        </button>
      </div>
      {celebrate && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center" aria-live="polite">
          <div className="pop grid h-40 w-40 place-items-center rounded-full bg-accent text-accent-foreground shadow-2xl">
            <div className="text-center"><Check className="mx-auto h-12 w-12" strokeWidth={3} /><p className="font-display text-xl font-extrabold">Swish!</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
