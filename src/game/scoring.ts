import { CAPTURE_SCORE, DIFFICULTY_META, type Difficulty, type PieceType } from "./engine";

export const RUN_SECONDS = 180;
export const STREAK_WINDOW = 7;
export const MAX_HINTS = 3;

export function streakMultiplier(streak: number): number {
  return 1 + Math.min(4, Math.floor(streak / 2)) * 0.5;
}

export function streakLabel(streak: number): string {
  if (streak >= 10) return "Imparável";
  if (streak >= 8) return "Pegando fogo";
  if (streak >= 6) return "A todo vapor";
  if (streak >= 4) return "Esquentando";
  if (streak >= 2) return "Aquecendo";
  return "Tranquilo";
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
        kicker: "Partida concluída",
        title: "Você deu xeque-mate na máquina.",
        sub: "Uma vitória limpa. O bônus de tempo é seu.",
        tone: "win",
      };
    case "loss":
      return {
        kicker: "Xeque-mate",
        title: "A máquina venceu desta vez.",
        sub: "Acontece até com os melhores. Recomece com um toque.",
        tone: "loss",
      };
    case "time":
      return {
        kicker: "Tempo esgotado",
        title: "O relógio encerrou a partida.",
        sub: "Cada segundo conta. Garanta suas capturas mais cedo.",
        tone: "neutral",
      };
    case "resign":
      return {
        kicker: "Partida encerrada",
        title: "Você decidiu parar por aqui.",
        sub: "A pontuação foi salva. O tabuleiro estará à sua espera.",
        tone: "neutral",
      };
    default:
      return {
        kicker: "Empate",
        title: "Não havia jogadas possíveis.",
        sub: "Um fim tranquilo para uma partida intensa.",
        tone: "neutral",
      };
  }
}
