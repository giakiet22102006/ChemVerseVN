import { useState, useEffect, useRef, useCallback, type MutableRefObject } from "react";
import type { GameMode, RoomPlayerSummary } from "./battle-questions";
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
  activeSeedRef: MutableRefObject<number>;
  playerHpRef: MutableRefObject<number>;
  botHpRef: MutableRefObject<number>;
  playerScoreRef: MutableRefObject<number>;
  botScoreRef: MutableRefObject<number>;
  comboStreakRef: MutableRefObject<number>;
  currentQIndexRef: MutableRefObject<number>;
  setPlayerHp: (hp: number) => void;
  setBotHp: (hp: number) => void;
  setBotScore: (score: number) => void;
  startMatch: (seedOverride?: number, oppNameOverride?: string) => void;
  endGame: (overrideStats?: { pHp: number; bHp: number; pScore: number; bScore: number }) => void;
}

export function resolveRoomPlayers(room: BattleRoomPayload, isHost: boolean) {
  const list = Object.values(room.players);
  const me = list.find((p) => (isHost ? p.id === room.hostId : p.id !== room.hostId));
  const opp = list.find((p) => (isHost ? p.id !== room.hostId : p.id === room.hostId));
  return { list, me, opp };
}

export function useBattleRoomSync(opts: UseBattleRoomSyncOptions) {
  const {
    gameMode,
    setGameMode,
    gameState,
    setGameState,
    gameStateRef,
    activeSeedRef,
    playerHpRef,
    botHpRef,
    playerScoreRef,
    botScoreRef,
    comboStreakRef,
    currentQIndexRef,
    setPlayerHp,
    setBotHp,
    setBotScore,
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
    (room: BattleRoomPayload) => {
      const { list, me, opp } = resolveRoomPlayers(room, isHostRef.current);
      setRoomPlayers(list);

      if (opp) {
        setOpponent(opp);
        botHpRef.current = opp.hp;
        botScoreRef.current = opp.score;
        setBotHp(opp.hp);
        setBotScore(opp.score);
      }

      if (me && gameStateRef.current === "playing") {
        playerHpRef.current = me.hp;
        setPlayerHp(me.hp);
      }

      if (room.status === "finished" && gameStateRef.current === "playing") {
        endGame({
          pHp: me?.hp ?? playerHpRef.current,
          bHp: opp?.hp ?? botHpRef.current,
          pScore: me?.score ?? playerScoreRef.current,
          bScore: opp?.score ?? botScoreRef.current,
        });
      }
    },
    [botHpRef, botScoreRef, endGame, gameStateRef, playerHpRef, playerScoreRef, setBotHp, setBotScore, setPlayerHp]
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

            if (
              json.room.status === "in-battle" &&
              (gameStateRef.current === "waiting-room" ||
                (gameStateRef.current === "gameover" && json.room.seed !== activeSeedRef.current))
            ) {
              startMatch(json.room.seed, opp?.name);
            }
          }
        } else if (gameStateRef.current === "playing") {
          const json = await postBattleRoomAction(
            {
              action: "sync",
              code: roomCode,
              score: playerScoreRef.current,
              combo: comboStreakRef.current,
              currentQIndex: currentQIndexRef.current,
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
    activeSeedRef,
    playerScoreRef,
    comboStreakRef,
    currentQIndexRef,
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
        startMatch(room.seed, opp?.name);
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
          score: playerScoreRef.current,
          combo: comboStreakRef.current,
          currentQIndex: currentQIndexRef.current,
        });
        if (json.ok && json.room) {
          const { me, opp } = resolveRoomPlayers(json.room, isHostRef.current);
          const finalPHp = me?.hp ?? playerHpRef.current;
          const finalBHp = opp?.hp ?? botHpRef.current;
          const finalPScore = me?.score ?? playerScoreRef.current;
          const finalBScore = opp?.score ?? botScoreRef.current;
          setPlayerHp(finalPHp);
          setBotHp(finalBHp);
          setBotScore(finalBScore);
          endGame({ pHp: finalPHp, bHp: finalBHp, pScore: finalPScore, bScore: finalBScore });
          return;
        }
      } catch {
        onFallbackLog("⚠️ Mất kết nối khi chốt điểm hết giờ, dùng trạng thái cục bộ.");
      }
      endGame();
    },
    [botHpRef, botScoreRef, comboStreakRef, currentQIndexRef, endGame, playerHpRef, playerScoreRef, setBotHp, setBotScore, setPlayerHp]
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
