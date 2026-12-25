import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { format } from "date-fns";
import { ArrowLeft, ChevronRight, Trash2, Check, X } from "lucide-react";
import { PageTitle } from "@/components/shell";
import { ReportView } from "@/components/report-view";
import { RecurringFeedback } from "@/components/recurring-feedback";
import { useLocalHistory, deleteReport, removeCompletion, dayStreak } from "@/lib/storage";
import { cn } from "@/lib/utils";

export default function ProgressPage() {
  const search = useSearch();
  const { reports, completions, players } = useLocalHistory();
  const [playerId, setPlayerId] = useState("");
  const visibleReports = playerId ? reports.filter(r => r.playerId === playerId) : reports;
  const [tab, setTab] = useState<"reviews" | "practice">("reviews");
  const [openId, setOpenId] = useState<string | null>(() => new URLSearchParams(search).get("report"));
  const open = reports.find((r) => r.id === openId);
  const minutes = completions.reduce((a, c) => a + c.minutes, 0);
  const bySkill = useMemo(() => { const m: Record<string, number> = {}; completions.forEach((c) => (m[c.skill] = (m[c.skill] ?? 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]); }, [completions]);
  const max = bySkill[0]?.[1] ?? 1;

  if (open) return (
    <div>
      <button onClick={() => setOpenId(null)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground" data-testid="button-back-list"><ArrowLeft className="h-4 w-4" /> All reviews</button>
      <ReportView report={open} />
      <button onClick={() => { deleteReport(open.id); setOpenId(null); }} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-destructive" data-testid="button-delete-report"><Trash2 className="h-4 w-4" /> Delete this review</button>
    </div>
  );

  return (
    <div>
      <PageTitle eyebrow="Saved on this device" title="Progress" />
      <div className="mb-6 space-y-4">
        <label htmlFor="history-player" className="block text-sm font-bold">Player coaching history</label>
        <select id="history-player" data-testid="filter-player-history" value={playerId} onChange={e => setPlayerId(e.target.value)} className="w-full rounded-xl border border-border bg-card p-3">
          <option value="">All players and older unassigned reviews</option>
          {players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {playerId && <RecurringFeedback playerId={playerId} playerName={players.find(p => p.id === playerId)?.name} />}
      </div>
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[["Reviews", reports.length], ["Practices", completions.length], ["Minutes", minutes]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-card-border bg-card p-4"><p className="font-display text-3xl font-extrabold">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
        ))}
      </div>
      {bySkill.length > 0 && (
        <div className="mb-6 rounded-2xl bg-primary p-5 text-primary-foreground">
          <p className="font-display text-lg font-bold">Practice mix · {dayStreak(completions)}-day streak</p>
          <div className="mt-3 space-y-2">{bySkill.map(([s, n]) => (
            <div key={s} className="flex items-center gap-3 text-sm"><span className="w-24 shrink-0">{s}</span><div className="h-3 flex-1 rounded-full bg-primary-foreground/20"><div className="h-3 rounded-full bg-accent" style={{ width: `${(n / max) * 100}%` }} /></div><span className="font-mono-x w-6 text-right">{n}</span></div>
          ))}</div>
        </div>
      )}
      <div className="mb-4 inline-flex rounded-full bg-secondary p-1">
        {(["reviews", "practice"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} data-testid={`tab-${t}`} className={cn("rounded-full px-5 py-2 text-sm font-semibold capitalize transition-colors", tab === t ? "bg-card shadow" : "text-muted-foreground")}>{t}</button>
        ))}
      </div>

      {tab === "reviews" && (visibleReports.length === 0 ? (
        <Empty text="No reviews saved yet. Finished reviews appear here, even after you close the app." cta="Start a review" href="/review" />
      ) : (
        <div className="space-y-2">{visibleReports.map((r) => (
          <button key={r.id} onClick={() => setOpenId(r.id)} data-testid={`row-report-${r.id}`} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-card-border bg-card p-4 text-left hover:border-primary">
            <div className="min-w-0"><p className="truncate font-semibold">{r.title}</p><p className="text-sm text-muted-foreground">{r.playerName || "Unassigned"} · {r.skillFocus} · {format(new Date(r.createdAt), "MMM d, yyyy")} · {r.confidence} view</p></div>
            <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
          </button>
        ))}</div>
      ))}

      {tab === "practice" && (completions.length === 0 ? (
        <Empty text="No practices logged yet. Finish a drill to mark it here." cta="Browse drills" href="/drills" />
      ) : (
        <div className="space-y-2">{completions.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-card-border bg-card p-4" data-testid={`row-completion-${c.id}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent"><Check className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.title}</p><p className="text-sm text-muted-foreground">{c.skill} · {c.minutes} min · {format(new Date(c.at), "MMM d, h:mm a")}</p></div>
            <button onClick={() => removeCompletion(c.id)} aria-label="Remove" className="p-2 text-muted-foreground hover:text-destructive" data-testid={`button-remove-completion-${c.id}`}><X className="h-4 w-4" /></button>
          </div>
        ))}</div>
      ))}
    </div>
  );
}

function Empty({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center" data-testid="empty-progress">
      <p className="mx-auto max-w-xs text-muted-foreground">{text}</p>
      <Link href={href} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground" data-testid="link-empty-cta">{cta}</Link>
    </div>
  );
}
