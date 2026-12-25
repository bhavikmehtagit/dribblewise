import { Link } from "wouter";
import { format } from "date-fns";
import { Sparkles, Target, Eye, Info, ArrowRight, Clock } from "lucide-react";
import { feedbackCounts, useLocalHistory, type SavedReport } from "@/lib/storage";
import { RecurringFeedback, FEEDBACK_LABELS } from "./recurring-feedback";
import { cn } from "@/lib/utils";

const CONF = {
  limited: { label: "Limited view", bar: 1, note: "The coach could only see part of the action. Treat these tips as gentle guesses." },
  moderate: { label: "Moderate view", bar: 2, note: "The coach saw enough for useful tips, but some moments were unclear." },
  clear: { label: "Clear view", bar: 3, note: "The footage gave the coach a clear view of the visible action." },
} as const;

export function ConfidenceMeter({ level }: { level: keyof typeof CONF }) {
  const c = CONF[level] ?? CONF.limited;
  return (
    <div className="flex items-center gap-2" data-testid="status-confidence">
      <div className="flex gap-1">{[1, 2, 3].map((i) => <span key={i} className={cn("h-2 w-5 rounded-full", i <= c.bar ? "bg-primary" : "bg-border")} />)}</div>
      <span className="text-sm font-semibold">{c.label}</span>
    </div>
  );
}

export function ReportView({ report }: { report: SavedReport }) {
  const c = CONF[report.confidence] ?? CONF.limited;
  const { reports } = useLocalHistory();
  const counts = feedbackCounts(reports, report.playerId);
  return (
    <article className="space-y-5" data-testid={`report-${report.id}`}>
      <div className="court-lines relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground md:p-8">
        <p className="font-mono-x text-xs uppercase tracking-widest opacity-80">
          {report.playerName && `${report.playerName} · `}{report.skillFocus} · {report.analysisMode === "video" ? "Video motion review" : report.mediaType === "video" ? `${report.frameCount} still frames (legacy)` : "1 photo"} · {format(new Date(report.createdAt), "MMM d, h:mm a")}
        </p>
        <h2 className="font-display mt-2 text-3xl font-extrabold md:text-4xl" data-testid="text-report-title">{report.title}</h2>
        <p className="mt-3 max-w-2xl text-primary-foreground/90">{report.summary}</p>
      </div>

      {report.playerId && <RecurringFeedback playerId={report.playerId} playerName={report.playerName} />}

      <div className="rounded-2xl border border-card-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display font-bold"><Info className="h-4 w-4 text-primary" /> What the coach could see</p>
          <ConfidenceMeter level={report.confidence} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{c.note}</p>
        <p className="mt-2 text-sm" data-testid="text-limitations">{report.limitations}</p>
      </div>

      {report.strengths.length > 0 && (
        <section className="rounded-2xl bg-accent p-5 text-accent-foreground">
          <h3 className="font-display flex items-center gap-2 text-xl font-bold"><Sparkles className="h-5 w-5" /> Going well</h3>
          <ul className="mt-3 space-y-2">
            {report.strengths.map((s, i) => <li key={i} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />{s}</li>)}
          </ul>
        </section>
      )}

      {report.improvements.length > 0 && (
        <section>
          <h3 className="font-display mb-3 flex items-center gap-2 text-xl font-bold"><Target className="h-5 w-5 text-primary" /> Try next</h3>
          <div className="space-y-3">
            {report.improvements.map((t, i) => (
              <div key={i} className="rounded-2xl border border-card-border bg-card p-5">
                <span className="font-mono-x rounded-full bg-secondary px-2.5 py-1 text-[11px] uppercase">{t.skill}</span>
                {t.feedbackKey && counts[t.feedbackKey] > 1 && <p className="mt-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold" data-testid={`repeat-${t.feedbackKey}`}>
                  Recurring · {FEEDBACK_LABELS[t.feedbackKey]} · seen in {counts[t.feedbackKey]} saved reviews
                </p>}
                <p className="mt-3">{t.observation}</p>
                <p className="mt-2 font-semibold text-primary">{t.action}</p>
                <p className="mt-3 flex gap-2 border-t border-dashed border-border pt-3 text-sm text-muted-foreground"><Eye className="mt-0.5 h-4 w-4 shrink-0" /> Seen in: {t.evidence}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {report.nextDrill && (
        <Link href={`/drills/${report.nextDrill.id}`} className="group block rounded-2xl border-2 border-foreground bg-card p-5 transition-transform hover:-translate-y-0.5" data-testid="link-next-drill">
          <p className="font-mono-x text-xs uppercase tracking-widest text-primary">Suggested drill</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h4 className="font-display text-2xl font-bold">{report.nextDrill.title}</h4>
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="h-3.5 w-3.5" /> {report.nextDrill.minutes} min · Cue: "{report.nextDrill.cue}"</p>
        </Link>
      )}

      <p className="font-display text-2xl font-bold leading-snug text-primary" data-testid="text-encouragement">{report.encouragement}</p>
    </article>
  );
}
