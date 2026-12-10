import type { Difficulty } from "./engine";

export interface ScoreEntry {
  id: string;
  name: string;
  score: number;
  difficulty: Difficulty;
  result: "mate" | "time" | "resign" | "loss" | "draw";
  captures: number;
  checks: number;
  bestStreak: number;
  date: number;
}

const SCORE_KEY = "xadrez.scores.v1";
const NAME_KEY = "xadrez.name.v1";
const FAV_KEY = "xadrez.difficulty.v1";

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScoreEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.score === "number")
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function persistScore(entry: ScoreEntry): ScoreEntry[] {
  const next = [...loadScores(), entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(next));
  } catch {
    /* Storage can be unavailable in private mode. */
  }
  return next;
}

export function clearScores(): void {
  try {
    localStorage.removeItem(SCORE_KEY);
  } catch {
    /* noop */
  }
}

export function loadName(): string {
  try {
    return (localStorage.getItem(NAME_KEY) || "ACE").slice(0, 10);
  } catch {
    return "ACE";
  }
}

export function persistName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name.slice(0, 10));
  } catch {
    /* noop */
  }
}

export function loadDifficulty(): Difficulty {
  try {
    const value = localStorage.getItem(FAV_KEY);
    if (value === "rookie" || value === "club" || value === "master") return value;
  } catch {
    /* noop */
  }
  return "club";
}

export function persistDifficulty(difficulty: Difficulty): void {
  try {
    localStorage.setItem(FAV_KEY, difficulty);
  } catch {
    /* noop */
  }
}
