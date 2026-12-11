/* A compact, dependency-free chess rules engine for XADREZ.
   Board indices are 0..63, row 0 = rank 8 (a8 at index 0, h1 at index 63). */

export type Color = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
export type Difficulty = "rookie" | "club" | "master";

export interface Piece {
  id: number;
  type: PieceType;
  color: Color;
}

export interface Move {
  from: number;
  to: number;
  piece: PieceType;
  color: Color;
  captured?: PieceType;
  capturedSquare?: number;
  promotion?: PieceType;
  castle?: "k" | "q";
  enPassant?: boolean;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface GameState {
  board: (Piece | null)[];
  turn: Color;
  castling: CastlingRights;
  ep: number | null;
  ply: number;
  lastMove: Move | null;
}

export interface Skirmish {
  state: GameState;
  seed: number;
  name: string;
}

export const FILES = "abcdefgh";
export const PIECE_VALUE: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};
export const CAPTURE_SCORE: Record<PieceType, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 0,
};

let pieceSequence = 1;

function makePiece(type: PieceType, color: Color): Piece {
  return { id: pieceSequence++, type, color };
}

const rowOf = (square: number) => Math.floor(square / 8);
const colOf = (square: number) => square % 8;
const indexOf = (row: number, col: number) => row * 8 + col;
const onBoard = (row: number, col: number) =>
  row >= 0 && row < 8 && col >= 0 && col < 8;
const opposite = (color: Color): Color => (color === "w" ? "b" : "w");

export function squareName(square: number): string {
  return `${FILES[colOf(square)]}${8 - rowOf(square)}`;
}

export function createInitialState(): GameState {
  const board: (Piece | null)[] = Array(64).fill(null);
  const back: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let col = 0; col < 8; col++) {
    board[indexOf(0, col)] = makePiece(back[col], "b");
    board[indexOf(1, col)] = makePiece("p", "b");
    board[indexOf(6, col)] = makePiece("p", "w");
    board[indexOf(7, col)] = makePiece(back[col], "w");
  }
  return {
    board,
    turn: "w",
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    ep: null,
    ply: 0,
    lastMove: null,
  };
}

export function findKing(board: (Piece | null)[], color: Color): number {
  for (let i = 0; i < 64; i++) {
    const piece = board[i];
    if (piece && piece.type === "k" && piece.color === color) return i;
  }
  return -1;
}

export function isSquareAttacked(
  board: (Piece | null)[],
  target: number,
  by: Color
): boolean {
  if (target < 0) return false;
  const tr = rowOf(target);
  const tc = colOf(target);

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== by) continue;
    const fr = rowOf(from);
    const fc = colOf(from);
    const dr = tr - fr;
    const dc = tc - fc;

    if (piece.type === "p") {
      const dir = piece.color === "w" ? -1 : 1;
      if (dr === dir && Math.abs(dc) === 1) return true;
      continue;
    }

    if (piece.type === "n") {
      if (
        (Math.abs(dr) === 2 && Math.abs(dc) === 1) ||
        (Math.abs(dr) === 1 && Math.abs(dc) === 2)
      )
        return true;
      continue;
    }

    if (piece.type === "k") {
      if (Math.max(Math.abs(dr), Math.abs(dc)) === 1) return true;
      continue;
    }

    if (piece.type === "b" && Math.abs(dr) !== Math.abs(dc)) continue;
    if (piece.type === "r" && dr !== 0 && dc !== 0) continue;
    if (piece.type === "q" && dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc))
      continue;

    if (dr === 0 && dc === 0) continue;
    const stepR = Math.sign(dr);
    const stepC = Math.sign(dc);
    let r = fr + stepR;
    let c = fc + stepC;
    let blocked = false;
    while (r !== tr || c !== tc) {
      if (board[indexOf(r, c)]) {
        blocked = true;
        break;
      }
      r += stepR;
      c += stepC;
    }
    if (!blocked) return true;
  }
  return false;
}

export function inCheck(state: GameState, color: Color = state.turn): boolean {
  const king = findKing(state.board, color);
  return isSquareAttacked(state.board, king, opposite(color));
}

function pushPawnMove(
  moves: Move[],
  from: number,
  to: number,
  color: Color,
  extra: Partial<Move> = {}
) {
  const promotionRow = color === "w" ? 0 : 7;
  if (rowOf(to) === promotionRow) {
    (["q", "r", "b", "n"] as PieceType[]).forEach((promotion) =>
      moves.push({ from, to, piece: "p", color, promotion, ...extra })
    );
  } else {
    moves.push({ from, to, piece: "p", color, ...extra });
  }
}

