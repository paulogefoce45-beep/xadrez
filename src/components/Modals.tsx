import { useEffect, type CSSProperties, type ReactNode } from "react";
import { type Color, type Difficulty, type PieceType } from "../game/engine";
import { formatClock, resultHeadline, RUN_SECONDS } from "../game/scoring";
import type { ScoreEntry } from "../game/scores";
import { cn } from "../utils/cn";
import { GLYPHS } from "./Board";
import {
  ArrowRightIcon,
  CloseIcon,
  FlameIcon,
  HintIcon,
  KeyboardIcon,
  PauseIcon,
  PlayIcon,
  RestartIcon,
  SparkIcon,
  TrophyIcon,
} from "./Icons";
import { DifficultyChip, ScoreTable } from "./Scoreboard";

function ModalShell({
  children,
  onClose,
  wide = false,
  labelledBy,
  className,
}: {
  children: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  labelledBy: string;
  className?: string;
}) {
  useEffect(() => {
    if (!onClose) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/80 p-3 backdrop-blur-md sm:p-6">
      {onClose && (
        <button
          aria-label="Fechar janela"
          onClick={onClose}
          className="absolute inset-0 cursor-default"
          tabIndex={-1}
        />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          "modal-panel thin-scroll relative my-auto max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-white/12 bg-[#11150f] shadow-[0_60px_140px_-40px_rgba(0,0,0,0.95)]",
          wide ? "max-w-3xl" : "max-w-lg",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

const KEY =
  "mono inline-flex h-5 min-w-[20px] items-center justify-center rounded border border-white/15 bg-white/[0.06] px-1 text-[9px] text-bone/80";

export function PauseModal({
  score,
  timeLeft,
  onResume,
  onRestart,
  onQuit,
  onHowTo,
}: {
  score: number;
  timeLeft: number;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onHowTo: () => void;
}) {
  return (
    <ModalShell onClose={onResume} labelledBy="pause-title">
      <div className="p-5 sm:p-7">
        <div className="flex items-center justify-between">
          <span className="label flex items-center gap-2 text-sage/60">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-bone/70">
              <PauseIcon className="h-3 w-3" />
            </span>
            Relógio pausado
          </span>
          <span className="mono text-[10px] text-sage/40">
            {formatClock(timeLeft)} restantes
          </span>
        </div>

        <h2
          id="pause-title"
          className="mt-4 text-[clamp(2.2rem,7vw,3.2rem)] font-semibold leading-[0.92] tracking-[-0.05em] text-bone"
        >
          Respire um pouco.
          <span className="serif-accent block font-normal text-acid">A posição está guardada.</span>
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-acid/20 bg-acid/[0.06] p-3">
            <div className="label text-[8px] text-acid/60">Pontuação atual</div>
            <div className="mono mt-1 text-2xl font-bold tracking-tight text-acid">
              {score.toLocaleString("en-US")}
            </div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.025] p-3">
            <div className="label text-[8px] text-sage/50">Tempo da partida</div>
            <div className="mono mt-1 text-2xl font-bold tracking-tight text-bone/80">
              {formatClock(timeLeft)}
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[11px] text-sage/60">
          <div className="flex items-center justify-between">
            <span>Mover o cursor</span>
            <span className="flex gap-1">
              <span className={KEY}>↑</span>
              <span className={KEY}>↓</span>
              <span className={KEY}>←</span>
              <span className={KEY}>→</span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Selecionar / mover uma peça</span>
            <span className={KEY}>Enter</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Pausar / continuar</span>
            <span className={KEY}>Esc</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Pedir uma dica</span>
            <span className={KEY}>H</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            onClick={onResume}
            className="primary-button flex h-12 items-center justify-between rounded-xl bg-acid px-4 text-sm font-bold text-[#12180c]"
          >
            <span className="flex items-center gap-2">
              <PlayIcon className="h-4 w-4" /> Continuar partida
            </span>
            <span className="mono text-[10px] opacity-50">ESC</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onRestart}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 text-xs font-medium text-bone/80 transition hover:border-white/30 hover:bg-white/5"
            >
              <RestartIcon className="h-3.5 w-3.5" /> Nova partida
            </button>
            <button
              onClick={onQuit}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/8 text-xs font-medium text-sage/60 transition hover:border-clay/30 hover:text-clay"
            >
              Encerrar e salvar pontuação
            </button>
          </div>
          <button
            onClick={onHowTo}
            className="mt-0.5 text-center text-[10px] text-sage/40 underline-offset-4 transition hover:text-bone/70 hover:underline"
          >
            Ver as regras
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

const CONFETTI_COLORS = ["#d9fc6d", "#ef8150", "#f1eada", "#7f9368", "#eafeb4"];

export function GameOverModal({
  result,
  score,
  captures,
  checks,
  bestStreak,
  moves,
  timeLeft,
  difficulty,
  scores,
  highlightId,
  playerName,
  onRestart,
  onMenu,
}: {
  result: "mate" | "time" | "resign" | "loss" | "draw";
  score: number;
  captures: number;
  checks: number;
  bestStreak: number;
  moves: number;
  timeLeft: number;
  difficulty: Difficulty;
  scores: ScoreEntry[];
  highlightId: string | null;
  playerName: string;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const headline = resultHeadline(result);
  const rank = scores.findIndex((entry) => entry.id === highlightId);
  const won = headline.tone === "win";

  return (
    <ModalShell wide labelledBy="over-title">
      <div className="relative">
        {won && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 22 }).map((_, index) => (
              <span
                key={index}
                className="confetti-piece"
                style={
                  {
                    left: `${(index * 17 + 6) % 100}%`,
                    backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
                    "--duration": `${2.8 + (index % 5) * 0.55}s`,
                    "--delay": `${(index % 8) * 0.22}s`,
                    "--drift": `${((index % 7) - 3) * 26}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}
        <div
          className={cn(
            "h-1 w-full",
            won ? "bg-acid" : result === "loss" ? "bg-clay" : "bg-sage/50"
          )}
        />
        <div className="relative p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <span className="label flex items-center gap-2 text-sage/55">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  won ? "bg-acid" : result === "loss" ? "bg-clay" : "bg-sage"
                )}
              />
              {headline.kicker}
            </span>
            <DifficultyChip difficulty={difficulty} />
          </div>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-[330px]">
              <h2
                id="over-title"
                className="text-[clamp(2rem,6vw,3rem)] font-semibold leading-[0.94] tracking-[-0.05em] text-bone"
              >
                {headline.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-sage/55 sm:text-[13px]">
                {headline.sub}
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-acid/25 bg-acid/[0.07] px-4 py-3 sm:text-right">
              <div className="label text-[8px] text-acid/60">Pontuação final</div>
              <div className="mono text-[clamp(2rem,7vw,2.8rem)] font-bold leading-none tracking-[-0.07em] text-acid">
                {score.toLocaleString("en-US")}
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-1.5 sm:gap-2">
            {[
              { label: "Capturas", value: String(captures) },
              { label: "Xeques", value: String(checks) },
              { label: "Melhor sequência", value: `×${bestStreak}` },
              { label: "Tempo restante", value: formatClock(timeLeft) },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-white/8 bg-white/[0.025] p-2 sm:p-2.5"
              >
                <div className="label text-[6.5px] text-sage/40 sm:text-[7px]">
                  {stat.label}
                </div>
                <div className="mono mt-1 text-sm font-semibold text-bone/90 sm:text-base">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 px-3 py-2">
            <span className="flex items-center gap-2 text-[10px] text-sage/50">
              <TrophyIcon className="h-3.5 w-3.5 text-acid/70" />
              {highlightId ? (
                <>
                  Salvo como{" "}
                  <span className="mono font-semibold uppercase text-bone/85">
                    {playerName || "ACE"}
                  </span>
                  {rank >= 0 && (
                    <span className="text-acid/70">· #{rank + 1} neste aparelho</span>
                  )}
                </>
              ) : score > 0 ? (
                "Partida concluída. Sua próxima pontuação pode entrar no ranking."
              ) : (
                "Sem pontos nesta partida. Toda captura conta."
              )}
            </span>
            <span className="mono text-[9px] text-sage/30">{moves} lances · {RUN_SECONDS - Math.round(timeLeft)}s jogados</span>
          </div>

          <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
            <div className="flex items-center justify-between pb-1">
              <span className="label text-[7px] text-sage/45">Destaques locais</span>
              <span className="label text-[7px] text-sage/25">melhores partidas</span>
            </div>
            <ScoreTable scores={scores} highlightId={highlightId} limit={4} compact />
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              onClick={onRestart}
              className="primary-button group flex h-12 flex-1 items-center justify-between rounded-xl bg-acid px-4 text-sm font-bold text-[#12180c]"
            >
              Jogar novamente
              <span className="flex items-center gap-2">
                <span className="mono text-[9px] opacity-50">R</span>
                <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
            <button
              onClick={onMenu}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/12 px-4 text-xs font-medium text-bone/70 transition hover:border-white/30 hover:bg-white/5"
            >
              Trocar dificuldade
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function HowToModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell onClose={onClose} wide labelledBy="how-title">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="label flex items-center gap-2 text-acid/70">
              <SparkIcon className="h-3.5 w-3.5" /> Como jogar
            </span>
            <h2
              id="how-title"
              className="mt-2 text-[clamp(2rem,5vw,2.8rem)] font-semibold leading-none tracking-[-0.05em] text-bone"
            >
              Três minutos.{" "}
              <span className="serif-accent font-normal text-acid">Cada ponto conta.</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar regras"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-sage/60 transition hover:border-white/30 hover:text-bone"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="label text-sage/50">01 / A partida</h3>
            <p className="mt-2 text-xs leading-relaxed text-bone/65">
              Cada partida começa em uma posição equilibrada e válida do meio-jogo. Você
              sempre joga com as peças brancas e começa — com pelo menos uma captura disponível.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-bone/65">
              Ganhe pontos capturando peças e dando xeque. Faça uma jogada que pontua
              em até sete segundos para aumentar o multiplicador. A partida termina
              com xeque-mate, empate, desistência ou quando o relógio chegar a zero.
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-clay/20 bg-clay/[0.06] p-2.5">
              <FlameIcon className="h-5 w-5 shrink-0 text-clay" />
              <p className="text-[10.5px] leading-snug text-bone/60">
                O multiplicador começa em <b className="text-bone">×1,0</b>, aumenta
                a cada 2 jogadas que pontuam e chega até <b className="text-acid">×3,0</b>.
                A dificuldade também adiciona um multiplicador.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3.5">
            <h3 className="label flex items-center gap-2 text-sage/50">
              <KeyboardIcon className="h-3.5 w-3.5" /> Controles
            </h3>
            <div className="mt-2.5 space-y-2 text-[11px] text-sage/60">
              {[
                ["Mover o cursor no tabuleiro", "Setas / WASD"],
                ["Selecionar e mover uma peça", "Enter / Espaço"],
                ["Toque para selecionar e mover", "Tela sensível ao toque"],
                ["Pedir uma dica", "H (3 por partida)"],
                ["Pausar / continuar", "Esc ou P"],
                ["Recomeçar", "R"],
              ].map(([action, key]) => (
                <div key={action} className="flex items-center justify-between gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <span>{action}</span>
                  <span className={cn(KEY, "shrink-0 uppercase")}>{key}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[10px] text-sage/35">
              <HintIcon className="h-3 w-3 text-acid/60" /> Destinos válidos ficam destacados. Capturas
              recebem um contorno colorido.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="label text-sage/50">02 / Pontuação</h3>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {[
              ["Peão", "+100"],
              ["Cavalo", "+300"],
              ["Bispo", "+320"],
              ["Torre", "+500"],
              ["Dama", "+900"],
              ["Xeque", "+60"],
            ].map(([name, points]) => (
              <div
                key={name}
                className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2"
              >
                <span className="text-[11px] text-bone/65">{name}</span>
                <span className="mono text-[11px] font-semibold text-acid">{points}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between rounded-lg border border-acid/25 bg-acid/[0.07] px-3 py-2.5">
            <span className="text-[11px] font-medium text-bone/80">Bônus por xeque-mate</span>
            <span className="mono text-sm font-bold text-acid">+2.000 e tempo</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="hidden text-[10px] text-sage/35 sm:block">
            Feito para teclado, toque e 60 fps.
          </span>
          <button
            onClick={onClose}
            className="primary-button flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-acid px-5 text-sm font-bold text-[#12180c] sm:w-auto"
          >
            Entendi <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function PromotionModal({
  color,
  onChoose,
  onCancel,
}: {
  color: Color;
  onChoose: (type: PieceType) => void;
  onCancel: () => void;
}) {
  const options: Array<{ type: PieceType; label: string }> = [
    { type: "q", label: "Dama" },
    { type: "r", label: "Torre" },
    { type: "b", label: "Bispo" },
    { type: "n", label: "Cavalo" },
  ];
  return (
    <ModalShell onClose={onCancel} labelledBy="promotion-title" className="max-w-sm">
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className="label text-sage/55">Promoção do peão</span>
          <button
            onClick={onCancel}
            aria-label="Cancelar promoção"
            className="text-sage/40 transition hover:text-bone"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <h2 id="promotion-title" className="mt-1.5 text-xl font-semibold tracking-tight text-bone">
          Pick your new piece.
        </h2>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {options.map((option) => (
            <button
              key={option.type}
              onClick={() => onChoose(option.type)}
              autoFocus={option.type === "q"}
              className="group flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] py-3 transition hover:-translate-y-0.5 hover:border-acid/50 hover:bg-acid/10"
            >
              <span
                className={cn(
                  "text-3xl leading-none",
                  color === "w"
                    ? "text-bone drop-shadow-[0_2px_0_#7b8068]"
                    : "text-[#1a2116]"
                )}
              >
                {GLYPHS[option.type]}
              </span>
              <span className="label text-[7px] text-sage/55 group-hover:text-acid">
                {option.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}
