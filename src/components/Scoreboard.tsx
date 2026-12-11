import { DIFFICULTY_META, type Difficulty } from "../game/engine";
import type { ScoreEntry } from "../game/scores";
import { cn } from "../utils/cn";
import { TrophyIcon } from "./Icons";

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  rookie: "bg-sage/15 text-sage border-sage/20",
  club: "bg-acid/15 text-acid border-acid/20",
  master: "bg-clay/15 text-clay border-clay/25",
};

export function DifficultyChip({
  difficulty,
  className,
}: {
  difficulty: Difficulty;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "label inline-flex items-center rounded border px-1.5 py-0.5 text-[8px] tracking-[0.14em]",
        DIFFICULTY_COLOR[difficulty],
        className
      )}
    >
      {DIFFICULTY_META[difficulty].label}
    </span>
  );
}

export function ScoreTable({
  scores,
  highlightId,
  limit = 5,
  compact = false,
  className,
}: {
  scores: ScoreEntry[];
  highlightId?: string | null;
  limit?: number;
  compact?: boolean;
  className?: string;
}) {
  const visible = scores.slice(0, limit);

  if (visible.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 py-4 text-center",
          className
        )}
      >
        <TrophyIcon className="mb-2 h-5 w-5 text-sage/50" />
        <p className="text-sm text-bone/60">Ainda não há pontuações.</p>
        <p className="mt-0.5 text-xs text-sage/60">Seu nome aparecerá aqui primeiro.</p>
      </div>
    );
  }

  return (
    <ol className={cn("divide-y divide-white/6", className)}>
      {visible.map((entry, index) => {
        const highlighted = entry.id === highlightId;
        return (
          <li
            key={entry.id}
            className={cn(
              "grid grid-cols-[22px_1fr_auto] items-center gap-2.5 py-2",
              compact ? "text-xs" : "text-sm",
              highlighted && "-mx-2 rounded-lg bg-acid/10 px-2"
            )}
          >
            <span
              className={cn(
                "mono text-[10px]",
                index === 0 ? "text-acid" : "text-sage/50"
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium uppercase tracking-wide text-bone/90">
                {entry.name || "YOU"}
              </span>
              <DifficultyChip difficulty={entry.difficulty} />
              {highlighted && (
                <span className="label shrink-0 text-[7px] text-acid">novo</span>
              )}
            </span>
            <span className="mono font-semibold tabular-nums text-bone">
              {entry.score.toLocaleString("en-US")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
