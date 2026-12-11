import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyMove,
  chooseAIMove,
  createInitialState,
  generateLegalMoves,
  generateSkirmish,
  getOutcome,
  inCheck,
  materialBalance,
  notationFor,
  CAPTURE_SCORE,
  type Color,
  type Difficulty,
  type GameState,
  type Move,
  type PieceType,
} from "./game/engine";
import Peer, { type DataConnection } from "peerjs";
import {
  MAX_HINTS,
  RUN_SECONDS,
  STREAK_WINDOW,
  scoreForMove,
} from "./game/scoring";
import {
  clearScores as clearSavedScores,
  loadDifficulty,
  loadName,
  loadScores,
  persistDifficulty,
  persistName,
  persistScore,
  type ScoreEntry,
} from "./game/scores";
import { useSound } from "./game/useSound";
import { Board, PieceMark, type Burst, type Floater } from "./components/Board";
import { IntroScreen } from "./components/IntroScreen";
import { StartScreen } from "./components/StartScreen";
import { SettingsModal, type BoardTheme, type GraphicsQuality } from "./components/SettingsModal";
import {
  LegendsCard,
  MoveLogCard,
  RunPanel,
  ScoreStrip,
  Seat,
  type MoveLogEntry,
} from "./components/GamePanels";
import {
  GameOverModal,
  HowToModal,
  PauseModal,
  PromotionModal,
} from "./components/Modals";
import {
  HelpIcon,
  HintIcon,
  HomeIcon,
  PauseIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
  SettingsIcon,
  TrophyIcon,
} from "./components/Icons";
import { cn } from "./utils/cn";

type Phase = "menu" | "playing" | "paused" | "over";
type GameMode = "arcade" | "local" | "online";
type RoomStatus = "idle" | "creating" | "waiting" | "connecting" | "connected" | "error";
type ResultKind = "mate" | "time" | "resign" | "loss" | "draw";

interface Banner {
  id: number;
  label: string;
  sub: string;
  tone: "acid" | "clay";
}

const CAPTURE_PALETTES: Record<PieceType, string[]> = {
  p: ["#e6ddc5", "#d9fc6d", "#879676"],
  n: ["#e6ddc5", "#ef8150", "#d9fc6d"],
  b: ["#f1eada", "#d9fc6d", "#97a48b"],
  r: ["#f1eada", "#ef8150", "#879676"],
  q: ["#d9fc6d", "#ef8150", "#f1eada", "#eafeb4"],
  k: ["#d9fc6d", "#ef8150", "#f1eada"],
};

