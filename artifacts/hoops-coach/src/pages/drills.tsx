import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Clock, Check, AlertTriangle, ArrowRight } from "lucide-react";
import { useListDrills, getListDrillsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTitle } from "@/components/shell";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocalHistory } from "@/lib/storage";
import { friendlyError } from "@/lib/errors";
import { cn } from "@/lib/utils";

export default function DrillsPage() {
  const { data, isLoading, isError, error } = useListDrills();
  const qc = useQueryClient();
  const { completions } = useLocalHistory();
  const [skill, setSkill] = useState("All");
  const [maxMin, setMaxMin] = useState(0);
  const skills = useMemo(() => ["All", ...Array.from(new Set((data ?? []).map((d) => d.skill)))], [data]);
  const done = useMemo(() => { const m = new Map<string, number>(); completions.forEach((c) => m.set(c.drillId, (m.get(c.drillId) ?? 0) + 1)); return m; }, [completions]);
  const list = (data ?? []).filter((d) => (skill === "All" || d.skill === skill) && (!maxMin || d.minutes <= maxMin));

  return (
    <div>
      <PageTitle eyebrow="Practice library" title="Drills" sub="Short, fun reps for the driveway or the gym. Tap one to see the steps." />
      <div className="-mx-5 mb-3 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {skills.map((s) => (
          <button key={s} onClick={() => setSkill(s)} data-testid={`filter-skill-${s}`} className={cn("shrink-0 rounded-full border-2 px-4 py-2 text-sm font-semibold", skill === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>{s}</button>
        ))}
      </div>
      <div className="mb-6 flex gap-2">
        {[0, 5, 10].map((m) => (
          <button key={m} onClick={() => setMaxMin(m)} data-testid={`filter-time-${m}`} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold", maxMin === m ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground")}>{m ? `${m} min or less` : "Any length"}</button>
        ))}
      </div>

      {isLoading && <div className="grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>}
      {isError && (
        <div className="rounded-2xl border-2 border-destructive/40 bg-card p-5" data-testid="error-drills">
          <p className="flex items-center gap-2 font-bold"><AlertTriangle className="h-5 w-5 text-destructive" /> Drills didn't load</p>
          <p className="mt-1 text-sm text-muted-foreground">{friendlyError(error)}</p>
          <button onClick={() => qc.invalidateQueries({ queryKey: getListDrillsQueryKey() })} className="mt-3 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground" data-testid="button-retry-drills">Retry</button>
        </div>
      )}
      {data && list.length === 0 && <p className="rounded-2xl border-2 border-dashed border-border p-8 text-center text-muted-foreground" data-testid="empty-drills">No drills match those filters.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((d, i) => (
          <Link key={d.id} href={`/drills/${d.id}`} data-testid={`card-drill-${d.id}`} style={{ animationDelay: `${i * 40}ms` }}
            className="rise group flex flex-col rounded-2xl border border-card-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary">
            <div className="flex items-center justify-between">
              <span className="font-mono-x text-[11px] uppercase tracking-wider text-primary">{d.skill}</span>
              {done.get(d.id) ? <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold"><Check className="h-3 w-3" /> x{done.get(d.id)}</span> : null}
            </div>
            <h3 className="font-display mt-2 text-xl font-bold">{d.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{d.description}</p>
            <div className="mt-auto flex items-center justify-between pt-4 text-sm">
              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {d.minutes} min</span>
              <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
