import { feedbackCounts, useLocalHistory } from "@/lib/storage";

export const FEEDBACK_LABELS: Record<string, string> = {
  "shooting-balance": "Shooting balance", "shooting-elbow": "Shooting elbow position",
  "shooting-follow-through": "Shooting follow-through", "shooting-leg-drive": "Using legs on shots",
  "layup-footwork": "Layup steps", "dribble-control": "Dribble control",
  "dribble-eyes-up": "Eyes up while dribbling", "dribble-weak-hand": "Weaker-hand dribbling",
  "dribble-protection": "Protecting the dribble", "passing-step": "Stepping into passes",
  "passing-accuracy": "Pass accuracy", "passing-readiness": "Ready to pass or receive",
  "footwork-pivot": "Pivot technique", "footwork-stops": "Controlled stops",
  "footwork-balance": "Footwork balance", "defense-stance": "Defensive stance",
  "defense-slides": "Defensive slides", "defense-position": "Defensive positioning",
  "rebounding-box-out": "Boxing out",
};

export function RecurringFeedback({ playerId, playerName }: { playerId: string; playerName?: string }) {
  const { reports } = useLocalHistory();
  const own = reports.filter(r => r.playerId === playerId);
  const counts = Object.entries(feedbackCounts(reports, playerId)).sort((a, b) => b[1] - a[1]);
  return (
    <section className="space-y-3 rounded-2xl border-2 border-primary/30 bg-card p-5" data-testid="player-feedback-memory">
      <h3 className="font-display text-xl font-bold">{playerName || "Player"}'s coaching memory</h3>
      <p className="text-sm text-muted-foreground">{own.length} saved review{own.length === 1 ? "" : "s"} linked to this player on this device.</p>
      {counts.length ? <ul className="space-y-2">{counts.map(([key, count]) =>
        <li key={key} className="flex items-center justify-between gap-3 text-sm" data-testid={`feedback-count-${key}`}>
          <span>{FEEDBACK_LABELS[key] || key}</span>
          <span className={`shrink-0 rounded-full px-3 py-1 font-bold ${count > 1 ? "bg-accent" : "bg-secondary"}`}>{count} review{count === 1 ? "" : "s"}</span>
        </li>)}</ul> : <p className="text-sm">No categorized coaching points yet. New reviews will build this history.</p>}
      <p className="text-xs text-muted-foreground">Counts group similar coaching points, once per saved review—not the number of mistakes or plays. AI categorization can vary. A point missing from a later review does not prove it is fixed. Deleting reviews updates the counts; older unassigned reviews are excluded.</p>
    </section>
  );
}
