import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  FILES,
  findKing,
  generateLegalMoves,
  inCheck,
  squareName,
  type Color,
  type GameState,
  type Move,
  type PieceType,
} from "../game/engine";
import { cn } from "../utils/cn";

export const GLYPHS: Record<PieceType, string> = {
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

export interface Burst {
  id: number;
  square: number;
  palette: string[];
}

export interface Floater {
  id: number;
  square: number;
  text: string;
  tone: "acid" | "clay" | "bone";
}

interface BoardProps {
  state: GameState;
  orientation?: Color;
  canMove: boolean;
  hint: Move | null;
  bursts: Burst[];
  floaters: Floater[];
  shake: { id: number; kind: "light" | "heavy" } | null;
  onMove: (from: number, to: number) => void;
  onSelect: () => void;
}

export function PieceMark({
  type,
  color,
  className,
}: {
  type: PieceType;
  color: Color;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "tray-piece",
        color === "w" ? "text-bone" : "text-[#1a2116]",
        className
      )}
    >
      {GLYPHS[type]}
    </span>
  );
}

function BoardImpl({
  state,
  orientation = "w",
  canMove,
  hint,
  bursts,
  floaters,
  shake,
  onMove,
  onSelect,
}: BoardProps) {
  const legalMoves = useMemo(() => generateLegalMoves(state), [state]);
  const initialCursor = useMemo(() => {
    const capture = legalMoves.find((move) => move.captured);
    return capture?.from ?? legalMoves[0]?.from ?? 52;
    // Only used for the first render of a fresh board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [selected, setSelected] = useState<number | null>(null);
  const [cursor, setCursor] = useState(initialCursor);
  const [keyboardActive, setKeyboardActive] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedMoves = useMemo(
    () => (selected === null ? [] : legalMoves.filter((move) => move.from === selected)),
    [legalMoves, selected]
  );
  const idleCaptures = useMemo(
    () => new Set(legalMoves.filter((move) => move.captured).map((move) => move.to)),
    [legalMoves]
  );

  const checkSquare = useMemo(() => {
    if (!inCheck(state)) return null;
    return findKing(state.board, state.turn);
  }, [state]);

  const activate = (square: number) => {
    if (!canMove) return;
    const piece = state.board[square];
    if (selected !== null) {
      if (selectedMoves.some((move) => move.to === square)) {
        onMove(selected, square);
        setSelected(null);
        return;
      }
      if (piece && piece.color === state.turn) {
        setSelected(square);
        onSelect();
        return;
      }
      setSelected(null);
      return;
    }
    if (piece && piece.color === state.turn) {
      if (selected === square) {
        setSelected(null);
        return;
      }
      setSelected(square);
      onSelect();
    }
  };

  useEffect(() => {
    if (!canMove) return;
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      const key = event.key;
      const directions: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
        w: [-1, 0],
        s: [1, 0],
        a: [0, -1],
        d: [0, 1],
      };
      const direction = directions[key];
      if (direction) {
        event.preventDefault();
        setKeyboardActive(true);
        setCursor((current) => {
          const row = Math.min(7, Math.max(0, Math.floor(current / 8) + direction[0]));
          const col = Math.min(7, Math.max(0, (current % 8) + direction[1]));
          return row * 8 + col;
        });
        containerRef.current?.focus({ preventScroll: true });
        return;
      }
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        setKeyboardActive(true);
        activate(cursor);
        return;
      }
      if (key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  return (
    <div
      className={cn(
        "relative select-none rounded-[26px] bg-moss p-2.5 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10 sm:p-3.5",
        shake?.kind === "heavy" && "shake-heavy",
        shake?.kind === "light" && "shake-light"
      )}
      style={shake ? { animationName: undefined } : undefined}
      data-shake={shake?.id ?? 0}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="label text-sage/60">Partida em andamento</span>
        <span className="mono flex items-center gap-1.5 text-[10px] text-sage/60">
          <span
            className={cn(
              "inline-block h-1.5 w-1.5 rounded-full",
              canMove ? "bg-acid" : "bg-clay animate-pulse"
            )}
          />
          {canMove ? "Sua vez" : "Máquina pensando"}
        </span>
      </div>

      <div
        ref={containerRef}
        tabIndex={0}
        role="application"
        aria-label="Chess board. Use arrow keys to move the cursor and Enter to select."
        onPointerDown={() => setKeyboardActive(false)}
        className="board-container board-surface relative aspect-square w-full overflow-hidden rounded-[14px] outline-none"
      >
        <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
          {(orientation === "b" ? state.board.map((_, index) => 63 - index) : state.board.map((_, index) => index)).map((square) => {
            const piece = state.board[square];
            const row = Math.floor(square / 8);
            const col = square % 8;
            const light = (row + col) % 2 === 0;
            const isSelected = selected === square;
            const target = selectedMoves.find((move) => move.to === square);
            const isLast =
              state.lastMove &&
              (state.lastMove.from === square || state.lastMove.to === square);
            const isHint = hint && (hint.from === square || hint.to === square);
            return (
              <button
                key={square}
                type="button"
                tabIndex={-1}
                aria-label={`${squareName(square)}${
                  piece
                    ? `, ${piece.color === "w" ? "white" : "black"} ${
                        { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" }[
                          piece.type
                        ]
                      }`
                    : ""
                }`}
                onClick={() => activate(square)}
                className={cn(
                  "relative flex items-center justify-center",
                  light ? "square-light" : "square-dark",
                  isLast && "last-square",
                  isSelected && "selected-square",
                  checkSquare === square && "check-square",
                  isHint && "hint-square",
                  keyboardActive && cursor === square && "cursor-square",
                  canMove ? "cursor-pointer" : "cursor-default"
                )}
              >
                {col === 0 && (
                  <span
                    className={cn(
                      "mono pointer-events-none absolute left-1 top-0.5 text-[8px] font-medium opacity-45 sm:text-[9px]"
                    )}
                  >
                    {8 - row}
                  </span>
                )}
                {row === 7 && (
                  <span className="mono pointer-events-none absolute bottom-0.5 right-1 text-[8px] font-medium opacity-45 sm:text-[9px]">
                    {FILES[col]}
                  </span>
                )}
                {target &&
                  (target.captured ? (
                    <span className="legal-capture" />
                  ) : (
                    <span className="legal-dot" />
                  ))}
                {canMove &&
                  selected === null &&
                  idleCaptures.has(square) &&
                  !target && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 z-[2] h-1.5 w-1.5 rounded-full bg-clay shadow-[0_0_8px_rgba(239,129,80,0.8)] sm:h-2 sm:w-2"
                    />
                  )}
                {canMove && (
                  <span className="pointer-events-none absolute inset-0 bg-transparent transition-colors duration-100 hover:bg-white/10" />
                )}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-none absolute inset-0">
          {state.board.map((piece, square) => {
            if (!piece) return null;
            const row = Math.floor(square / 8);
            const col = square % 8;
            return (
              <div
                key={piece.id}
                aria-hidden="true"
                className={cn(
                  "board-piece",
                  piece.color === "w" ? "piece-white" : "piece-black",
                  selected === square && "is-selected"
                )}
                style={{ transform: `translate(${col * 100}%, ${row * 100}%)` }}
              >
                <span className="piece-glyph">{GLYPHS[piece.type]}</span>
              </div>
            );
          })}
        </div>

        {bursts.map((burst) => {
          const row = Math.floor(burst.square / 8);
          const col = burst.square % 8;
          return (
            <div
              key={burst.id}
              aria-hidden="true"
              className="pointer-events-none absolute z-10"
              style={{
                left: `${col * 12.5}%`,
                top: `${row * 12.5}%`,
                width: "12.5%",
                height: "12.5%",
              }}
            >
              {Array.from({ length: 11 }).map((_, index) => {
                const angle = (Math.PI * 2 * index) / 11 + burst.id * 0.7;
                const distance = 26 + (index % 4) * 13;
                return (
                  <span
                    key={index}
                    className="particle"
                    style={
                      {
                        "--dx": `${Math.cos(angle) * distance}px`,
                        "--dy": `${Math.sin(angle) * distance - 6}px`,
                        "--spin": `${(index % 2 ? 1 : -1) * (120 + index * 20)}deg`,
                        backgroundColor: burst.palette[index % burst.palette.length],
                        animationDelay: `${(index % 3) * 18}ms`,
                      } as CSSProperties
                    }
                  />
                );
              })}
            </div>
          );
        })}

        {floaters.map((floater) => {
          const row = Math.floor(floater.square / 8);
          const col = floater.square % 8;
          return (
            <span
              key={floater.id}
              aria-hidden="true"
              className={cn(
                "float-score mono rounded-md border px-1.5 py-0.5 text-sm font-bold tracking-tight sm:text-base",
                floater.tone === "acid" &&
                  "border-acid/30 bg-[#1d2616]/90 text-acid",
                floater.tone === "clay" &&
                  "border-clay/30 bg-[#2b1810]/90 text-clay",
                floater.tone === "bone" && "border-white/20 bg-black/70 text-bone"
              )}
              style={{
                left: `${(col + 0.5) * 12.5}%`,
                top: `${(row + 0.5) * 12.5}%`,
              }}
            >
              {floater.text}
            </span>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 px-1 pb-0.5">
        <span className="label whitespace-nowrap text-[7px] text-sage/45 sm:text-[8px]">
          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-clay align-middle" />
          Captura
        </span>
        <span className="label truncate text-right text-[7px] text-sage/45 sm:text-[8px]">
          {canMove ? "Toque na peça → casa" : "Aguardando"}
        </span>
      </div>
    </div>
  );
}

export const Board = memo(BoardImpl);
