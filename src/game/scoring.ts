import { CAPTURE_SCORE, DIFFICULTY_META, type Difficulty, type PieceType } from "./engine";

export const RUN_SECONDS = 180;
export const STREAK_WINDOW = 7;
export const MAX_HINTS = 3;

export function streakMultiplier(streak: number): number {
  return 1 + Math.min(4, Math.floor(streak / 2)) * 0.5;
}

export function streakLabel(streak: number): string {
  if (streak >= 10) return "Unstoppable";
  if (streak >= 8) return "On fire";
  if (streak >= 6) return "Rolling";
  if (streak >= 4) return "Heating up";
  if (streak >= 2) return "Warming up";
  return "Quiet";
}

export function scoreForMove(
  captured: PieceType | undefined,
  isCheck: boolean,
  streak: number,
  difficulty: Difficulty
): { points: number; base: number; multiplier: number; streakGain: number } {
  const base = (captured ? CAPTURE_SCORE[captured] : 0) + (isCheck ? 60 : 0);
  const multiplier = streakMultiplier(streak) * DIFFICULTY_META[difficulty].multiplier;
  const streakGain = (captured ? 1 : 0) + (isCheck ? 1 : 0);
  return {
    points: Math.round(base * multiplier),
    base,
    multiplier,
    streakGain,
  };
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

export function resultHeadline(
  result: "mate" | "time" | "resign" | "loss" | "draw"
): { kicker: string; title: string; sub: string; tone: "win" | "loss" | "neutral" } {
  switch (result) {
    case "mate":
      return {
        kicker: "Run complete",
        title: "You mated the machine.",
        sub: "A clean finish. That time bonus belongs to you.",
        tone: "win",
      };
    case "loss":
      return {
        kicker: "Checkmate",
        title: "The machine got you.",
        sub: "It happens to the best. The board resets in one tap.",
        tone: "loss",
      };
    case "time":
      return {
        kicker: "Time's up",
        title: "The clock called it.",
        sub: "Every second counts. Bank those captures sooner.",
        tone: "neutral",
      };
    case "resign":
      return {
        kicker: "Run ended",
        title: "You called it early.",
        sub: "The score is banked. The board will be waiting.",
        tone: "neutral",
      };
    default:
      return {
        kicker: "Stalemate",
        title: "Nobody could move.",
        sub: "A quiet ending to a loud run.",
        tone: "neutral",
      };
  }
}
