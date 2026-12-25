import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Camera, Upload, X, AlertTriangle, RotateCcw, ShieldCheck, Loader2 } from "lucide-react";
import { analyzeFootage, FootageInputSkill, type PlayerSelection } from "@workspace/api-client-react";
import { PlayerPicker } from "@/components/player-picker";
import { PlayerProfilePicker } from "@/components/player-profile-picker";
import { PageTitle } from "@/components/shell";
import { ReportView } from "@/components/report-view";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { validateFile, kindOf, photoFrame, videoFrames, MediaError, type Frame } from "@/lib/media";
import { friendlyError } from "@/lib/errors";
import { saveReport, useLocalHistory, type SavedReport } from "@/lib/storage";
import { reviewVideo } from "@/lib/video-review";
import { cn } from "@/lib/utils";

type Skill = (typeof FootageInputSkill)[keyof typeof FootageInputSkill];
const SKILLS = Object.values(FootageInputSkill) as Skill[];

export default function ReviewPage() {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [stage, setStage] = useState<"idle" | "extracting" | "ready" | "error">("idle");
  const [prog, setProg] = useState(0);
  const [mediaErr, setMediaErr] = useState("");
  const [skill, setSkill] = useState<Skill>("All-around");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [player, setPlayer] = useState<PlayerSelection | null>(null);
  const [report, setReport] = useState<SavedReport | null>(null);
  const [playerId, setPlayerId] = useState("");
  const { players } = useLocalHistory();
  const [busy, setBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [status, setStatus] = useState("");
  const controller = useRef<AbortController | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const upRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => controller.current?.abort(), []);

  const reset = () => {
    runId.current++;
    controller.current?.abort();
    setPlayer(null); setPlayerId(""); setConsent(false); setBusy(false);
    setFile(null); setUrl(null); setFrames([]); setStage("idle"); setMediaErr(""); setProg(0); setReviewError("");
  };

  const onPick = async (f: File | undefined) => {
    if (!f) return;
    reset();
    const bad = validateFile(f);
    if (bad) { setMediaErr(bad); setStage("error"); return; }
    const id = ++runId.current;
    const u = URL.createObjectURL(f);
    setFile(f); setUrl(u); setStage("extracting");
    try {
      const fr = kindOf(f) === "photo" ? await photoFrame(u, f) : await videoFrames(u, (d, t) => id === runId.current && setProg(Math.round((d / t) * 100)));
      if (id !== runId.current) return;
      setFrames(fr); setStage("ready");
    } catch (e) {
      if (id !== runId.current) return;
      setMediaErr(e instanceof MediaError ? e.message : "We couldn't read this file. Try a different photo or clip.");
      setStage("error");
    }
  };

  const submit = async () => {
    const profile = players.find(p => p.id === playerId);
    if (!file || !frames.length || !consent || !player || !profile || busy) return;
    const mediaType = kindOf(file);
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true); setReviewError("");
    try {
      if (mediaType === "video" && !videoRef.current) throw new MediaError("Wait for the video preview to load, then retry.");
      const videoEvidence = mediaType === "video"
        ? await reviewVideo(videoRef.current!, frames[player.frameIndex], player, skill, abort.signal, setStatus)
        : undefined;
      setStatus("Writing coaching notes");
      const r = await analyzeFootage({ frames, skill, mediaType, player, notes: notes.trim() || undefined, consent: true, videoEvidence }, { signal: abort.signal });
      if (abort.signal.aborted) return;
      const saved: SavedReport = { ...r, skillFocus: skill, mediaType, frameCount: frames.length, playerId: profile.id, playerName: profile.name, analysisMode: mediaType };
      // Show the result even if storage is full; never lose a completed AI report.
      setReport(saved);
      try { saveReport(saved); }
      catch { setReviewError("This report could not be saved in your browser. Keep this page open and copy the tips before leaving. Recurring counts won't include it until saved."); }
      setFrames([]);
      if (url) URL.revokeObjectURL(url);
      setUrl(null); setFile(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (!abort.signal.aborted) setReviewError(e instanceof MediaError ? e.message : friendlyError(e));
    } finally { if (controller.current === abort) setBusy(false); }
  };

  if (report) {
    return (
      <div>
        <PageTitle eyebrow={reviewError ? "Review complete · not saved" : "Review complete · saved on this device"} title="Coach's notes" />
        <ReportView report={report} />
        {reviewError && <div role="alert" className="mt-4 rounded-xl border border-destructive p-4 text-sm text-destructive">
          <p>{reviewError}</p>
          <button className="mt-3 font-bold underline" onClick={() => {
            try { saveReport(report); setReviewError(""); } catch { /* keep the visible storage warning */ }
          }}>Retry saving this report</button>
        </div>}
        <div className="mt-8 flex flex-wrap gap-3">
          <button onClick={() => { setReport(null); reset(); setConsent(false); setNotes(""); }} data-testid="button-new-review" className="rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground active:scale-95 transition-transform">Review another</button>
          <Link href="/progress" className="rounded-full border-2 border-foreground px-6 py-3 font-bold" data-testid="link-progress">View progress</Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">The media preview is closed. Only your coaching report is saved in this browser.</p>
      </div>
    );
  }

  const isVideo = file ? kindOf(file) === "video" : false;

  return (
    <div>
      <PageTitle eyebrow="New review" title="Show the coach" sub="Photo posture tips or actual video movement review. Upload up to 1 GB and 5 minutes. Mark your child, then choose their profile to remember recurring feedback." />

      <input ref={camRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-camera" />
      <input ref={upRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-upload" />

      {!file && stage !== "error" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={() => camRef.current?.click()} data-testid="button-record" className="group flex flex-col items-start gap-6 rounded-3xl bg-primary p-6 text-left text-primary-foreground transition-transform active:scale-[.98]">
            <Camera className="h-8 w-8" />
            <span><span className="font-display block text-2xl font-extrabold">Record a clip</span><span className="text-sm opacity-85">Opens the camera. Record up to 5 minutes.</span></span>
          </button>
          <button onClick={() => upRef.current?.click()} data-testid="button-upload" className="flex flex-col items-start gap-6 rounded-3xl border-2 border-foreground bg-card p-6 text-left transition-transform active:scale-[.98]">
            <Upload className="h-8 w-8" />
            <span><span className="font-display block text-2xl font-extrabold">Upload</span><span className="text-sm text-muted-foreground">Photo or video from your library, up to 1 GB.</span></span>
          </button>
        </div>
      )}

      {stage === "error" && (
        <div className="rounded-2xl border-2 border-destructive/40 bg-card p-5" data-testid="error-media">
          <p className="flex items-center gap-2 font-bold text-destructive"><AlertTriangle className="h-5 w-5" /> That file didn't work</p>
          <p className="mt-2">{mediaErr}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => upRef.current?.click()} className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground" data-testid="button-pick-again">Choose another file</button>
            <button onClick={reset} className="rounded-full border border-border px-5 py-2.5 font-semibold" data-testid="button-reset">Start over</button>
          </div>
        </div>
      )}

      {file && url && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-3xl bg-foreground">
            {isVideo ? <video ref={videoRef} src={url} controls={!busy} playsInline muted className="max-h-[60vh] w-full object-contain" data-testid="preview-video" />
              : <img src={url} alt="Selected" className="max-h-[60vh] w-full object-contain" data-testid="preview-photo" />}
            {!busy && <button onClick={reset} aria-label="Remove" data-testid="button-remove-media" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-background/90"><X className="h-4 w-4" /></button>}
          </div>

          {stage === "extracting" && (
            <div className="rounded-2xl bg-card border border-card-border p-5" data-testid="status-extracting">
              <p className="font-semibold">Preparing player-selection pictures{isVideo ? ` · ${prog}%` : ""}</p>
              <Progress value={isVideo ? prog : 60} className="mt-3" />
              <p className="mt-2 text-sm text-muted-foreground">This happens on your phone. Nothing has been sent.</p>
            </div>
          )}

          {stage === "ready" && (
            <>
              <PlayerPicker frames={frames} value={player} onChange={setPlayer} disabled={busy} />
              {player && <>
              <PlayerProfilePicker value={playerId} onChange={id => { setPlayerId(id); setConsent(false); }} disabled={busy} />
              <div>
                <p className="mb-2 text-sm font-semibold">{isVideo ? "Reference pictures · motion will be analyzed from video clips" : "Photo ready for review"}</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {frames.map((f, i) => (
                    <div key={i} className="relative shrink-0">
                      <img src={f.image} alt={`Frame ${i + 1}`} className="h-20 w-auto rounded-lg" />
                      <span className="font-mono-x absolute bottom-1 left-1 rounded bg-background/85 px-1 text-[10px]">{f.time.toFixed(1)}s</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 font-display text-lg font-bold">What should the coach focus on?</p>
                <div className="flex flex-wrap gap-2">
                  {SKILLS.map((s) => (
                    <button key={s} onClick={() => setSkill(s)} disabled={busy} data-testid={`chip-skill-${s}`}
                      className={cn("rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors", skill === s ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>{s}</button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="notes" className="mb-2 block font-display text-lg font-bold">Notes <span className="text-sm font-normal text-muted-foreground">(optional)</span></label>
                <Textarea id="notes" value={notes} maxLength={1000} disabled={busy} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Working on left-hand layups. Shot from the driveway." className="bg-card" data-testid="input-notes" />
              </div>

              <label className="flex gap-3 rounded-2xl border-2 border-primary/30 bg-card p-4 cursor-pointer" data-testid="consent-box">
                <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} disabled={busy} className="mt-1" data-testid="checkbox-consent" />
                <span className="text-sm">
                  <span className="flex items-center gap-1.5 font-bold"><ShieldCheck className="h-4 w-4 text-primary" /> I'm the parent or guardian and I agree</span>
                  <span className="mt-1 block text-muted-foreground">{isVideo ? "Compressed, silent video clips and the marked reference picture will be sent through our server to Google Gemini for motion analysis. Observations, reference pictures and notes go to OpenAI for the final report." : "This photo and your notes will be sent through our server to OpenAI for posture-based coaching."} Our server does not save footage. Provider data-handling policies apply. Avoid including other children. No audio is sent. AI may miss actions or be mistaken; this is not medical advice. Profiles and feedback counts stay in this browser; nicknames are not sent to the AI.</span>
                </span>
              </label>

              {reviewError && (
                <div className="flex gap-3 rounded-2xl border-2 border-destructive/40 bg-card p-4" data-testid="error-analyze">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                  <div><p className="font-semibold">{reviewError}</p>
                    <button onClick={submit} className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-primary" data-testid="button-retry"><RotateCcw className="h-4 w-4" /> Try again</button></div>
                </div>
              )}

              <button onClick={submit} disabled={!consent || !player || !playerId || busy} data-testid="button-analyze"
                className="flex w-full items-center justify-center gap-3 rounded-full bg-primary py-4 text-lg font-bold text-primary-foreground transition-all disabled:opacity-40 active:scale-[.98]">
                {busy ? <><span className="bounce-ball h-5 w-5 rounded-full bg-accent" /> {status}</> : isVideo ? "Analyze video movement" : "Get photo coaching tips"}
              </button>
              {busy && <div className="space-y-3 text-center">
                <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 shrink-0 animate-spin" /> {isVideo ? "Keep this page open and the screen unlocked. Preparing video takes its playback time, plus AI review time." : "Writing your coaching tips…"}</p>
                <button onClick={() => controller.current?.abort()} className="text-sm font-bold text-primary" data-testid="button-cancel-review">Cancel review</button>
              </div>}
              </>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
