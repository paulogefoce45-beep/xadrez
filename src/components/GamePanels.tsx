import {
  DIFFICULTY_META,
  PIECE_VALUE,
  type Difficulty,
  type PieceType,
} from "../game/engine";
import { formatClock, streakLabel, streakMultiplier } from "../game/scoring";
import type { ScoreEntry } from "../game/scores";
import { cn } from "../utils/cn";
import { PieceMark } from "./Board";
import {
  ChevronRightIcon,
  ClockIcon,
  FlameIcon,
  HintIcon,
  PauseIcon,
  TrophyIcon,
} from "./Icons";
import { DifficultyChip, ScoreTable } from "./Scoreboard";

export interface MoveLogEntry {
  number: number;
  white: string;
  black: string;
}

export function ScoreStrip({
  timeLeft,
  score,
  streak,
  streakLeft,
  lastGain,
  difficulty,
  runId,
}: {
  timeLeft: number;
  score: number;
  streak: number;
  streakLeft: number;
  lastGain: number | null;
  difficulty: Difficulty;
  runId: string;
}) {
  const multiplier = streakMultiplier(streak);
  const low = timeLeft <= 20;
  const timeRatio = Math.max(0, Math.min(1, timeLeft / 180));

  return (
    <div className="grid grid-cols-[1fr_1.2fr_1fr] gap-2 sm:gap-3">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border bg-coal/85 p-3 sm:p-4",
          low ? "border-clay/40" : "border-white/8"
        )}
      >
        <div className="flex items-center justify-between">
          <span className="label text-[8px] text-sage/60">Relógio</span>
          <ClockIcon className={cn("h-3.5 w-3.5", low ? "text-clay" : "text-sage/40")} />
        </div>
        <div
          className={cn(
            "mono mt-1 text-[clamp(1.1rem,4.6vw,2rem)] font-bold leading-none tracking-[-0.06em]",
            low ? "panic" : "text-bone"
          )}
        >
          {formatClock(timeLeft)}
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/8">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-200 ease-linear",
              low ? "bg-clay" : "bg-sage/70"
            )}
            style={{ width: `${timeRatio * 100}%` }}
          />
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-acid/20 bg-[#171f12] p-3 sm:p-4">
        <div className="absolute -right-8 -top-10 h-24 w-24 rounded-full bg-acid/10 blur-2xl" />
        <div className="flex items-center justify-between">
          <span className="label text-[8px] text-acid/70">Pontos</span>
          {lastGain ? (
            <span
              key={lastGain}
              className="mono score-pop rounded bg-acid/15 px-1.5 py-0.5 text-[9px] font-bold text-acid"
            >
              +{lastGain.toLocaleString("en-US")}
            </span>
          ) : (
            <span className="label text-[7px] text-sage/35">Partida {runId}</span>
          )}
        </div>
        <div
          key={score}
          className="mono score-pop mt-1 text-[clamp(1.15rem,5.4vw,2.35rem)] font-bold leading-none tracking-[-0.07em] text-acid"
        >
          {score.toLocaleString("en-US")}
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <DifficultyChip difficulty={difficulty} />
          <span className="label text-[7px] text-sage/40">
            ×{DIFFICULTY_META[difficulty].multiplier} base
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/8 bg-coal/85 p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <span className="label text-[8px] text-sage/60">Sequência</span>
          <FlameIcon
            className={cn(
              "h-3.5 w-3.5 transition",
              streak > 0 ? "text-clay" : "text-sage/30"
            )}
          />
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <span
            className={cn(
              "mono text-[clamp(1.1rem,4.6vw,2rem)] font-bold leading-none tracking-[-0.06em]",
              streak > 0 ? "text-bone" : "text-sage/40"
            )}
          >
            ×{multiplier.toFixed(1)}
          </span>
          {streak >= 2 && (
            <span className="mono text-[9px] font-semibold text-clay">{streak}</span>
          )}
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-clay transition-[width] duration-100 linear"
            style={{ width: `${Math.max(0, Math.min(1, streakLeft / 7)) * 100}%` }}
          />
        </div>
        <div className="label mt-1.5 text-[7px] text-sage/40">
          {streak > 0 ? streakLabel(streak) : "Capture ou dê xeque"}
        </div>
      </div>
    </div>
  );
}

function CapturedTray({ pieces, color }: { pieces: PieceType[]; color: "w" | "b" }) {
  const sorted = [...pieces].sort((a, b) => PIECE_VALUE[b] - PIECE_VALUE[a]);
  if (sorted.length === 0)
    return <span className="label text-[7px] text-sage/25">Nenhuma captura</span>;
  return (
    <div className="flex items-center gap-0.5">
      {sorted.slice(0, 9).map((piece, index) => (
        <span
          key={`${piece}-${index}`}
          className="flex h-4 w-3.5 items-center justify-center text-[13px] sm:h-5 sm:w-4 sm:text-[15px]"
        >
          <PieceMark
            type={piece}
            color={color}
            className={cn("-ml-0.5 opacity-75", color === "b" && "text-sage/55")}
          />
        </span>
      ))}
    </div>
  );
}

