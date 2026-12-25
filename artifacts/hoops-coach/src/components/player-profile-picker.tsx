import { useState } from "react";
import { addPlayer, useLocalHistory } from "@/lib/storage";

export function PlayerProfilePicker({ value, onChange, disabled }: { value: string; onChange: (id: string) => void; disabled: boolean }) {
  const { players } = useLocalHistory();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  return (
    <section className="space-y-3 rounded-2xl border border-card-border bg-card p-5">
      <label htmlFor="player-profile" className="font-display block text-lg font-bold">Save this review for which player?</label>
      <p className="text-sm text-muted-foreground">Choose the child you just marked. A nickname is enough. This remembers coaching history, not faces, and stays in this browser.</p>
      <select id="player-profile" data-testid="select-player-profile" value={value} disabled={disabled}
        onChange={e => onChange(e.target.value)} className="w-full rounded-xl border border-border bg-background p-3">
        <option value="">Choose a player</option>
        {players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <div className="flex gap-2">
        <input aria-label="New player nickname" data-testid="input-player-name" value={name} maxLength={40} disabled={disabled}
          onChange={e => setName(e.target.value)} placeholder="New player nickname" className="min-w-0 flex-1 rounded-xl border border-border bg-background p-3" />
        <button disabled={disabled || !name.trim()} data-testid="button-add-player" className="rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-40"
          onClick={() => { try { const p = addPlayer(name); onChange(p.id); setName(""); setError(""); } catch { setError("Couldn't save a player. Check that browser storage is available."); } }}>Add</button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
