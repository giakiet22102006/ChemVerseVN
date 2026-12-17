import { useState, useEffect, useRef, useCallback, type MutableRefObject } from "react";
import type {
  GameMode,
  PublicBattleQuestion,
  RoomPlayerSummary,
} from "./battle-questions";
import {
  fetchBattleRoomState,
  postBattleRoomAction,
  type BattleRoomPayload,
} from "./battle-room-api";

export type BattleGameState = "lobby" | "waiting-room" | "playing" | "gameover";

interface UseBattleRoomSyncOptions {
  gameMode: GameMode;
  setGameMode: (mode: GameMode) => void;
  gameState: BattleGameState;
  setGameState: (state: BattleGameState) => void;
  gameStateRef: MutableRefObject<BattleGameState>;
  activeStartedAtRef: MutableRefObject<number | null>;
  isAnswerRevealedRef: MutableRefObject<boolean>;
  playerHpRef: MutableRefObject<number>;
  botHpRef: MutableRefObject<number>;
  playerScoreRef: MutableRefObject<number>;
  botScoreRef: MutableRefObject<number>;
  comboStreakRef: MutableRefObject<number>;
  currentQIndexRef: MutableRefObject<number>;
  setPlayerHp: (hp: number) => void;
  setBotHp: (hp: number) => void;
  setPlayerScore: (score: number) => void;
  setBotScore: (score: number) => void;
  setComboStreak: (combo: number) => void;
  setCurrentQIndex: (index: number) => void;
  setTimeLeft: (seconds: number) => void;
  setPvpQuestion: (q: PublicBattleQuestion | null) => void;
  startMatch: (options?: {
    oppNameOverride?: string;
    startedAt?: number | null;
    initialQuestion?: PublicBattleQuestion | null;
    initialTimeLeft?: number;
  }) => void;
  endGame: (overrideStats?: { pHp: number; bHp: number; pScore: number; bScore: number }) => void;
}

export function resolveRoomPlayers(room: BattleRoomPayload, isHost: boolean) {
  const list = Object.values(room.players);
  const me = list.find((p) => (isHost ? p.id === room.hostId : p.id !== room.hostId));
  const opp = list.find((p) => (isHost ? p.id !== room.hostId : p.id === room.hostId));
  return { list, me, opp };
}

function computeRemainingSeconds(room: BattleRoomPayload): number | null {
  if (room.endsAt === null) return null;
  const remainingMs = Math.max(0, room.endsAt - room.serverNow);
  return Math.ceil(remainingMs / 1000);
}

function shouldStartFromRoomPoll(
  room: BattleRoomPayload,
  currentState: BattleGameState,
  activeStartedAt: number | null
): boolean {
  if (room.status !== "in-battle") return false;
  if (currentState === "waiting-room") return true;
  return (
    currentState === "gameover" &&
    room.startedAt !== null &&
    room.startedAt !== activeStartedAt
  );
}

