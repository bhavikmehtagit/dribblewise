import { useState } from "react";
import type { PlayerSelection } from "@workspace/api-client-react";
import type { Frame } from "@/lib/media";

type Props = {
  frames: Frame[];
  value: PlayerSelection | null;
  onChange: (player: PlayerSelection | null) => void;
  disabled: boolean;
};

export function PlayerPicker({ frames, value, onChange, disabled }: Props) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [description, setDescription] = useState("");
  const frame = frames[frameIndex];
  if (!frame) return null;
  const updatePoint = (p: { x: number; y: number }) => {
    setPoint(p);
    onChange(null);
  };

  return (
    <section className="space-y-4 rounded-3xl border-2 border-primary bg-card p-5" aria-labelledby="player-heading">
      <div>
        <h2 id="player-heading" className="font-display text-2xl font-extrabold">Which kid should I coach?</h2>
        <p className="mt-1 text-sm text-muted-foreground">Choose a frame where your child is clear, tap his torso, then confirm. No name needed. This selects a player for this review, not automatic tracking.</p>
      </div>
      {frames.length > 1 && (
        <div>
          <label htmlFor="player-frame" className="mb-1 block text-sm font-bold">Find a clear view</label>
          <select id="player-frame" value={frameIndex} disabled={disabled}
            className="w-full rounded-xl border border-border bg-background p-3"
            onChange={e => { setFrameIndex(Number(e.target.value)); setPoint(null); onChange(null); }}>
            {frames.map((f, i) => <option key={i} value={i}>Frame {i + 1} · {f.time.toFixed(1)} seconds</option>)}
          </select>
        </div>
      )}
      <button type="button" disabled={disabled} aria-label="Mark your child in this frame. Tap his torso, or press Enter to place a marker and use arrow keys to adjust."
        data-testid="player-frame"
        className="relative block w-full overflow-hidden rounded-xl border-2 border-border focus-visible:outline-2 focus-visible:outline-primary"
        onClick={e => {
          if (e.detail === 0) { updatePoint(point ?? { x: 0.5, y: 0.5 }); return; }
          const rect = e.currentTarget.getBoundingClientRect();
          updatePoint({ x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) });
        }}
        onKeyDown={e => {
          const delta = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
          if (!delta) return;
          e.preventDefault();
          const p = point ?? { x: 0.5, y: 0.5 };
          updatePoint({ x: Math.max(0, Math.min(1, p.x + delta[0]!)), y: Math.max(0, Math.min(1, p.y + delta[1]!)) });
        }}>
        <img src={frame.image} alt={`Choose your child in frame ${frameIndex + 1}`} className="block h-auto w-full" draggable={false} />
        {point && <span data-testid="player-marker" style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
          className="pointer-events-none absolute grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-primary/60 text-lg font-bold text-white shadow-lg">+</span>}
      </button>
      <div>
        <label htmlFor="player-description" className="mb-1 block text-sm font-bold">Jersey color, number, or clothing (optional)</label>
        <input id="player-description" value={description} maxLength={300} disabled={disabled}
          placeholder="e.g. Blue jersey #12, white shoes"
          className="w-full rounded-xl border border-border bg-background p-3"
          onChange={e => { setDescription(e.target.value); onChange(null); }} />
      </div>
      <button type="button" disabled={disabled || !point} data-testid="confirm-player"
        className="rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-40"
        onClick={() => { if (point) onChange({ frameIndex, ...point, description: description.trim() || undefined }); }}>
        {value ? "Player confirmed" : "Coach this kid"}
      </button>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {value ? "Selected. The coach will focus only on this player when clearly recognizable." : "Select and confirm a player to continue. If he isn't visible, choose a different frame or clip."}
      </p>
    </section>
  );
}
