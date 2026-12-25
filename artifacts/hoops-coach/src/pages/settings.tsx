import { ShieldCheck, Trash2, Camera, Database, Bot } from "lucide-react";
import { PageTitle } from "@/components/shell";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { clearAll, useLocalHistory } from "@/lib/storage";

const POINTS = [
  { icon: Camera, t: "Video, not just still frames", d: "With your consent, video is compressed on your device into consecutive silent clips and sent through our server to Google Gemini for movement analysis. Reference pictures help select the child. Preparing clips takes playback time; keep the page open and screen unlocked. We do not save footage on our server." },
  { icon: Bot, t: "AI review with consent", d: "Gemini's video observations, reference pictures and notes go to OpenAI for the final report. Photo reviews use OpenAI only. Google and OpenAI data-handling policies apply to sent content. Nicknames stay on this device. No audio is sent. Avoid including other children. AI advice can be mistaken and is not medical advice." },
  { icon: Database, t: "Player memory on this device", d: "Named player profiles, reports, feedback counts and practices use this browser's local storage. Select and mark the child on every upload; no facial recognition is used. Counts group similar tips once per review, not individual mistakes. No accounts or cross-device sync. Clearing browser data or using the button below erases them." },
  { icon: ShieldCheck, t: "Honest coaching", d: "Video AI can inspect action sequences, but compression and the model's temporal sampling can miss fast actions. Photos support posture-only advice. The coach explains uncertainty and never gives grades, medical assessments or claims of perfect tracking." },
];

export default function SettingsPage() {
  const { reports, completions, players } = useLocalHistory();
  const { toast } = useToast();
  const empty = reports.length + completions.length + players.length === 0;
  return (
    <div>
      <PageTitle eyebrow="Settings" title="Privacy" sub="How Hoops Coach handles your family's footage." />
      <div className="space-y-3">
        {POINTS.map((p) => (
          <div key={p.t} className="flex gap-4 rounded-2xl border border-card-border bg-card p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent"><p.icon className="h-5 w-5" /></span>
            <div><p className="font-display text-lg font-bold">{p.t}</p><p className="mt-1 text-sm text-muted-foreground">{p.d}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-2xl border-2 border-destructive/30 bg-card p-5">
        <p className="font-display text-lg font-bold">Clear local history</p>
        <p className="mt-1 text-sm text-muted-foreground" data-testid="text-history-count">{players.length} player profile{players.length === 1 ? "" : "s"}, {reports.length} review{reports.length === 1 ? "" : "s"} and {completions.length} practice{completions.length === 1 ? "" : "s"} saved on this device.</p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button disabled={empty} className="mt-4 inline-flex items-center gap-2 rounded-full bg-destructive px-5 py-2.5 font-semibold text-destructive-foreground disabled:opacity-40" data-testid="button-clear-history"><Trash2 className="h-4 w-4" /> Clear everything</button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-2xl">Erase all history?</AlertDialogTitle>
              <AlertDialogDescription>This permanently deletes every player profile, saved review, feedback count and practice log from this device. It can't be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full" data-testid="button-cancel-clear">Keep it</AlertDialogCancel>
              <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="button-confirm-clear"
                onClick={() => { clearAll(); toast({ title: "History cleared", description: "Nothing is saved on this device anymore." }); }}>Erase</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
