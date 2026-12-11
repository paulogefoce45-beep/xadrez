import { useState } from "react";
import { DIFFICULTY_META, type Difficulty } from "../game/engine";
import type { ScoreEntry } from "../game/scores";
import { cn } from "../utils/cn";
import { GLYPHS } from "./Board";
import {
  ArrowRightIcon,
  FlameIcon,
  KeyboardIcon,
  SparkIcon,
  SwapIcon,
  TrophyIcon,
} from "./Icons";
import { ScoreTable } from "./Scoreboard";

const HERO_PIECES: Record<number, { type: keyof typeof GLYPHS; color: "w" | "b" }> = {
  0: { type: "r", color: "b" },
  3: { type: "q", color: "b" },
  5: { type: "r", color: "b" },
  6: { type: "k", color: "b" },
  8: { type: "p", color: "b" },
  9: { type: "p", color: "b" },
  13: { type: "p", color: "b" },
  14: { type: "p", color: "b" },
  15: { type: "p", color: "b" },
  18: { type: "b", color: "b" },
  21: { type: "n", color: "b" },
  25: { type: "n", color: "w" },
  34: { type: "p", color: "w" },
  40: { type: "p", color: "w" },
  41: { type: "p", color: "w" },
  42: { type: "p", color: "w" },
  44: { type: "p", color: "w" },
  45: { type: "p", color: "w" },
  46: { type: "p", color: "w" },
  48: { type: "r", color: "w" },
  50: { type: "b", color: "w" },
  51: { type: "q", color: "w" },
  53: { type: "r", color: "w" },
  54: { type: "k", color: "w" },
};