export default function App() {
  const [phase, setPhase] = useState<Phase>("menu");
  const [introOpen, setIntroOpen] = useState(true);
  const [gameMode, setGameMode] = useState<GameMode>("arcade");
  const [matchColor, setMatchColor] = useState<Color>("w");
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("idle");
  const [roomCode, setRoomCode] = useState("");
  const [roomError, setRoomError] = useState("");
  const [game, setGame] = useState<GameState | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadDifficulty());
  const [playerName, setPlayerName] = useState<string>(() => loadName());
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const [lastEntryId, setLastEntryId] = useState<string | null>(null);

  const [timeLeft, setTimeLeft] = useState(RUN_SECONDS);
  const [score, setScore] = useState(0);
  const [lastGain, setLastGain] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [streakLeft, setStreakLeft] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [capturesCount, setCapturesCount] = useState(0);
  const [checksCount, setChecksCount] = useState(0);
  const [movesPlayed, setMovesPlayed] = useState(0);
  const [capturedByPlayer, setCapturedByPlayer] = useState<PieceType[]>([]);
  const [capturedByAI, setCapturedByAI] = useState<PieceType[]>([]);
  const [moveLog, setMoveLog] = useState<MoveLogEntry[]>([]);
  const [runName, setRunName] = useState("A Troca");
  const [runSeed, setRunSeed] = useState(0);
  const [runNonce, setRunNonce] = useState(0);
  const [hint, setHint] = useState<Move | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: number;
    to: number;
  } | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [shake, setShake] = useState<{ id: number; kind: "light" | "heavy" } | null>(
    null
  );
  const [banner, setBanner] = useState<Banner | null>(null);
  const [result, setResult] = useState<ResultKind | null>(null);
  const [howToOpen, setHowToOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>(() => {
    try {
      const saved = localStorage.getItem("xadrez-theme");
      return saved === "selva" || saved === "gelo" || saved === "vulcao" ? saved : "classico";
    } catch { return "classico"; }
  });
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const saved = localStorage.getItem("xadrez-graphics");
      return saved === "economico" || saved === "alto" ? saved : "equilibrado";
    } catch { return "equilibrado"; }
  });

  const { play, toggleMuted, muted } = useSound();

  useEffect(() => {
    document.documentElement.dataset.theme = boardTheme;
    document.documentElement.dataset.graphics = graphicsQuality;
    try {
      localStorage.setItem("xadrez-theme", boardTheme);
      localStorage.setItem("xadrez-graphics", graphicsQuality);
    } catch { /* Settings stay available for this session if storage is blocked. */ }
  }, [boardTheme, graphicsQuality]);
  const fxId = useRef(0);
  const timers = useRef<number[]>([]);
  const recorded = useRef(false);
  const rulesAutoPause = useRef(false);
  const stateRef = useRef<GameState | null>(game);
  const phaseRef = useRef<Phase>(phase);
  const streakRef = useRef(streak);
  const timeRef = useRef(timeLeft);
  const peerRef = useRef<Peer | null>(null);
  const connectionRef = useRef<DataConnection | null>(null);
  const matchMoveRef = useRef<(move: { from: number; to: number; promotion?: PieceType }) => void>(() => {});

  stateRef.current = game;
  phaseRef.current = phase;
  streakRef.current = streak;
  timeRef.current = timeLeft;

  const schedule = useCallback((callback: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      callback();
      timers.current = timers.current.filter((timer) => timer !== id);
    }, ms);
    timers.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  useEffect(() => persistName(playerName), [playerName]);
  useEffect(() => persistDifficulty(difficulty), [difficulty]);

  const showBanner = useCallback(
    (label: string, sub: string, tone: "acid" | "clay") => {
      const id = fxId.current++;
      setBanner({ id, label, sub, tone });
      schedule(() => {
        setBanner((current) => (current?.id === id ? null : current));
      }, 1650);
    },
    [schedule]
  );

  const triggerShake = useCallback(
    (kind: "light" | "heavy") => {
      const id = fxId.current++;
      setShake(null);
      requestAnimationFrame(() => setShake({ id, kind }));
      schedule(() => {
        setShake((current) => (current?.id === id ? null : current));
      }, 500);
    },
    [schedule]
  );

  const spawnBurst = useCallback(
    (square: number, piece: PieceType) => {
      const id = fxId.current++;
      setBursts((current) => [
        ...current.slice(-2),
        { id, square, palette: CAPTURE_PALETTES[piece] },
      ]);
      schedule(() => {
        setBursts((current) => current.filter((burst) => burst.id !== id));
      }, 680);
    },
    [schedule]
  );

  const spawnFloater = useCallback(
    (square: number, text: string, tone: "acid" | "clay" | "bone") => {
      const id = fxId.current++;
      setFloaters((current) => [...current.slice(-3), { id, square, text, tone }]);
      schedule(() => {
        setFloaters((current) => current.filter((floater) => floater.id !== id));
      }, 950);
    },
    [schedule]
  );

  const appendMove = useCallback((notation: string, color: Color) => {
    setMoveLog((current) => {
      if (color === "w") {
        return [
          ...current,
          { number: current.length + 1, white: notation, black: "" },
        ];
      }
      if (current.length === 0) {
        return [{ number: 1, white: "—", black: notation }];
      }
      const last = current[current.length - 1];
      if (last.black) {
        return [
          ...current,
          { number: current.length + 1, white: "—", black: notation },
        ];
      }
      return [...current.slice(0, -1), { ...last, black: notation }];
    });
  }, []);

  const endRun = useCallback(
    (kind: ResultKind) => {
      if (phaseRef.current !== "playing" && phaseRef.current !== "paused") return;
      phaseRef.current = "over";
      setResult(kind);
      setPhase("over");
      setPendingPromotion(null);
      setHint(null);
      play(kind === "mate" ? "win" : kind === "loss" || kind === "time" ? "lose" : "pause");
    },
    [play]
  );

  const startRun = useCallback(() => {
    connectionRef.current?.close();
    connectionRef.current = null;
    peerRef.current?.destroy();
    peerRef.current = null;
    setRoomStatus("idle");
    setRoomCode("");
    const skirmish = generateSkirmish();
    setGameMode("arcade");
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setGame(skirmish.state);
    stateRef.current = skirmish.state;
    setRunName(skirmish.name);
    setRunSeed(skirmish.seed);
    setRunNonce((value) => value + 1);
    setTimeLeft(RUN_SECONDS);
    timeRef.current = RUN_SECONDS;
    setScore(0);
    setLastGain(null);
    setStreak(0);
    streakRef.current = 0;
    setBestStreak(0);
    setStreakLeft(0);
    setHintsLeft(MAX_HINTS);
    setCapturesCount(0);
    setChecksCount(0);
    setMovesPlayed(0);
    setCapturedByPlayer([]);
    setCapturedByAI([]);
    setMoveLog([]);
    setHint(null);
    setPendingPromotion(null);
    setBursts([]);
    setFloaters([]);
    setShake(null);
    setBanner(null);
    setResult(null);
    setLastEntryId(null);
    setHowToOpen(false);
    recorded.current = false;
    phaseRef.current = "playing";
    setPhase("playing");
    play("start");

    const openingCapture = generateLegalMoves(skirmish.state)
      .filter((move) => move.captured)
      .sort(
        (a, b) =>
          (CAPTURE_SCORE[b.captured as PieceType] ?? 0) -
          (CAPTURE_SCORE[a.captured as PieceType] ?? 0)
      )[0];
    if (openingCapture) {
      setHint(openingCapture);
      schedule(() => setHint((current) => (current === openingCapture ? null : current)), 4600);
      schedule(
        () =>
          showBanner(
            "CAPTURAS LIVRES",
            "Os pontos vermelhos indicam peças que você pode capturar",
            "acid"
          ),
        420
      );
    }
  }, [play, schedule, showBanner]);

  const startClassicMatch = useCallback((initial: GameState, mode: "local" | "online", color: Color) => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setGame(initial);
    stateRef.current = initial;
    setGameMode(mode);
    setMatchColor(color);
    setRunName(mode === "local" ? "Amigos · 1v1 local" : `Sala ${roomCode}`);
    setRunSeed(0);
    setRunNonce((value) => value + 1);
    setTimeLeft(RUN_SECONDS);
    timeRef.current = RUN_SECONDS;
    setScore(0);
    setLastGain(null);
    setStreak(0);
    streakRef.current = 0;
    setBestStreak(0);
    setStreakLeft(0);
    setHintsLeft(0);
    setCapturesCount(0);
    setChecksCount(0);
    setMovesPlayed(0);
    setCapturedByPlayer([]);
    setCapturedByAI([]);
    setMoveLog([]);
    setHint(null);
    setPendingPromotion(null);
    setBursts([]);
    setFloaters([]);
    setShake(null);
    setBanner(null);
    setResult(null);
    setLastEntryId(null);
    setHowToOpen(false);
    recorded.current = true;
    phaseRef.current = "playing";
    setPhase("playing");
    play("start");
  }, [play, roomCode]);

  const closeRoom = useCallback(() => {
    connectionRef.current?.close();
    connectionRef.current = null;
    peerRef.current?.destroy();
    peerRef.current = null;
    setRoomStatus("idle");
    setRoomCode("");
    setRoomError("");
  }, []);

  const startLocalMatch = useCallback(() => {
    closeRoom();
    startClassicMatch(createInitialState(), "local", "w");
  }, [closeRoom, startClassicMatch]);

  const attachRoomConnection = useCallback((connection: DataConnection, color: Color) => {
    connectionRef.current = connection;
    connection.on("open", () => {
      setRoomStatus("connected");
      if (color === "w") {
        const initial = createInitialState();
        connection.send({ type: "start", state: initial });
        startClassicMatch(initial, "online", "w");
      }
    });
    connection.on("data", (data) => {
      if (!data || typeof data !== "object") return;
      const message = data as { type?: string; state?: GameState; move?: { from: number; to: number; promotion?: PieceType } };
      if (message.type === "start" && color === "b" && message.state) {
        startClassicMatch(message.state, "online", "b");
      } else if (message.type === "move" && message.move) {
        matchMoveRef.current(message.move);
      }
    });
    connection.on("close", () => {
      setRoomStatus("error");
      setRoomError("A conexão com a sala foi encerrada.");
    });
    connection.on("error", () => {
      setRoomStatus("error");
      setRoomError("Não foi possível conectar. Confira o código e tente novamente.");
    });
  }, [startClassicMatch]);

  const createRoom = useCallback(() => {
    closeRoom();
    setRoomStatus("creating");
    setRoomError("");
    const code = Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
    setRoomCode(code);
    const peer = new Peer(code);
    peerRef.current = peer;
    peer.on("open", () => setRoomStatus("waiting"));
    peer.on("connection", (connection) => attachRoomConnection(connection, "w"));
    peer.on("error", (error) => {
      setRoomStatus("error");
      setRoomError(error.type === "unavailable-id" ? "Esse código já está em uso. Crie outra sala." : "Não foi possível criar a sala. Verifique sua conexão.");
    });
  }, [attachRoomConnection, closeRoom]);

  const joinRoom = useCallback((rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (code.length < 6) {
      setRoomStatus("error");
      setRoomError("O código da sala precisa ter pelo menos 6 caracteres.");
      return;
    }
    closeRoom();
    setRoomCode(code);
    setRoomError("");
    setRoomStatus("connecting");
    const peer = new Peer();
    peerRef.current = peer;
    peer.on("open", () => attachRoomConnection(peer.connect(code, { reliable: true }), "b"));
    peer.on("error", () => {
      setRoomStatus("error");
      setRoomError("Sala não encontrada ou conexão indisponível. Confira o código.");
    });
  }, [attachRoomConnection, closeRoom]);

  const cancelRoom = useCallback(() => closeRoom(), [closeRoom]);
  const copyRoomCode = useCallback(() => {
    if (roomCode) void navigator.clipboard?.writeText(roomCode);
  }, [roomCode]);

  const goMenu = useCallback(() => {
    closeRoom();
    phaseRef.current = "menu";
    setPhase("menu");
    setPendingPromotion(null);
    setHint(null);
    setHowToOpen(false);
    setGame(null);
    stateRef.current = null;
  }, [closeRoom]);

  const openRules = useCallback(() => {
    if (phaseRef.current === "playing") {
      rulesAutoPause.current = true;
      setPhase("paused");
    }
    setHowToOpen(true);
  }, []);

  const closeRules = useCallback(() => {
    setHowToOpen(false);
    if (rulesAutoPause.current) {
      rulesAutoPause.current = false;
      setPhase("playing");
    }
  }, []);

  const togglePause = useCallback(() => {
    if (phase === "playing") {
      setPhase("paused");
      play("pause");
    } else if (phase === "paused") {
      setPhase("playing");
      play("resume");
    }
  }, [phase, play]);

  const legalForPlayer = useMemo(
    () => (game && game.turn === "w" ? generateLegalMoves(game) : []),
    [game]
  );
  const capturesAvailable = useMemo(
    () =>
      game?.turn === "w"
        ? legalForPlayer.filter((move) => move.captured).length
        : 0,
    [game, legalForPlayer]
  );
  const balance = useMemo(
    () => (game ? materialBalance(game.board, "w") : 0),
    [game]
  );

  const handleSelect = useCallback(() => play("select"), [play]);

  const handleHint = useCallback(() => {
    if (phaseRef.current !== "playing" || game?.turn !== "w") return;
    if (hintsLeft <= 0) return;
    const moves = generateLegalMoves(game);
    const sorted = [...moves].sort((a, b) => {
      const valueA = a.captured ? CAPTURE_SCORE[a.captured] : 0;
      const valueB = b.captured ? CAPTURE_SCORE[b.captured] : 0;
      return valueB - valueA;
    });
    const move = sorted[0];
    if (!move) return;
    setHintsLeft((value) => value - 1);
    setHint(move);
    play("select");
    schedule(() => setHint(null), 3400);
  }, [game, hintsLeft, play, schedule]);

  const commitPlayerMove = useCallback(
    (move: Move, current: GameState) => {
      const next = applyMove(current, move);
      const outcome = getOutcome(next);
      const isCheck = inCheck(next, next.turn);
      const scoring = scoreForMove(
        move.captured,
        isCheck,
        streakRef.current,
        difficulty
      );
      const newStreak = streakRef.current + scoring.streakGain;
      if (scoring.streakGain > 0) {
        streakRef.current = newStreak;
        setStreak(newStreak);
        setBestStreak((value) => Math.max(value, newStreak));
        setStreakLeft(STREAK_WINDOW);
      }

      let notation = notationFor(move, next);
      if (outcome.over && outcome.kind === "checkmate") {
        notation = notation.replace(/\+$/, "#");
      }
      appendMove(notation, "w");
      setGame(next);
      stateRef.current = next;
      setMovesPlayed((value) => value + 1);
      setHint(null);

      if (move.captured) {
        setCapturesCount((value) => value + 1);
        setCapturedByPlayer((value) => [...value, move.captured as PieceType]);
        spawnBurst(move.to, move.captured);
        triggerShake(move.captured === "q" || move.captured === "r" ? "heavy" : "light");
      }
      if (isCheck) {
        setChecksCount((value) => value + 1);
      }

      if (scoring.points > 0) {
        setScore((value) => value + scoring.points);
        setLastGain(scoring.points);
        spawnFloater(
          move.to,
          `+${scoring.points.toLocaleString("en-US")}`,
          isCheck ? "clay" : "acid"
        );
      } else {
        setLastGain(null);
      }

      if (isCheck) {
        play("check");
        triggerShake(outcome.over ? "heavy" : "light");
        showBanner(
          outcome.over && outcome.kind === "checkmate" ? "XEQUE-MATE" : "XEQUE",
          outcome.over ? "A máquina não tem resposta." : `+${scoring.points} · sequência de ${newStreak}`,
          "acid"
        );
      } else if (move.captured === "q") {
        play("capture");
        showBanner("DAMA CAPTURADA", `+${scoring.points} · mantenha a sequência`, "acid");
      } else if (move.captured === "r") {
        play("capture");
        showBanner("TORRE CAPTURADA", `+${scoring.points} · boa jogada`, "acid");
      } else if (move.captured) {
        play("capture");
      } else {
        play("move");
      }

      if (outcome.over) {
        if (outcome.kind === "checkmate" && outcome.winner === "w") {
          const bonus = 2000 + Math.round(timeRef.current) * 15;
          setScore((value) => value + bonus);
          setLastGain(bonus);
          triggerShake("heavy");
          endRun("mate");
        } else if (outcome.kind === "checkmate") {
          endRun("loss");
        } else {
          endRun("draw");
        }
      }
    },
    [
      appendMove,
      difficulty,
      endRun,
      play,
      showBanner,
      spawnBurst,
      spawnFloater,
      triggerShake,
    ]
  );

  const commitMatchMove = useCallback((move: Move, current: GameState, sendOnline = true) => {
    const next = applyMove(current, move);
    const outcome = getOutcome(next);
    const notation = notationFor(move, next).replace(/\+$/, outcome.over && outcome.kind === "checkmate" ? "#" : "");
    appendMove(notation, move.color);
    setGame(next);
    stateRef.current = next;
    setMovesPlayed((value) => value + 1);
    if (move.captured) {
      if (move.color === "w") setCapturedByPlayer((value) => [...value, move.captured as PieceType]);
      else setCapturedByAI((value) => [...value, move.captured as PieceType]);
      spawnBurst(move.to, move.captured);
      play("capture");
    } else play("move");
    if (inCheck(next, next.turn)) {
      play("check");
      showBanner("XEQUE", "O rei está sob ataque", "clay");
    }
    if (sendOnline && gameMode === "online") {
      connectionRef.current?.send({ type: "move", move: { from: move.from, to: move.to, promotion: move.promotion } });
    }
    if (outcome.over) {
      const kind: ResultKind = outcome.kind === "checkmate" ? (outcome.winner === "w" ? "mate" : "loss") : "draw";
      endRun(kind);
      showBanner(outcome.kind === "checkmate" ? "XEQUE-MATE" : "EMPATE", outcome.kind === "checkmate" ? `Vitória das ${outcome.winner === "w" ? "brancas" : "pretas"}` : "Partida encerrada", "acid");
    }
  }, [appendMove, endRun, gameMode, play, showBanner, spawnBurst]);

  const applyOnlineMove = useCallback((remote: { from: number; to: number; promotion?: PieceType }) => {
    const current = stateRef.current;
    if (!current || phaseRef.current !== "playing" || current.turn === matchColor) return;
    const move = generateLegalMoves(current).find((candidate) => candidate.from === remote.from && candidate.to === remote.to && (!candidate.promotion || candidate.promotion === remote.promotion));
    if (move) commitMatchMove(move, current, false);
  }, [commitMatchMove, matchColor]);
  matchMoveRef.current = applyOnlineMove;

  const handleMove = useCallback(
    (from: number, to: number) => {
      if (phaseRef.current !== "playing" || pendingPromotion) return;
      const current = stateRef.current;
      if (!current) return;
      if (gameMode !== "arcade") {
        if (gameMode === "online" && current.turn !== matchColor) return;
        const matchCandidates = generateLegalMoves(current).filter((move) => move.from === from && move.to === to);
        if (matchCandidates.length === 0) return;
        if (matchCandidates.some((move) => move.promotion)) {
          setPendingPromotion({ from, to });
          return;
        }
        commitMatchMove(matchCandidates[0], current);
        return;
      }
      if (current.turn !== "w") return;
      const candidates = generateLegalMoves(current).filter(
        (move) => move.from === from && move.to === to
      );
      if (candidates.length === 0) return;
      if (candidates.some((move) => move.promotion)) {
        setPendingPromotion({ from, to });
        return;
      }
      commitPlayerMove(candidates[0], current);
    },
    [commitMatchMove, commitPlayerMove, gameMode, matchColor, pendingPromotion]
  );

  const handlePromotion = useCallback(
    (type: PieceType) => {
      if (!pendingPromotion) return;
      const current = stateRef.current;
      if (!current) return;
      const move = generateLegalMoves(current).find(
        (candidate) =>
          candidate.from === pendingPromotion.from &&
          candidate.to === pendingPromotion.to &&
          candidate.promotion === type
      );
      setPendingPromotion(null);
      if (move) {
        if (gameMode === "arcade") commitPlayerMove(move, current);
        else commitMatchMove(move, current);
      }
    },
    [commitMatchMove, commitPlayerMove, gameMode, pendingPromotion]
  );

  useEffect(() => {
    if (phase !== "playing" || gameMode !== "arcade") return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => Math.max(0, Math.round((value - 0.1) * 10) / 10));
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, gameMode]);

  useEffect(() => {
    if (phase !== "playing" || gameMode !== "arcade") return;
    const timer = window.setInterval(() => {
      setStreakLeft((value) => Math.max(0, Math.round((value - 0.1) * 10) / 10));
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, gameMode]);

  useEffect(() => {
    if (streakLeft <= 0 && streak !== 0) setStreak(0);
  }, [streakLeft, streak]);

  useEffect(() => {
    if (gameMode === "arcade" && phase === "playing" && timeLeft <= 0) endRun("time");
  }, [timeLeft, phase, endRun, gameMode]);

  useEffect(() => {
    if (gameMode !== "arcade" || phase !== "playing" || !game || game.turn !== "b" || pendingPromotion) return;
    let cancelled = false;
    const delay = 360 + Math.random() * 380;
    const timer = window.setTimeout(() => {
      if (cancelled || phaseRef.current !== "playing") return;
      const move = chooseAIMove(game, difficulty);
      if (cancelled || phaseRef.current !== "playing") return;
      if (!move) {
        const outcome = getOutcome(game);
        if (outcome.over) {
          endRun(
            outcome.kind === "checkmate"
              ? outcome.winner === "b"
                ? "loss"
                : "mate"
              : "draw"
          );
        }
        return;
      }
      const next = applyMove(game, move);
      const outcome = getOutcome(next);
      const isCheck = inCheck(next, next.turn);
      let notation = notationFor(move, next);
      if (outcome.over && outcome.kind === "checkmate") {
        notation = notation.replace(/\+$/, "#");
      }
      appendMove(notation, "b");
      setGame(next);
      stateRef.current = next;
      setMovesPlayed((value) => value + 1);
      if (move.captured) {
        setCapturedByAI((value) => [...value, move.captured as PieceType]);
        spawnBurst(move.to, move.captured);
        triggerShake(move.captured === "q" || move.captured === "r" ? "heavy" : "light");
        play("capture");
      } else {
        play("move");
      }
      if (isCheck) {
        play("check");
        triggerShake("light");
      showBanner("XEQUE", "Seu rei está sob ataque", "clay");
      }

      if (outcome.over) {
        if (outcome.kind === "checkmate") {
          endRun(outcome.winner === "b" ? "loss" : "mate");
        } else {
          endRun("draw");
        }
      }
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    game,
    gameMode,
    phase,
    difficulty,
    pendingPromotion,
    appendMove,
    endRun,
    play,
    showBanner,
    spawnBurst,
    triggerShake,
  ]);

  useEffect(() => {
    if (phase !== "over" || recorded.current || !result || gameMode !== "arcade") return;
    recorded.current = true;
    if (score <= 0) {
      setLastEntryId(null);
      return;
    }
    const entry: ScoreEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: (playerName.trim() || "ACE").toUpperCase(),
      score,
      difficulty,
      result,
      captures: capturesCount,
      checks: checksCount,
      bestStreak: Math.max(bestStreak, streak),
      date: Date.now(),
    };
    const next = persistScore(entry);
    setScores(next);
    setLastEntryId(entry.id);
  }, [
    phase,
    gameMode,
    result,
    playerName,
    score,
    difficulty,
    capturesCount,
    checksCount,
    bestStreak,
    streak,
  ]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (introOpen) {
        if (event.key === "Enter") {
          event.preventDefault();
          setIntroOpen(false);
        }
        return;
      }
      if (howToOpen) return;
      if (pendingPromotion) return;
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (typing) return;
      const key = event.key;

      if (key === "Escape") {
        if (phase === "playing") {
          event.preventDefault();
          setPhase("paused");
          play("pause");
        } else if (phase === "paused") {
          event.preventDefault();
          setPhase("playing");
          play("resume");
        } else if (phase === "over") {
          event.preventDefault();
          goMenu();
        }
        return;
      }

      if (phase === "playing") {
        if (key === "p" || key === "P") {
          event.preventDefault();
          setPhase("paused");
          play("pause");
        } else if ((key === "h" || key === "H") && !typing) {
          event.preventDefault();
          handleHint();
        }
        return;
      }

      if (phase === "paused") {
        if (key === "r" || key === "R") {
          event.preventDefault();
          startRun();
        } else if (key === "q" || key === "Q") {
          event.preventDefault();
          goMenu();
        }
        return;
      }

      if (phase === "over") {
        if (key === "r" || key === "R" || key === "Enter") {
          event.preventDefault();
          startRun();
        } else if (key === "m" || key === "M") {
          event.preventDefault();
          goMenu();
        }
        return;
      }

      if (phase === "menu" && key === "Enter") {
        event.preventDefault();
        startRun();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    phase,
    introOpen,
    howToOpen,
    pendingPromotion,
    handleHint,
    startRun,
    goMenu,
    play,
  ]);

  const best = scores[0]?.score ?? 0;
  const inGame = phase !== "menu";

  return (
    <div className="app-atmosphere relative flex min-h-screen flex-col">
      <div className="noise-overlay" aria-hidden="true" />

      {introOpen ? (
        <IntroScreen onContinue={() => setIntroOpen(false)} />
      ) : (
        <>
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-void/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-[1320px] items-center justify-between px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-acid shadow-[0_6px_18px_-8px_rgba(217,252,109,0.8)]">
              <PieceMark
                type="n"
                color="b"
                className="relative -mt-0.5 text-[23px] leading-none text-[#141b0d]"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[19px] font-bold leading-none tracking-[-0.04em] text-bone sm:text-xl">
                XADREZ<span className="text-acid">.</span>
              </span>
              <span className="label hidden text-[8px] text-sage/45 sm:inline">
                Arcade chess
              </span>
            </div>
            {inGame && (
              <span
                className={cn(
                  "label ml-1 hidden rounded border px-2 py-1 text-[8px] sm:inline-flex",
                  phase === "playing"
                    ? "border-acid/25 bg-acid/[0.08] text-acid"
                    : phase === "over"
                      ? "border-clay/25 bg-clay/[0.08] text-clay"
                      : "border-white/10 text-sage/55"
                )}
              >
                {phase === "playing"
                  ? "Partida em andamento"
                  : phase === "paused"
                    ? "Pausada"
                    : "Partida encerrada"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Abrir configurações"
              title="Configurações"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-sage/70 transition hover:border-acid/35 hover:bg-acid/[0.06] hover:text-acid sm:px-3"
            >
              <SettingsIcon className="h-4 w-4" />
              <span className="label hidden text-[8px] sm:inline">Configurações</span>
            </button>
            {inGame && (
              <button
                onClick={goMenu}
                aria-label="Voltar ao início"
                title="Voltar ao início"
                className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-sage/70 transition hover:border-acid/35 hover:bg-acid/[0.06] hover:text-acid sm:px-3"
              >
                <HomeIcon className="h-4 w-4" />
                <span className="label text-[8px]">Início</span>
              </button>
            )}
            {!inGame && best > 0 && (
              <div className="mr-1 hidden items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 md:flex">
                <TrophyIcon className="h-3.5 w-3.5 text-acid/80" />
                <span className="label text-[8px] text-sage/50">Recorde</span>
                <span className="mono text-[10px] font-semibold text-bone/80">
                  {best.toLocaleString("en-US")}
                </span>
              </div>
            )}
            <button
              onClick={openRules}
              aria-label="Como jogar"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-sage/60 transition hover:border-white/25 hover:text-bone"
            >
              <HelpIcon className="h-4 w-4" />
              <span className="label hidden text-[8px] sm:inline">Regras</span>
            </button>
            <button
              onClick={toggleMuted}
              aria-label={muted ? "Ativar som" : "Silenciar som"}
              aria-pressed={muted}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-sage/60 transition hover:border-white/25 hover:text-bone"
            >
              {muted ? (
                <SoundOffIcon className="h-4 w-4" />
              ) : (
                <SoundOnIcon className="h-4 w-4" />
              )}
            </button>
            {(phase === "playing" || phase === "paused") && gameMode !== "online" && (
              <button
                onClick={togglePause}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-lg border px-2.5 transition sm:px-3",
                  phase === "paused"
                    ? "border-acid/40 bg-acid/10 text-acid"
                    : "border-white/12 text-bone/75 hover:border-white/30 hover:bg-white/5"
                )}
              >
                {phase === "paused" ? (
                  <PlayIcon className="h-3.5 w-3.5" />
                ) : (
                  <PauseIcon className="h-3.5 w-3.5" />
                )}
                <span className="label hidden text-[8px] sm:inline">
                  {phase === "paused" ? "Continuar" : "Pausar"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {phase === "menu" && (
          <StartScreen
            difficulty={difficulty}
            onDifficulty={setDifficulty}
            playerName={playerName}
            onPlayerName={setPlayerName}
            scores={scores}
            onStart={startRun}
            onLocalMatch={startLocalMatch}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            roomStatus={roomStatus}
            roomCode={roomCode}
            roomError={roomError}
            onCancelRoom={cancelRoom}
            onCopyRoomCode={copyRoomCode}
            onHowTo={openRules}
            onClearScores={() => {
              clearSavedScores();
              setScores([]);
              setLastEntryId(null);
            }}
          />
        )}

        {inGame && game && (
          <div className="mx-auto w-full max-w-[1080px] px-2.5 pb-6 pt-3 sm:px-6 sm:pt-4">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_304px] lg:items-start lg:gap-4">
              <section className="game-column mx-auto min-w-0">
                {gameMode === "arcade" ? <ScoreStrip
                  timeLeft={timeLeft}
                  score={score}
                  streak={streak}
                  streakLeft={streakLeft}
                  lastGain={lastGain}
                  difficulty={difficulty}
                  runId={String(runSeed).slice(-3)}
                /> : <div className="mb-2 flex items-center justify-between rounded-xl border border-acid/20 bg-acid/[0.06] px-4 py-3">
                  <span className="label text-acid">PARTIDA 1V1 · {gameMode === "online" ? `SALA ${roomCode}` : "NO MESMO APARELHO"}</span>
                  <span className="text-xs text-bone/70">{game?.turn === "w" ? "Brancas jogam" : "Pretas jogam"}</span>
                </div>}

                <div className="mt-2.5 rounded-2xl border border-white/8 bg-coal/60 p-2 sm:mt-3 sm:p-3">
                  <Seat
                    side="opponent"
                    name={gameMode === "arcade" ? "A Máquina" : gameMode === "online" ? (matchColor === "w" ? "Amigo · Pretas" : "Você · Pretas") : "Jogador 2 · Pretas"}
                    captured={capturedByAI}
                    thinking={phase === "playing" && gameMode === "arcade" && game.turn === "b"}
                    advantage={Math.max(0, -balance)}
                    difficulty={difficulty}
                  />

                  <div className="relative">
                    <Board
                      key={`${runNonce}-${runSeed}`}
                      state={game}
                      orientation={gameMode === "online" ? matchColor : "w"}
                      canMove={
                        phase === "playing" &&
                        (gameMode === "local" || (gameMode === "online" ? game.turn === matchColor : game.turn === "w")) &&
                        !pendingPromotion
                      }
                      hint={hint}
                      bursts={bursts}
                      floaters={floaters}
                      shake={shake}
                      onMove={handleMove}
                      onSelect={handleSelect}
                    />
                    {banner && (
                      <div
                        key={banner.id}
                        className="banner-pop pointer-events-none absolute left-1/2 top-[17%] z-20"
                      >
                        <div
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-center shadow-2xl backdrop-blur-sm",
                            banner.tone === "acid"
                              ? "border-acid/40 bg-[#192313]/95"
                              : "border-clay/40 bg-[#27150e]/95"
                          )}
                        >
                          <div
                            className={cn(
                              "mono text-[11px] font-bold tracking-[0.18em]",
                              banner.tone === "acid" ? "text-acid" : "text-clay"
                            )}
                          >
                            {banner.label}
                          </div>
                          <div className="label mt-0.5 text-[7px] text-bone/60">
                            {banner.sub}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <Seat
                    side="you"
                    name={gameMode === "arcade" ? (playerName.trim() || "ACE") : gameMode === "online" ? (matchColor === "w" ? "Você · Brancas" : "Amigo · Brancas") : "Jogador 1 · Brancas"}
                    captured={capturedByPlayer}
                    advantage={Math.max(0, balance)}
                    difficulty={difficulty}
                  />

                  {gameMode === "arcade" && <div className="mt-1 grid grid-cols-2 gap-2 lg:hidden">
                    <button
                      onClick={handleHint}
                      disabled={
                        hintsLeft <= 0 ||
                        phase !== "playing" ||
                        game.turn !== "w"
                      }
                      className="flex h-10 items-center justify-center gap-2 rounded-lg border border-acid/25 bg-acid/[0.07] text-xs font-medium text-acid transition disabled:opacity-40"
                    >
                      <HintIcon className="h-4 w-4" /> Dica
                      <span className="mono text-[9px] opacity-60">{hintsLeft}</span>
                    </button>
                    <button
                      onClick={togglePause}
                      className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 text-xs font-medium text-bone/70 transition hover:bg-white/5"
                    >
                      <PauseIcon className="h-3.5 w-3.5" /> Pausar
                    </button>
                  </div>}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 px-1">
                  <span className="label truncate text-[7px] text-sage/40">
                    {gameMode === "arcade" ? `${runName} · ${capturesAvailable} captura${capturesAvailable === 1 ? "" : "s"} disponível${capturesAvailable === 1 ? "" : "is"}` : runName}
                  </span>
                  <span className="label shrink-0 text-[7px] text-sage/30">
                    {gameMode === "arcade" ? (game.turn === "w" ? "Sua vez" : "A máquina está pensando") : game.turn === "w" ? "Vez das brancas" : "Vez das pretas"}
                  </span>
                </div>
              </section>

              <aside className="mx-auto flex w-full max-w-[640px] flex-col gap-2.5 lg:max-w-none">
                {gameMode === "arcade" && <div className="hidden lg:block">
                  <RunPanel
                    skirmishName={runName}
                    seed={String(runSeed)}
                    capturesAvailable={capturesAvailable}
                    hintsLeft={hintsLeft}
                    onHint={handleHint}
                    onPause={togglePause}
                  canMove={gameMode === "arcade" && phase === "playing" && game.turn === "w"}
                  />
                </div>}
                <MoveLogCard entries={moveLog} />
                <LegendsCard scores={scores} highlightId={lastEntryId} />
              </aside>
            </div>
          </div>
        )}
      </main>

      {phase === "menu" && (
        <footer className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-4 sm:px-6">
          <span className="label text-[8px] text-sage/30">
            Xadrez · partidas rápidas de três minutos
          </span>
          <span className="label text-[8px] text-sage/25">
            Recordes salvos neste aparelho · sem contas ou anúncios
          </span>
        </footer>
      )}
        </>
      )}

      <div className="sr-only" aria-live="polite">
        {phase === "playing"
              ? `Pontuação ${score}. ${
              game?.turn === "w" ? "Sua vez." : "A máquina está pensando."
            }`
          : phase === "over"
            ? `Partida encerrada. Pontuação final ${score}.`
            : ""}
      </div>

      {howToOpen && <HowToModal onClose={closeRules} />}
      {settingsOpen && (
        <SettingsModal
          theme={boardTheme}
          quality={graphicsQuality}
          onThemeChange={setBoardTheme}
          onQualityChange={setGraphicsQuality}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {!howToOpen && phase === "paused" && (
        <PauseModal
          score={score}
          timeLeft={timeLeft}
          onResume={togglePause}
          onRestart={startRun}
          onQuit={() => endRun("resign")}
          onHowTo={openRules}
        />
      )}

      {!howToOpen && phase === "over" && result && (
        <GameOverModal
          result={result}
          score={score}
          captures={capturesCount}
          checks={checksCount}
          bestStreak={Math.max(bestStreak, streak)}
          moves={movesPlayed}
          timeLeft={timeLeft}
          difficulty={difficulty}
          scores={scores}
          highlightId={lastEntryId}
          playerName={playerName || "ACE"}
          onRestart={startRun}
          onMenu={goMenu}
        />
      )}

      {pendingPromotion && game && (
        <PromotionModal
          color="w"
          onChoose={handlePromotion}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}