function generatePseudoMoves(state: GameState, color: Color): Move[] {
  const moves: Move[] = [];
  const board = state.board;
  const forward = color === "w" ? -1 : 1;
  const startRow = color === "w" ? 6 : 1;

  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece.color !== color) continue;
    const row = rowOf(from);
    const col = colOf(from);

    if (piece.type === "p") {
      const oneRow = row + forward;
      if (onBoard(oneRow, col) && !board[indexOf(oneRow, col)]) {
        pushPawnMove(moves, from, indexOf(oneRow, col), color);
        const twoRow = row + forward * 2;
        if (row === startRow && !board[indexOf(twoRow, col)]) {
          moves.push({ from, to: indexOf(twoRow, col), piece: "p", color });
        }
      }
      for (const dc of [-1, 1]) {
        const targetRow = row + forward;
        const targetCol = col + dc;
        if (!onBoard(targetRow, targetCol)) continue;
        const to = indexOf(targetRow, targetCol);
        const targetPiece = board[to];
        if (targetPiece && targetPiece.color !== color) {
          pushPawnMove(moves, from, to, color, { captured: targetPiece.type });
        } else if (state.ep === to) {
          moves.push({
            from,
            to,
            piece: "p",
            color,
            captured: "p",
            capturedSquare: indexOf(row, targetCol),
            enPassant: true,
          });
        }
      }
      continue;
    }

    if (piece.type === "n" || piece.type === "k") {
      const offsets =
        piece.type === "n"
          ? [
              [-2, -1],
              [-2, 1],
              [-1, -2],
              [-1, 2],
              [1, -2],
              [1, 2],
              [2, -1],
              [2, 1],
            ]
          : [
              [-1, -1],
              [-1, 0],
              [-1, 1],
              [0, -1],
              [0, 1],
              [1, -1],
              [1, 0],
              [1, 1],
            ];
      for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (!onBoard(r, c)) continue;
        const to = indexOf(r, c);
        const target = board[to];
        if (target && target.color === color) continue;
        moves.push({
          from,
          to,
          piece: piece.type,
          color,
          ...(target ? { captured: target.type } : {}),
        });
      }
      continue;
    }

    const directions =
      piece.type === "b"
        ? [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]
        : piece.type === "r"
          ? [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ]
          : [
              [-1, -1],
              [-1, 1],
              [1, -1],
              [1, 1],
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ];
    for (const [dr, dc] of directions) {
      let r = row + dr;
      let c = col + dc;
      while (onBoard(r, c)) {
        const to = indexOf(r, c);
        const target = board[to];
        if (target && target.color === color) break;
        moves.push({
          from,
          to,
          piece: piece.type,
          color,
          ...(target ? { captured: target.type } : {}),
        });
        if (target) break;
        r += dr;
        c += dc;
      }
    }
  }

  const backRank = color === "w" ? 7 : 0;
  const kingSquare = indexOf(backRank, 4);
  const king = board[kingSquare];
  if (king && king.type === "k" && king.color === color && !inCheck(state, color)) {
    const kingSideRight = color === "w" ? state.castling.wK : state.castling.bK;
    const queenSideRight = color === "w" ? state.castling.wQ : state.castling.bQ;
    const enemy = opposite(color);
    if (
      kingSideRight &&
      !board[indexOf(backRank, 5)] &&
      !board[indexOf(backRank, 6)] &&
      board[indexOf(backRank, 7)]?.type === "r" &&
      board[indexOf(backRank, 7)]?.color === color &&
      !isSquareAttacked(board, indexOf(backRank, 5), enemy) &&
      !isSquareAttacked(board, indexOf(backRank, 6), enemy)
    ) {
      moves.push({
        from: kingSquare,
        to: indexOf(backRank, 6),
        piece: "k",
        color,
        castle: "k",
      });
    }
    if (
      queenSideRight &&
      !board[indexOf(backRank, 3)] &&
      !board[indexOf(backRank, 2)] &&
      !board[indexOf(backRank, 1)] &&
      board[indexOf(backRank, 0)]?.type === "r" &&
      board[indexOf(backRank, 0)]?.color === color &&
      !isSquareAttacked(board, indexOf(backRank, 3), enemy) &&
      !isSquareAttacked(board, indexOf(backRank, 2), enemy)
    ) {
      moves.push({
        from: kingSquare,
        to: indexOf(backRank, 2),
        piece: "k",
        color,
        castle: "q",
      });
    }
  }

  return moves;
}

