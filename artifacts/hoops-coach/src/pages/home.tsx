import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Camera, ShieldCheck, Flame, FileText } from "lucide-react";
import { useHealthCheck } from "@workspace/api-client-react";
import { useLocalHistory, dayStreak } from "@/lib/storage";

export default function HomePage() {
  const { reports, completions } = useLocalHistory();
  const health = useHealthCheck({ query: { queryKey: ["/api/healthz"], retry: 0, staleTime: 60000 } });
  const streak = dayStreak(completions);
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-primary text-primary-foreground">
        <img src={`${import.meta.env.BASE_URL}hero.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-luminosity" />
        <div className="court-lines relative p-6 pt-24 md:p-10 md:pt-40">
          <p className="font-mono-x text-xs uppercase tracking-widest">Driveway film room</p>
          <h1 className="font-display mt-2 text-5xl font-extrabold leading-[0.95] md:text-7xl">Every rep<br />teaches <span className="bg-accent px-2 text-accent-foreground">something.</span></h1>
          <p className="mt-4 max-w-md text-primary-foreground/90">Record a few seconds of practice. Get kind, honest tips based on what the camera actually caught.</p>
          <Link href="/review" data-testid="button-start-review" className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 font-bold text-accent-foreground transition-transform hover:scale-[1.03] active:scale-95">
            <Camera className="h-5 w-5" /> Start a review <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Reviews saved" value={reports.length} testid="stat-reviews" />
        <Stat label="Practices done" value={completions.length} testid="stat-practices" />
        <div className="col-span-2 flex items-center gap-3 rounded-2xl bg-accent p-4 md:col-span-1">
          <Flame className="h-7 w-7" />
          <div><p className="font-display text-2xl font-extrabold" data-testid="stat-streak">{streak} day{streak === 1 ? "" : "s"}</p><p className="text-sm">practice streak</p></div>
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold">Recent reviews</h2>
          {reports.length > 0 && <Link href="/progress" className="text-sm font-semibold text-primary" data-testid="link-all-reviews">See all</Link>}
        </div>
        {reports.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center" data-testid="empty-reviews">
            <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="font-display mt-3 text-lg font-bold">No reviews yet</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">Your first review will show up here after you upload a photo or clip. Nothing is guessed until then.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {reports.slice(0, 3).map((r) => (
              <Link key={r.id} href={`/progress?report=${r.id}`} data-testid={`link-report-${r.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-card-border bg-card p-4 transition-colors hover:border-primary">
                <div className="min-w-0"><p className="truncate font-semibold">{r.title}</p><p className="text-sm text-muted-foreground">{r.skillFocus} · {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</p></div>
                <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="flex gap-3 rounded-2xl border border-card-border bg-card p-5">
        <ShieldCheck className="h-6 w-6 shrink-0 text-primary" />
        <div className="text-sm">
          <p className="font-semibold">Private by design</p>
          <p className="mt-1 text-muted-foreground">With a parent's consent, silent video clips go to Gemini for movement review; pictures, observations and notes go to OpenAI for coaching. We don't save footage on our server. Player profiles and recurring-feedback history stay in this browser.</p>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground" data-testid="status-service">
            <span className={`h-2 w-2 rounded-full ${health.isSuccess ? "bg-chart-2" : health.isError ? "bg-destructive" : "bg-border"}`} />
            {health.isSuccess ? "Coach service is online" : health.isError ? "Coach service is unreachable right now" : "Checking coach service"}
          </p>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, testid }: { label: string; value: number; testid: string }) {
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="font-display text-3xl font-extrabold" data-testid={testid}>{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
