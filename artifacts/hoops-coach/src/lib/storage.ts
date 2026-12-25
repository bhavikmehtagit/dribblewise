import { useCallback, useEffect, useState } from "react";
import type { CoachingReport } from "@workspace/api-client-react";

export type SavedReport = CoachingReport & { skillFocus: string; mediaType: "photo" | "video"; frameCount: number; playerId?: string; playerName?: string; analysisMode?: "video" | "photo" };
export type PlayerProfile = { id: string; name: string };
export type Completion = { id: string; drillId: string; title: string; skill: string; minutes: number; at: string };

const RK = "hoops.reports.v1";
const CK = "hoops.completions.v1";
const PK = "hoops.players.v1";
const EVT = "hoops-storage";

function read<T>(k: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write<T>(k: string, v: T[]) {
  localStorage.setItem(k, JSON.stringify(v));
  window.dispatchEvent(new Event(EVT));
}

export function saveReport(r: SavedReport) {
  write(RK, [r, ...read<SavedReport>(RK).filter((x) => x.id !== r.id)]);
}
export function addPlayer(name: string) {
  const clean = name.trim().slice(0, 40);
  if (!clean) throw new Error("Enter a nickname for this player.");
  const profiles = read<PlayerProfile>(PK);
  const existing = profiles.find(p => p.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
  if (existing) return existing;
  const player = { id: crypto.randomUUID(), name: clean };
  write(PK, [...profiles, player]);
  return player;
}

// Count distinct saved reviews, never mentions within a clip. Legacy unassigned
// reports are deliberately excluded: we cannot know which child they describe.
export function feedbackCounts(reports: SavedReport[], playerId?: string) {
  const counts: Record<string, number> = {};
  if (!playerId) return counts;
  for (const r of reports.filter(r => r.playerId === playerId)) {
    const keys = new Set(r.improvements.map(t => t.feedbackKey).filter(k => k && k !== "other"));
    for (const key of keys) if (key) counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}
export function deleteReport(id: string) {
  write(RK, read<SavedReport>(RK).filter((x) => x.id !== id));
}
export function addCompletion(c: Omit<Completion, "id" | "at">) {
  const item: Completion = { ...c, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() };
  write(CK, [item, ...read<Completion>(CK)].slice(0, 500));
}
export function removeCompletion(id: string) {
  write(CK, read<Completion>(CK).filter((x) => x.id !== id));
}
export function clearAll() {
  localStorage.removeItem(RK);
  localStorage.removeItem(CK);
  localStorage.removeItem(PK);
  window.dispatchEvent(new Event(EVT));
}

export function useLocalHistory() {
  const [reports, setReports] = useState<SavedReport[]>(() => read(RK));
  const [completions, setCompletions] = useState<Completion[]>(() => read(CK));
  const [players, setPlayers] = useState<PlayerProfile[]>(() => read(PK));
  const sync = useCallback(() => {
    setReports(read(RK));
    setCompletions(read(CK));
    setPlayers(read(PK));
  }, []);
  useEffect(() => {
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);
  return { reports, completions, players };
}

export function dayStreak(c: Completion[]) {
  const days = new Set(c.map((x) => new Date(x.at).toDateString()));
  let n = 0;
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