function clearRookRight(
  rights: CastlingRights,
  square: number,
  color: Color
): void {
  if (color === "w" && square === 56) rights.wQ = false;
  if (color === "w" && square === 63) rights.wK = false;
  if (color === "b" && square === 0) rights.bQ = false;
  if (color === "b" && square === 7) rights.bK = false;
}

export function applyMove(state: GameState, move: Move): GameState {
  const board = state.board.slice();
  const piece = board[move.from];
  if (!piece) return state;

  board[move.from] = null;
  if (move.enPassant && move.capturedSquare !== undefined) {
    board[move.capturedSquare] = null;
  }
  board[move.to] = move.promotion
    ? { ...piece, type: move.promotion }
    : piece;

  if (move.castle) {
    const backRank = piece.color === "w" ? 7 : 0;
    if (move.castle === "k") {
      const rook = board[indexOf(backRank, 7)];
      board[indexOf(backRank, 7)] = null;
      board[indexOf(backRank, 5)] = rook;
    } else {
      const rook = board[indexOf(backRank, 0)];
      board[indexOf(backRank, 0)] = null;
      board[indexOf(backRank, 3)] = rook;
    }
  }

  const castling = { ...state.castling };
  if (piece.type === "k") {
    if (piece.color === "w") {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (piece.type === "r") clearRookRight(castling, move.from, piece.color);
  if (move.captured === "r") clearRookRight(castling, move.to, opposite(piece.color));

  const movedTwo =
    piece.type === "p" && Math.abs(rowOf(move.to) - rowOf(move.from)) === 2;
  const ep = movedTwo
    ? indexOf((rowOf(move.from) + rowOf(move.to)) / 2, colOf(move.from))
    : null;

  return {
    board,
    turn: opposite(state.turn),
    castling,
    ep,
    ply: state.ply + 1,
    lastMove: { ...move, piece: piece.type, color: piece.color },
  };
}

export function generateLegalMoves(
  state: GameState,
  color: Color = state.turn
): Move[] {
  const enemy = opposite(color);
  return generatePseudoMoves(state, color).filter((move) => {
    const next = applyMove(state, move);
    const king = findKing(next.board, color);
    return !isSquareAttacked(next.board, king, enemy);
  });
}

export type GameOutcome =
  | { over: false; kind: "playing" }
  | { over: true; kind: "checkmate"; winner: Color }
  | { over: true; kind: "stalemate" }
  | { over: true; kind: "insufficient" };

export function getOutcome(state: GameState): GameOutcome {
  if (generateLegalMoves(state).length === 0) {
    if (inCheck(state)) {
      return { over: true, kind: "checkmate", winner: opposite(state.turn) };
    }
    return { over: true, kind: "stalemate" };
  }
  const pieces = state.board.filter(Boolean) as Piece[];
  if (pieces.length <= 3) {
    const nonKings = pieces.filter((p) => p.type !== "k");
    if (nonKings.length === 0) return { over: true, kind: "insufficient" };
  }
  return { over: false, kind: "playing" };
}

export function notationFor(move: Move, stateAfter: GameState): string {
  if (move.castle) {
    const suffix = inCheck(stateAfter) ? "+" : "";
    return `${move.castle === "k" ? "O-O" : "O-O-O"}${suffix}`;
  }
  const letter = move.piece === "p" ? "" : move.piece.toUpperCase();
  const pawnFile = move.piece === "p" && move.captured ? FILES[colOf(move.from)] : "";
  const promotion = move.promotion ? `=${move.promotion.toUpperCase()}` : "";
  const check = inCheck(stateAfter) ? "+" : "";
  return `${pawnFile}${letter}${move.captured ? "x" : ""}${squareName(move.to)}${promotion}${check}`;
}

export function materialBalance(board: (Piece | null)[], color: Color): number {
  let white = 0;
  let black = 0;
  for (const piece of board) {
    if (!piece) continue;
    if (piece.color === "w") white += PIECE_VALUE[piece.type];
    else black += PIECE_VALUE[piece.type];
  }
  return color === "w" ? white - black : black - white;
}

/* ------------------------------- The opponent ------------------------------ */

function centerScore(square: number): number {
  const row = rowOf(square);
  const col = colOf(square);
  return 7 - (Math.abs(3.5 - row) + Math.abs(3.5 - col));
}

function positionalValue(piece: Piece, square: number, totalMaterial: number): number {
  const row = rowOf(square);
  const color = piece.color;
  const advance = color === "w" ? 7 - row : row;
  switch (piece.type) {
    case "p":
      return advance * 9 + centerScore(square) * 2;
    case "n":
      return centerScore(square) * 11;
    case "b":
      return centerScore(square) * 6;
    case "r":
      return advance * 2 + (advance === 6 ? 18 : 0);
    case "q":
      return centerScore(square) * 3;
    case "k": {
      const safe = totalMaterial > 2200 ? (advance < 2 ? 24 : -advance * 8) : centerScore(square) * 5;
      return safe;
    }
    default:
      return 0;
  }
}

function evaluate(state: GameState, forColor: Color): number {
  let score = 0;
  const totalMaterial = state.board.reduce(
    (total, piece) => total + (piece ? PIECE_VALUE[piece.type] : 0),
    0
  );
  for (let i = 0; i < 64; i++) {
    const piece = state.board[i];
    if (!piece) continue;
    const value =
      PIECE_VALUE[piece.type] * 100 +
      positionalValue(piece, i, totalMaterial) +
      (piece.type === "b" ? 15 : 0);
    score += piece.color === forColor ? value : -value;
  }
  return score;
}

const MATE = 1_000_000;

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const score = (m: Move) =>
      (m.captured ? PIECE_VALUE[m.captured] * 100 - PIECE_VALUE[m.piece] : 0) +
      (m.promotion === "q" ? 800 : 0) +
      (m.castle ? 70 : 0);
    return score(b) - score(a);
  });
}