function HeroBoard() {
  return (
    <div className="relative mx-auto w-full max-w-[420px] px-4 py-8 sm:px-8">
      <div className="cover-title relative z-10 mb-4 text-center text-[clamp(1.25rem,3vw,2rem)] font-black tracking-[0.2em] text-bone">
        XADREZ
      </div>
      <div className="absolute inset-8 rounded-full bg-acid/15 blur-[70px]" />
      <div className="hero-board relative">
        <div className="absolute -right-4 -top-5 z-20 rounded-xl border border-acid/25 bg-[#1a2415]/95 px-3 py-2 shadow-2xl backdrop-blur sm:-right-8">
          <div className="label text-[7px] text-sage/70">Vez das brancas</div>
          <div className="mono mt-1 flex items-center gap-1.5 text-xs font-semibold text-acid">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-acid" />
            3 captures available
          </div>
        </div>
        <div className="rounded-[24px] border border-white/15 bg-moss p-2.5 shadow-[0_50px_80px_-30px_rgba(0,0,0,0.85)]">
          <div className="grid aspect-square grid-cols-8 overflow-hidden rounded-xl ring-1 ring-black/25">
            {Array.from({ length: 64 }).map((_, square) => {
              const row = Math.floor(square / 8);
              const col = square % 8;
              const light = (row + col) % 2 === 0;
              const piece = HERO_PIECES[square];
              const highlighted = square === 25 || square === 19 || square === 28;
              return (
                <div
                  key={square}
                  className={cn(
                    "relative flex items-center justify-center",
                    light ? "square-light" : "square-dark",
                    square === 25 && "selected-square"
                  )}
                >
                  {piece && (
                    <span
                      className={cn(
                        "leading-none",
                        piece.color === "w" ? "piece-white" : "piece-black"
                      )}
                      style={{ fontSize: "clamp(18px, 5.2vw, 33px)" }}
                    >
                      {GLYPHS[piece.type]}
                    </span>
                  )}
                  {highlighted && square !== 25 && <span className="legal-dot" />}
                </div>
              );
            })}
          </div>
        </div>
        <div className="absolute -bottom-6 -left-3 z-20 w-[168px] rotate-[2deg] rounded-xl border border-white/12 bg-[#171e13]/95 p-3 shadow-2xl backdrop-blur sm:-left-7">
          <div className="flex items-center justify-between">
            <span className="label text-[7px] text-sage/70">Pontos</span>
            <span className="label text-[7px] text-acid">×2.5</span>
          </div>
          <div className="mono mt-1 text-xl font-bold tracking-tight text-bone">
            2,480
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-3/4 rounded-full bg-acid" />
          </div>
        </div>
        <div className="absolute -right-2 bottom-10 z-20 rounded-lg border border-clay/30 bg-[#2a190f]/95 px-2.5 py-1.5 shadow-xl">
            <span className="mono text-[10px] font-semibold text-clay">+900 DAMA</span>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  {
    icon: SwapIcon,
    title: "Comece direto na ação",
    body: "Cada partida começa numa posição equilibrada, com uma captura livre no tabuleiro.",
  },
  {
    icon: FlameIcon,
    title: "Capture. Dê xeque. Repita.",
    body: "Capturas e xeques aumentam sua sequência. A cada 2 jogadas, o multiplicador sobe até ×3.",
  },
  {
    icon: SparkIcon,
    title: "Vença a máquina",
    body: "Você tem três minutos. O xeque-mate vale o maior bônus. Se levar mate, a partida acaba.",
  },
];

export function StartScreen({
  difficulty,
  onDifficulty,
  playerName,
  onPlayerName,
  scores,
  onStart,
  onHowTo,
  onClearScores,
  onLocalMatch,
  onCreateRoom,
  onJoinRoom,
  roomStatus,
  roomCode,
  roomError,
  onCancelRoom,
  onCopyRoomCode,
}: {
  difficulty: Difficulty;
  onDifficulty: (difficulty: Difficulty) => void;
  playerName: string;
  onPlayerName: (name: string) => void;
  scores: ScoreEntry[];
  onStart: () => void;
  onHowTo: () => void;
  onClearScores: () => void;
  onLocalMatch: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  roomStatus: "idle" | "creating" | "waiting" | "connecting" | "connected" | "error";
  roomCode: string;
  roomError: string;
  onCancelRoom: () => void;
  onCopyRoomCode: () => void;
}) {
  const [joinCode, setJoinCode] = useState("");
  return (
    <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-14 sm:px-6">
      <div className="hairline-grid pointer-events-none absolute inset-x-0 top-0 h-[680px]" />
      <section className="relative grid items-center gap-6 pb-6 pt-7 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:pb-12 lg:pt-14">
        <div className="rise-in">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="label flex items-center gap-2 rounded-full border border-acid/25 bg-acid/10 px-3 py-1.5 text-acid">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-acid" />
              Xadrez arcade · 3 minutos
            </span>
            <button
              onClick={onHowTo}
              className="label rounded-full border border-white/10 px-3 py-1.5 text-[9px] text-sage transition hover:border-white/25 hover:text-bone"
            >
              Como funciona
            </button>
          </div>

          <h1 className="max-w-[640px] text-[clamp(3rem,9.4vw,6.5rem)] font-semibold leading-[0.88] tracking-[-0.055em] text-bone">
            Domine o tabuleiro.
            <span className="serif-accent mt-1 block text-[clamp(2.9rem,9vw,6.1rem)] font-normal leading-[0.88] tracking-[-0.03em] text-acid">
              Vença o relógio.
            </span>
          </h1>

          <p className="mt-5 max-w-[480px] text-[15px] leading-relaxed text-bone/60 sm:text-base">
            Xadrez com pontuação e tempo contado. Entre numa partida em andamento,
            surpreenda a máquina e acumule capturas antes que o relógio zere.
          </p>

          <div className="mt-7">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="label text-sage/60">Escolha o adversário</span>
              <span className="label text-[8px] text-sage/40">Multiplicador de pontos</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((key) => {
                const meta = DIFFICULTY_META[key];
                const active = difficulty === key;
                return (
                  <button
                    key={key}
                    onClick={() => onDifficulty(key)}
                    aria-pressed={active}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border p-3 text-left transition-all duration-150",
                      active
                        ? "border-acid/60 bg-acid/[0.09] shadow-[0_0_0_1px_rgba(217,252,109,0.15),0_14px_30px_-18px_rgba(217,252,109,0.35)]"
                        : "border-white/8 bg-coal/70 hover:border-white/20 hover:bg-moss"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "text-[13px] font-semibold sm:text-sm",
                          active ? "text-bone" : "text-bone/70"
                        )}
                      >
                        {meta.label}
                      </span>
                      <span
                        className={cn(
                          "mono text-[9px] font-semibold",
                          active ? "text-acid" : "text-sage/50"
                        )}
                      >
                        ×{meta.multiplier}
                      </span>
                    </div>
                    <div className="mono mt-0.5 text-[9px] text-sage/50">
                      ELO ~{meta.rating}
                    </div>
                    <p className="mt-2 hidden text-[10px] leading-snug text-sage/60 sm:block">
                      {meta.blurb}
                    </p>
                    {active && (
                      <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-acid" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <button
              onClick={onStart}
              className="primary-button group flex h-[54px] flex-1 items-center justify-between rounded-xl bg-acid px-5 text-[15px] font-bold tracking-tight text-[#12180c] sm:max-w-[290px]"
            >
              Start the clock
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#12180c]/10 transition-transform duration-150 group-hover:translate-x-0.5">
                <ArrowRightIcon className="h-4 w-4" strokeWidth={2.4} />
              </span>
            </button>
            <div className="flex flex-col gap-1 sm:flex-1 sm:pb-1">
              <label className="label text-[8px] text-sage/50" htmlFor="player-tag">
                Player tag
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-coal/60 px-2.5 py-1.5 focus-within:border-acid/40">
                <span className="mono text-[9px] text-sage/40">#</span>
                <input
                  id="player-tag"
                  value={playerName}
                  onChange={(event) =>
                    onPlayerName(
                      event.target.value.toUpperCase().replace(/[^A-Z0-9 _-]/g, "").slice(0, 10)
                    )
                  }
                  maxLength={10}
                  className="mono w-full bg-transparent text-xs uppercase tracking-widest text-bone outline-none placeholder:text-sage/30"
                  placeholder="ACE"
                />
              </div>
              <span className="mono text-[9px] text-sage/35">
                Aperte <kbd className="rounded bg-white/8 px-1 text-bone/60">Enter</kbd> para
                começar.
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-coal/65 p-4">
            <div className="label text-[9px] tracking-[0.16em] text-acid">JOGUE COM AMIGOS · 1V1</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button onClick={onLocalMatch} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-acid/40 hover:bg-acid/[0.05]">
                <span className="block text-sm font-semibold text-bone">Dois jogadores neste aparelho</span>
                <span className="mt-1 block text-[11px] text-sage/55">Partida clássica, alternando as jogadas.</span>
              </button>
              <button onClick={onCreateRoom} disabled={roomStatus === "creating" || roomStatus === "waiting" || roomStatus === "connecting"} className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-acid/40 hover:bg-acid/[0.05] disabled:opacity-50">
                <span className="block text-sm font-semibold text-bone">Criar sala online</span>
                <span className="mt-1 block text-[11px] text-sage/55">Gere um código e envie ao seu amigo.</span>
              </button>
            </div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input aria-label="Código da sala" value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} onKeyDown={(event) => { if (event.key === "Enter") onJoinRoom(joinCode); }} placeholder="Digite o código da sala" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm tracking-widest text-bone outline-none placeholder:tracking-normal placeholder:text-sage/35 focus:border-acid/40" />
              <button onClick={() => onJoinRoom(joinCode)} disabled={joinCode.length < 6 || roomStatus === "connecting"} className="rounded-lg border border-acid/25 px-4 py-2 text-xs font-semibold text-acid transition hover:bg-acid/10 disabled:opacity-40">Entrar na sala</button>
            </div>
            {roomStatus !== "idle" && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/15 px-3 py-2">
                <span className="text-xs text-sage/75">{roomStatus === "creating" ? "Criando sala…" : roomStatus === "waiting" ? "Sala pronta. Compartilhe o código:" : roomStatus === "connecting" ? "Conectando à sala…" : roomStatus === "connected" ? "Conectado! Iniciando partida…" : roomError}</span>
                {roomCode && <span className="flex items-center gap-2"><strong className="mono text-sm tracking-[0.2em] text-acid">{roomCode}</strong><button onClick={onCopyRoomCode} className="text-[10px] text-bone/70 underline">Copiar</button></span>}
                {(roomStatus === "waiting" || roomStatus === "error") && <button onClick={onCancelRoom} className="text-[10px] text-sage/45 underline">Cancelar</button>}
              </div>
            )}
          </div>
        </div>

        <div className="rise-in" style={{ animationDelay: "80ms" }}>
          <HeroBoard />
          <div className="mx-auto mt-2 hidden max-w-[420px] grid-cols-3 divide-x divide-white/8 rounded-xl border border-white/8 bg-coal/60 px-1 py-2.5 lg:grid">
            {[
              { label: "Captura", value: "+100–900" },
              { label: "Sequência", value: "×1 → ×3" },
              { label: "Xeque-mate", value: "+2.000" },
            ].map((item) => (
              <div key={item.label} className="px-2 text-center">
                <div className="label text-[7px] text-sage/35">{item.label}</div>
                <div className="mono mt-1 text-[11px] font-semibold text-bone/80">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="rise-in mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.02fr_1.4fr]"
        style={{ animationDelay: "160ms" }}
      >
        <div className="rounded-2xl border border-white/8 bg-coal/75 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrophyIcon className="h-4 w-4 text-acid" />
              <h2 className="text-sm font-semibold tracking-tight text-bone">
                Melhores pontuações
              </h2>
            </div>
            {scores.length > 0 && (
              <button
                onClick={onClearScores}
                className="label text-[8px] text-sage/40 transition hover:text-clay"
              >
                Limpar
              </button>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-sage/50">
            Melhores partidas salvas neste computador.
          </p>
          <ScoreTable scores={scores} limit={4} compact className="mt-2" />
        </div>

        <div className="rounded-2xl border border-white/8 bg-coal/75 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="label text-sage/60">Regras dos três minutos</span>
            <span className="label hidden items-center gap-1.5 rounded border border-white/10 px-2 py-1 text-[8px] text-sage/50 sm:flex">
              <KeyboardIcon className="h-3 w-3" /> Teclado ou toque
            </span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 sm:gap-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-acid">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="mono text-[9px] text-sage/40">0{index + 1}</span>
                  </div>
                  <h3 className="mt-2 text-xs font-semibold text-bone/90">{step.title}</h3>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-sage/55">
                    {step.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