export function useBattleRoomSync(opts: UseBattleRoomSyncOptions) {
  const {
    gameMode,
    setGameMode,
    gameState,
    setGameState,
    gameStateRef,
    activeStartedAtRef,
    isAnswerRevealedRef,
    playerHpRef,
    botHpRef,
    playerScoreRef,
    botScoreRef,
    comboStreakRef,
    currentQIndexRef,
    setPlayerHp,
    setBotHp,
    setPlayerScore,
    setBotScore,
    setComboStreak,
    setCurrentQIndex,
    setTimeLeft,
    setPvpQuestion,
    startMatch,
    endGame,
  } = opts;

  const [roomCode, setRoomCode] = useState<string>("");
  const [inputRoomCode, setInputRoomCode] = useState<string>("");
  const [isHost, setIsHost] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayerSummary[]>([]);
  const [opponent, setOpponent] = useState<RoomPlayerSummary | null>(null);

  const roomCodeRef = useRef(roomCode);
  const isHostRef = useRef(isHost);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  roomCodeRef.current = roomCode;
  isHostRef.current = isHost;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const r = new URLSearchParams(window.location.search).get("room");
      if (r) {
        setInputRoomCode(r.toUpperCase());
        setGameMode("pvp");
      }
    }
  }, [setGameMode]);

  const applyRoomSyncState = useCallback(
    (room: BattleRoomPayload, options?: { skipQuestionUpdate?: boolean }) => {
      const { list, me, opp } = resolveRoomPlayers(room, isHostRef.current);
      const isPlaying = gameStateRef.current === "playing";
      setRoomPlayers(list);

      if (opp) {
        setOpponent(opp);
        botHpRef.current = opp.hp;
        botScoreRef.current = opp.score;
        setBotHp(opp.hp);
        setBotScore(opp.score);
      }

      if (!isPlaying) return;

      if (me) {
        playerHpRef.current = me.hp;
        playerScoreRef.current = me.score;
        comboStreakRef.current = me.combo;
        setPlayerHp(me.hp);
        setPlayerScore(me.score);
        setComboStreak(me.combo);
      }

      const remaining = computeRemainingSeconds(room);
      if (remaining !== null) {
        setTimeLeft(remaining);
      }

      const canUpdateQuestion =
        !options?.skipQuestionUpdate && !isAnswerRevealedRef.current && room.currentQuestion;
      if (canUpdateQuestion && room.currentQuestion) {
        currentQIndexRef.current = room.currentQuestion.index;
        setCurrentQIndex(room.currentQuestion.index);
        setPvpQuestion(room.currentQuestion);
      }

      if (room.status === "finished") {
        endGame({
          pHp: me?.hp ?? playerHpRef.current,
          bHp: opp?.hp ?? botHpRef.current,
          pScore: me?.score ?? playerScoreRef.current,
          bScore: opp?.score ?? botScoreRef.current,
        });
      }
    },
    [
      botHpRef,
      botScoreRef,
      comboStreakRef,
      currentQIndexRef,
      endGame,
      gameStateRef,
      isAnswerRevealedRef,
      playerHpRef,
      playerScoreRef,
      setBotHp,
      setBotScore,
      setComboStreak,
      setCurrentQIndex,
      setPlayerHp,
      setPlayerScore,
      setPvpQuestion,
      setTimeLeft,
    ]
  );

  // PVP Heartbeat / Synchronization Polling
  useEffect(() => {
    if (gameMode !== "pvp" || !roomCode) return;
    if (gameState !== "waiting-room" && gameState !== "playing" && gameState !== "gameover") return;

    const controller = new AbortController();
    let inFlight = false;

    const interval = setInterval(async () => {
      if (inFlight || controller.signal.aborted) return;
      inFlight = true;
      try {
        if (gameStateRef.current === "waiting-room" || gameStateRef.current === "gameover") {
          const json = await fetchBattleRoomState(roomCode, controller.signal);
          if (controller.signal.aborted) return;
          if (json.ok && json.room) {
            setRoomError(null);
            const { list, opp } = resolveRoomPlayers(json.room, isHostRef.current);
            setRoomPlayers(list);
            if (opp) setOpponent(opp);

            if (shouldStartFromRoomPoll(json.room, gameStateRef.current, activeStartedAtRef.current)) {
              startMatch({
                oppNameOverride: opp?.name,
                startedAt: json.room.startedAt,
                initialQuestion: json.room.currentQuestion,
                initialTimeLeft: computeRemainingSeconds(json.room) ?? json.room.durationSeconds,
              });
            }
          }
        } else if (gameStateRef.current === "playing") {
          const json = await postBattleRoomAction(
            {
              action: "sync",
              code: roomCode,
            },
            controller.signal
          );
          if (controller.signal.aborted) return;
          if (json.ok && json.room) {
            setRoomError(null);
            applyRoomSyncState(json.room);
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setRoomError("Tạm gián đoạn đồng bộ phòng đấu, hệ thống đang tự kết nối lại...");
        }
      } finally {
        inFlight = false;
      }
    }, 1500);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [
    gameMode,
    roomCode,
    gameState,
    gameStateRef,
    activeStartedAtRef,
    startMatch,
    applyRoomSyncState,
  ]);

  const handleCreateRoom = async () => {
    setRoomError(null);
    try {
      const json = await postBattleRoomAction({ action: "create" });
      if (json.ok && json.room) {
        setRoomCode(json.room.code);
        setIsHost(true);
        setRoomPlayers(Object.values(json.room.players));
        setGameState("waiting-room");
      } else {
        setRoomError(json.error || "Không thể tạo phòng");
      }
    } catch {
      setRoomError("Lỗi kết nối máy chủ tạo phòng");
    }
  };

  const handleJoinRoom = async () => {
    const code = inputRoomCode.trim().toUpperCase();
    if (!code) {
      setRoomError("Vui lòng nhập mã phòng!");
      return;
    }
    setRoomError(null);
    try {
      const json = await postBattleRoomAction({ action: "join", code });
      if (json.ok && json.room) {
        const room = json.room;
        setRoomCode(room.code);
        setIsHost(false);
        const list = Object.values(room.players);
        setRoomPlayers(list);
        setOpponent(list.find((p) => p.id === room.hostId) ?? null);
        setGameState("waiting-room");
      } else {
        setRoomError(json.error || "Mã phòng không hợp lệ");
      }
    } catch {
      setRoomError("Lỗi kết nối khi vào phòng");
    }
  };

  const handleHostStart = async () => {
    try {
      const json = await postBattleRoomAction({ action: "start", code: roomCode });
      if (json.ok && json.room) {
        const room = json.room;
        const list = Object.values(room.players);
        const opp = list.find((p) => p.id !== room.hostId);
        if (opp) setOpponent(opp);
        startMatch({
          oppNameOverride: opp?.name,
          startedAt: room.startedAt,
          initialQuestion: room.currentQuestion,
          initialTimeLeft: computeRemainingSeconds(room) ?? room.durationSeconds,
        });
      } else {
        setRoomError(json.error || "Không thể bắt đầu trận");
      }
    } catch {
      setRoomError("Lỗi bắt đầu trận");
    }
  };

  const copyInviteLink = () => {
    if (typeof window !== "undefined" && roomCode) {
      const url = `${window.location.origin}/student/chembattle?room=${roomCode}`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedLink(false);
        copyTimerRef.current = null;
      }, 3000);
    }
  };

  const handlePvpTimeout = useCallback(
    async (onFallbackLog: (msg: string) => void) => {
      try {
        const json = await postBattleRoomAction({
          action: "timeout",
          code: roomCodeRef.current,
        });
        if (json.ok && json.room) {
          const { me, opp } = resolveRoomPlayers(json.room, isHostRef.current);
          const finalPHp = me?.hp ?? playerHpRef.current;
          const finalBHp = opp?.hp ?? botHpRef.current;
          const finalPScore = me?.score ?? playerScoreRef.current;
          const finalBScore = opp?.score ?? botScoreRef.current;
          setPlayerHp(finalPHp);
          setBotHp(finalBHp);
          setPlayerScore(finalPScore);
          setBotScore(finalBScore);
          endGame({ pHp: finalPHp, bHp: finalBHp, pScore: finalPScore, bScore: finalBScore });
          return;
        }
        if (json.code === "MATCH_NOT_EXPIRED" && typeof json.remainingMs === "number") {
          setTimeLeft(Math.max(1, Math.ceil(json.remainingMs / 1000)));
          return;
        }
      } catch {
        onFallbackLog("⚠️ Mất kết nối khi chốt điểm hết giờ, dùng trạng thái cục bộ.");
      }
      endGame();
    },
    [
      botHpRef,
      botScoreRef,
      endGame,
      playerHpRef,
      playerScoreRef,
      setBotHp,
      setBotScore,
      setPlayerHp,
      setPlayerScore,
      setTimeLeft,
    ]
  );

  return {
    roomCode,
    setRoomCode,
    roomCodeRef,
    inputRoomCode,
    setInputRoomCode,
    isHost,
    isHostRef,
    roomError,
    setRoomError,
    copiedLink,
    roomPlayers,
    opponent,
    applyRoomSyncState,
    handlePvpTimeout,
    handleCreateRoom,
    handleJoinRoom,
    handleHostStart,
    copyInviteLink,
  };
}