function quiescence(
  state: GameState,
  alpha: number,
  beta: number,
  root: Color,
  depth: number
): number {
  const stand = evaluate(state, root);
  if (depth === 0) return stand;
  const maximizing = state.turn === root;
  if (maximizing) {
    if (stand >= beta) return beta;
    alpha = Math.max(alpha, stand);
  } else {
    if (stand <= alpha) return alpha;
    beta = Math.min(beta, stand);
  }
  const moves = orderMoves(
    generateLegalMoves(state).filter((m) => m.captured || m.promotion)
  );
  if (moves.length === 0) return stand;
  for (const move of moves) {
    const next = applyMove(state, move);
    const score = quiescence(next, alpha, beta, root, depth - 1);
    if (maximizing) {
      if (score >= beta) return beta;
      alpha = Math.max(alpha, score);
    } else {
      if (score <= alpha) return alpha;
      beta = Math.min(beta, score);
    }
  }
  return maximizing ? alpha : beta;
}

function search(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  root: Color,
  useQuiescence: boolean
): number {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) {
    if (inCheck(state)) {
      return state.turn === root ? -MATE - depth : MATE + depth;
    }
    return 0;
  }
  if (depth <= 0) {
    return useQuiescence ? quiescence(state, alpha, beta, root, 2) : evaluate(state, root);
  }
  const maximizing = state.turn === root;
  let best = maximizing ? -Infinity : Infinity;
  for (const move of orderMoves(moves)) {
    const next = applyMove(state, move);
    const score = search(next, depth - 1, alpha, beta, root, useQuiescence);
    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseAIMove(state: GameState, difficulty: Difficulty): Move | null {
  const moves = generateLegalMoves(state);
  if (moves.length === 0) return null;
  const root = state.turn;

  if (difficulty === "rookie") {
    const scored = moves.map((move) => {
      const next = applyMove(state, move);
      const captureBias = move.captured ? PIECE_VALUE[move.captured] * 44 : 0;
      return { move, score: evaluate(next, root) + captureBias + Math.random() * 560 };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  const useQuiescence = difficulty === "master";
  const jitter = difficulty === "club" ? 55 : 0;
  let bestMove = moves[0];
  let bestScore = -Infinity;
  const shuffled = orderMoves(moves);
  for (const move of shuffled) {
    const next = applyMove(state, move);
    const score =
      search(next, 1, -Infinity, Infinity, root, useQuiescence) +
      (jitter ? Math.random() * jitter : 0);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

/* --------------------------- Skirmish generation --------------------------- */

const SKIRMISH_NAMES = [
  "Troca de Peças",
  "Peão Avançado",
  "Coluna Aberta",
  "Peças Desprotegidas",
  "Ataque na Última Fileira",
  "Corrida por Tempo",
  "Diagonal Longa",
  "Captura Grátis",
  "Garfo Tático",
  "Disputa pelo Centro",
  "Peça Cravada",
  "Vantagem Material",
  "Casas Perigosas",
  "Ataque em Raio-X",
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function openingBias(move: Move, rng: () => number): number {
  let weight = 10;
  if (move.castle) weight += 28;
  if (move.captured) weight += 12 + PIECE_VALUE[move.captured] * 2;
  if (move.piece === "p") {
    const toCol = colOf(move.to);
    weight += toCol === 3 || toCol === 4 ? 18 : 5;
  }
  if (move.piece === "n" || move.piece === "b") {
    const homeRow = move.color === "w" ? 7 : 0;
    if (rowOf(move.from) === homeRow) weight += 17;
  }
  if (move.piece === "q") weight -= 8;
  if (move.piece === "k" && !move.castle) weight -= 30;
  if (move.piece === "r" && rowOf(move.from) !== (move.color === "w" ? 7 : 0))
    weight -= 8;
  return Math.max(1, weight) * (0.4 + rng());
}

function choosePlayoutMove(moves: Move[], rng: () => number): Move {
  let total = 0;
  const weighted = moves.map((move) => {
    const weight = openingBias(move, rng);
    total += weight;
    return { move, weight };
  });
  let target = rng() * total;
  for (const item of weighted) {
    target -= item.weight;
    if (target <= 0) return item.move;
  }
  return moves[moves.length - 1];
}

export function hasPiece(
  board: (Piece | null)[],
  type: PieceType,
  color: Color
): boolean {
  return board.some((piece) => piece?.type === type && piece.color === color);
}

function isPlayableSkirmish(state: GameState): boolean {
  if (state.turn !== "w" || inCheck(state, "w")) return false;
  if (!hasPiece(state.board, "q", "w") || !hasPiece(state.board, "q", "b")) return false;
  if (
    isSquareAttacked(
      state.board,
      findKing(state.board, "b"),
      "w"
    )
  )
    return false;
  if (Math.abs(materialBalance(state.board, "w")) > 2) return false;
  const captures = generateLegalMoves(state, "w").filter((move) => move.captured);
  if (captures.length === 0) return false;

  // Give the player a breath: the machine must not have mate-in-one waiting.
  const replies = generateLegalMoves(state, "b");
  for (const reply of replies) {
    const next = applyMove(state, reply);
    if (inCheck(next, "w") && generateLegalMoves(next).length === 0) return false;
  }
  return true;
}

export function generateSkirmish(seedInput?: number): Skirmish {
  const seed = seedInput ?? Math.floor(Math.random() * 900_000) + 100_000;
  const rng = mulberry32(seed);
  let fallback: GameState | null = null;

  for (let attempt = 0; attempt < 34; attempt++) {
    let state = createInitialState();
    const plies = 8 + Math.floor(rng() * 3) * 2;
    let intact = true;
    for (let i = 0; i < plies; i++) {
      const moves = generateLegalMoves(state);
      if (moves.length === 0) {
        intact = false;
        break;
      }
      state = applyMove(state, choosePlayoutMove(moves, rng));
    }
    if (!intact) continue;
    state = { ...state, lastMove: null, ply: 0 };
    const captures = generateLegalMoves(state, "w").filter((move) => move.captured);
    if (captures.length > 0 && !fallback) fallback = state;
    if (isPlayableSkirmish(state)) {
      return {
        state,
        seed,
        name: SKIRMISH_NAMES[seed % SKIRMISH_NAMES.length],
      };
    }
  }

  return {
    state: fallback ?? createInitialState(),
    seed,
    name: SKIRMISH_NAMES[seed % SKIRMISH_NAMES.length],
  };
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; blurb: string; multiplier: number; rating: string }
> = {
  rookie: {
    label: "Iniciante",
    blurb: "Joga de forma simples e comete erros.",
    multiplier: 1,
    rating: "800",
  },
  club: {
    label: "Clube",
    blurb: "Aproveita peças desprotegidas.",
    multiplier: 1.35,
    rating: "1400",
  },
  master: {
    label: "Mestre",
    blurb: "Jogo preciso: não dá chances de graça.",
    multiplier: 1.8,
    rating: "2100",
  },
};