export function Seat({
  side,
  name,
  captured,
  thinking = false,
  advantage,
  difficulty,
}: {
  side: "opponent" | "you";
  name: string;
  captured: PieceType[];
  thinking?: boolean;
  advantage: number;
  difficulty: Difficulty;
}) {
  const isOpponent = side === "opponent";
  return (
    <div className="flex items-center justify-between gap-3 px-1 py-1.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className={cn(
            "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-lg",
            isOpponent
              ? "border-white/12 bg-[#161b13] text-bone"
              : "border-acid/30 bg-acid/10 text-acid"
          )}
        >
          <PieceMark
            type={isOpponent ? "k" : "q"}
            color={isOpponent ? "b" : "w"}
            className={isOpponent ? "text-bone/85 opacity-90" : "text-acid"}
          />
          {thinking && (
            <span className="absolute -right-1 -top-1 h-2 w-2 animate-pulse rounded-full border border-coal bg-clay" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-semibold tracking-tight text-bone/90">
              {name}
            </span>
            {isOpponent ? (
              <DifficultyChip difficulty={difficulty} />
            ) : (
              <span className="label text-[7px] text-acid/70">brancas</span>
            )}
          </div>
          <div className="mt-0.5 flex h-3 items-center gap-1.5">
            <CapturedTray pieces={captured} color={isOpponent ? "w" : "b"} />
            {advantage > 0 && (
              <span className="mono text-[9px] font-semibold text-acid">+{advantage}</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {thinking ? (
          <span className="label flex items-center gap-1 text-[7px] text-clay">
            pensando
            <span className="flex gap-0.5">
              <span className="pulse-dot h-1 w-1 rounded-full bg-clay" />
              <span
                className="pulse-dot h-1 w-1 rounded-full bg-clay"
                style={{ animationDelay: "120ms" }}
              />
              <span
                className="pulse-dot h-1 w-1 rounded-full bg-clay"
                style={{ animationDelay: "240ms" }}
              />
            </span>
          </span>
        ) : (
          <span className="label text-[7px] text-sage/35">
            {isOpponent ? "pretas" : "você"}
          </span>
        )}
      </div>
    </div>
  );
}

export function RunPanel({
  skirmishName,
  seed,
  capturesAvailable,
  hintsLeft,
  onHint,
  onPause,
  canMove,
}: {
  skirmishName: string;
  seed: string;
  capturesAvailable: number;
  hintsLeft: number;
  onHint: () => void;
  onPause: () => void;
  canMove: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-coal/80 p-4">
      <div className="flex items-center justify-between">
        <span className="label text-sage/50">Posição</span>
        <span className="mono text-[9px] text-sage/35">#{seed}</span>
      </div>
      <h3 className="mt-1 text-base font-semibold tracking-tight text-bone">
        {skirmishName}
      </h3>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "label rounded border px-2 py-1 text-[8px]",
            capturesAvailable > 0
              ? "border-clay/25 bg-clay/10 text-clay"
              : "border-white/10 text-sage/45"
          )}
        >
          {capturesAvailable > 0 ? `${capturesAvailable} captura${capturesAvailable === 1 ? " disponível" : "s disponíveis"}` : "Sem capturas livres"}
        </span>
        <span className="label rounded border border-white/10 px-2 py-1 text-[8px] text-sage/45">
          Mate = +2.000
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          onClick={onHint}
          disabled={hintsLeft <= 0 || !canMove}
          className="group flex items-center justify-between rounded-lg border border-acid/25 bg-acid/[0.07] px-2.5 py-2 text-left transition hover:border-acid/50 hover:bg-acid/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="flex items-center gap-1.5">
            <HintIcon className="h-3.5 w-3.5 text-acid" />
            <span className="label text-[8px] text-acid">Dica</span>
          </span>
          <span className="mono text-[9px] text-acid/60">{hintsLeft}</span>
        </button>
        <button
          onClick={onPause}
          className="flex items-center justify-between rounded-lg border border-white/10 px-2.5 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.04]"
        >
          <span className="flex items-center gap-1.5">
            <PauseIcon className="h-3.5 w-3.5 text-sage/70" />
            <span className="label text-[8px] text-sage/70">Pausar</span>
          </span>
          <span className="mono text-[8px] text-sage/35">esc</span>
        </button>
      </div>
    </div>
  );
}

export function MoveLogCard({ entries }: { entries: MoveLogEntry[] }) {
  const visible = entries.slice(-8);
  return (
    <div className="flex min-h-0 flex-col rounded-2xl border border-white/8 bg-coal/80 p-4">
      <div className="flex items-center justify-between">
        <span className="label text-sage/50">Histórico de jogadas</span>
        <span className="label text-[7px] text-sage/30">{entries.length} jogadas</span>
      </div>
      {visible.length === 0 ? (
        <p className="mt-3 text-[11px] leading-relaxed text-sage/45">
          Suas jogadas aparecem aqui. Capturas rápidas mantêm sua sequência.
        </p>
      ) : (
        <div className="thin-scroll mt-2 max-h-[154px] overflow-y-auto pr-1">
          <table className="w-full border-collapse text-left">
            <tbody>
              {visible.map((entry) => (
                <tr key={entry.number} className="border-b border-white/5 last:border-0">
                  <td className="mono w-7 py-1 text-[9px] text-sage/30">
                    {entry.number}.
                  </td>
                  <td className="mono py-1 text-[10px] text-bone/85">{entry.white}</td>
                  <td className="mono py-1 text-[10px] text-sage/55">{entry.black}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function LegendsCard({
  scores,
  highlightId,
}: {
  scores: ScoreEntry[];
  highlightId?: string | null;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-coal/80 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <TrophyIcon className="h-3.5 w-3.5 text-acid" />
          <span className="label text-sage/50">Melhores pontuações</span>
        </div>
        <ChevronRightIcon className="h-3 w-3 text-sage/25" />
      </div>
      <ScoreTable
        scores={scores}
        limit={4}
        compact
        highlightId={highlightId}
        className="mt-1.5"
      />
    </div>
  );
}
