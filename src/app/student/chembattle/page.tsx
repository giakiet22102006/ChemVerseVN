"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { addStudentXp, completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import {
  BATTLE_QUESTIONS,
  BOT_CONFIGS,
  didPlayerWin,
  type BotDifficulty,
  type ChemQuestion,
  type GameMode,
} from "./_data/battle-questions";
import { playBattleBeep, type BattleSoundType } from "./_data/battle-audio";
import { postBattleRoomAction } from "./_data/battle-room-api";
import {
  useBattleRoomSync,
  type BattleGameState,
} from "./_data/useBattleRoomSync";
import { BattleHeader } from "./_components/BattleHeader";
import { BattleLobby } from "./_components/BattleLobby";
import { BattleArena } from "./_components/BattleArena";
import { BattleGameOver } from "./_components/BattleGameOver";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildShuffledDeck(questions: ChemQuestion[], seed: number): ChemQuestion[] {
  const orderRng = mulberry32(seed || 1337);
  return shuffleWithRng(questions, orderRng).map((q, qPos) => {
    const optSeed = (seed ^ Math.imul(q.id + 17, 2654435761) ^ Math.imul(qPos + 3, 2246822519)) >>> 0;
    const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const shuffledOptions = shuffleWithRng(tagged, mulberry32(optSeed));
    const newCorrectIndex = shuffledOptions.findIndex((o) => o.isCorrect);
    return {
      ...q,
      options: shuffledOptions.map((o) => o.text),
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    };
  });
}

export default function ChemBattlePage() {
  const { user } = useSessionGuard();
  const userIdRef = useRef<string | undefined>(undefined);
  userIdRef.current = user?.id;

  useEffect(() => {
    if (user?.id) setActiveGamificationUser(user.id);
  }, [user?.id]);

  const [gameMode, setGameMode] = useState<GameMode>("bot");
  const [gameState, setGameState] = useState<BattleGameState>("lobby");
  const [difficulty, setDifficulty] = useState<BotDifficulty>("medium");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [matchDeck, setMatchDeck] = useState<ChemQuestion[]>(() => buildShuffledDeck(BATTLE_QUESTIONS, 2025));
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [playerHp, setPlayerHp] = useState(100);
  const [botHp, setBotHp] = useState(100);
  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [battleLogs, setBattleLogs] = useState<string[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const [didWinMatch, setDidWinMatch] = useState(false);

  // Live refs to avoid stale closures in timers/intervals
  const playerHpRef = useRef(100);
  const botHpRef = useRef(100);
  const playerScoreRef = useRef(0);
  const botScoreRef = useRef(0);
  const comboStreakRef = useRef(0);
  const currentQIndexRef = useRef(0);
  const gameStateRef = useRef<BattleGameState>(gameState);
  const gameModeRef = useRef<GameMode>(gameMode);
  const activeSeedRef = useRef<number>(0);
  const gameEndedRef = useRef(false);
  const answerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const opponentNameRef = useRef<string | undefined>(undefined);

  playerHpRef.current = playerHp;
  botHpRef.current = botHp;
  playerScoreRef.current = playerScore;
  botScoreRef.current = botScore;
  comboStreakRef.current = comboStreak;
  currentQIndexRef.current = currentQIndex;
  gameStateRef.current = gameState;
  gameModeRef.current = gameMode;

  useEffect(() => {
    return () => {
      if (answerTimerRef.current) clearTimeout(answerTimerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {
          audioCtxRef.current = null;
        });
      }
    };
  }, []);

  const playBeep = useCallback(
    (type: BattleSoundType) => playBattleBeep(audioCtxRef, soundEnabled, type),
    [soundEnabled]
  );

  const endGame = useCallback(
    (overrideStats?: { pHp: number; bHp: number; pScore: number; bScore: number }) => {
      if (gameEndedRef.current) return;
      gameEndedRef.current = true;
      if (answerTimerRef.current) {
        clearTimeout(answerTimerRef.current);
        answerTimerRef.current = null;
      }

      const finalPlayerHp = overrideStats ? overrideStats.pHp : playerHpRef.current;
      const finalBotHp = overrideStats ? overrideStats.bHp : botHpRef.current;
      const finalPlayerScore = overrideStats ? overrideStats.pScore : playerScoreRef.current;
      const finalBotScore = overrideStats ? overrideStats.bScore : botScoreRef.current;

      const won = didPlayerWin(finalPlayerHp, finalBotHp, finalPlayerScore, finalBotScore);
      setDidWinMatch(won);
      setGameState("gameover");
      if (won) playBeep("win");

      const xpGained = won ? 180 : 70;
      setEarnedXp(xpGained);
      addStudentXp(xpGained, userIdRef.current);
      completeQuest("quest-battle", userIdRef.current);
    },
    [playBeep]
  );

  const startMatch = useCallback(
    (seedOverride?: number, oppNameOverride?: string) => {
      if (answerTimerRef.current) {
        clearTimeout(answerTimerRef.current);
        answerTimerRef.current = null;
      }

      const seed = seedOverride ?? Math.floor(1 + Math.random() * 2_000_000_000);
      activeSeedRef.current = seed;
      gameEndedRef.current = false;

      setMatchDeck(buildShuffledDeck(BATTLE_QUESTIONS, seed));
      setGameState("playing");
      setTimeLeft(60);

      playerHpRef.current = 100;
      botHpRef.current = 100;
      playerScoreRef.current = 0;
      botScoreRef.current = 0;
      comboStreakRef.current = 0;
      currentQIndexRef.current = 0;

      setPlayerHp(100);
      setBotHp(100);
      setPlayerScore(0);
      setBotScore(0);
      setComboStreak(0);
      setCurrentQIndex(0);
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setDidWinMatch(false);

      const oppName = oppNameOverride || opponentNameRef.current || BOT_CONFIGS[difficulty].name;
      setBattleLogs([`Trận đấu bắt đầu! Đối đầu cùng ${oppName}`]);
    },
    [difficulty]
  );

  const pvp = useBattleRoomSync({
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
  });
  opponentNameRef.current = pvp.opponent?.name;

  // Countdown timer in battle
  const { handlePvpTimeout, roomCodeRef } = pvp;
  useEffect(() => {
    if (gameState !== "playing") return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (gameModeRef.current === "pvp" && roomCodeRef.current) {
            void handlePvpTimeout((msg) => setBattleLogs((prev) => [msg, ...prev.slice(0, 4)]));
          } else {
            endGame();
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState, endGame, handlePvpTimeout, roomCodeRef]);

  // Bot simulation turns (Solo mode only)
  useEffect(() => {
    if (gameMode !== "bot" || gameState !== "playing" || isAnswerRevealed) return;
    const config = BOT_CONFIGS[difficulty];
    const delay = (Math.random() * 2 + config.speed - 2) * 1000;

    const timer = setTimeout(() => {
      if (gameStateRef.current !== "playing" || isAnswerRevealed) return;
      if (Math.random() < config.accuracy) {
        const dmg = 15;
        const nextHp = Math.max(0, playerHpRef.current - dmg);
        const nextBotScore = botScoreRef.current + 100;
        playerHpRef.current = nextHp;
        botScoreRef.current = nextBotScore;
        setPlayerHp(nextHp);
        setBotScore(nextBotScore);
        setBattleLogs((prev) => [`⚔️ ${config.name} giải đúng! Tấn công -${dmg} HP của bạn!`, ...prev.slice(0, 4)]);
      } else {
        setBattleLogs((prev) => [`🛡️ ${config.name} trả lời sai và bị phản phệ!`, ...prev.slice(0, 4)]);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [currentQIndex, gameState, isAnswerRevealed, gameMode, difficulty]);

  useEffect(() => {
    if (gameState === "playing" && (playerHp <= 0 || botHp <= 0)) {
      endGame();
    }
  }, [playerHp, botHp, gameState, endGame]);

  const handlePlayerAnswer = (optionIdx: number) => {
    if (isAnswerRevealed || gameState !== "playing") return;
    setSelectedOption(optionIdx);
    setIsAnswerRevealed(true);

    const currentQ = matchDeck[currentQIndex % matchDeck.length];
    const isCorrect = optionIdx === currentQ.correctIndex;
    let dmg = 0;
    let selfPenalty = 0;
    let nextScore = playerScoreRef.current;
    let nextStreak = comboStreakRef.current;

    if (isCorrect) {
      nextStreak = comboStreakRef.current + 1;
      comboStreakRef.current = nextStreak;
      setComboStreak(nextStreak);
      const multiplier = nextStreak >= 5 ? 3 : nextStreak >= 3 ? 2 : 1;
      dmg = 20 * multiplier;
      nextScore = playerScoreRef.current + 100 * multiplier;
      const nextBotHp = Math.max(0, botHpRef.current - dmg);
      botHpRef.current = nextBotHp;
      playerScoreRef.current = nextScore;
      setBotHp(nextBotHp);
      setPlayerScore(nextScore);
      playBeep(nextStreak >= 3 ? "combo" : "correct");
      setBattleLogs((prev) => [
        nextStreak >= 3
          ? `🔥 COMBO x${multiplier}! Bạn tung đòn chí mạng -${dmg} HP vào đối thủ!`
          : `✨ Bạn trả lời ĐÚNG! Gây -${dmg} HP cho đối thủ!`,
        ...prev.slice(0, 4),
      ]);
    } else {
      nextStreak = 0;
      comboStreakRef.current = 0;
      setComboStreak(0);
      playBeep("wrong");
      selfPenalty = 10;
      const nextPlayerHp = Math.max(0, playerHpRef.current - selfPenalty);
      playerHpRef.current = nextPlayerHp;
      setPlayerHp(nextPlayerHp);
      setBattleLogs((prev) => [`❌ Bạn trả lời SAI! Bị phản ứng phụ mất -${selfPenalty} HP!`, ...prev.slice(0, 4)]);
    }

    if (gameModeRef.current === "pvp" && pvp.roomCodeRef.current) {
      void postBattleRoomAction({
        action: "attack",
        code: pvp.roomCodeRef.current,
        damageDealt: dmg > 0 ? dmg : undefined,
        selfDamage: selfPenalty > 0 ? selfPenalty : undefined,
        score: nextScore,
        combo: nextStreak,
        currentQIndex: currentQIndexRef.current,
      })
        .then((json) => {
          if (json.ok && json.room) pvp.applyRoomSyncState(json.room);
        })
        .catch(() => {
          setBattleLogs((prev) => [
            "⚠️ Chưa gửi được đòn lên máy chủ, đang chờ nhịp đồng bộ kế tiếp...",
            ...prev.slice(0, 4),
          ]);
        });
    }

    answerTimerRef.current = setTimeout(() => {
      if (gameStateRef.current !== "playing") return;
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setCurrentQIndex((prev) => {
        const next = prev + 1;
        currentQIndexRef.current = next;
        return next;
      });
    }, 1800);
  };

  const resetToLobby = () => {
    if (answerTimerRef.current) {
      clearTimeout(answerTimerRef.current);
      answerTimerRef.current = null;
    }
    setGameState("lobby");
    pvp.setRoomCode("");
  };

  const currentQ = matchDeck[currentQIndex % matchDeck.length];
  const activeOpponentName = gameMode === "pvp" ? pvp.opponent?.name || "Bạn học (PVP)" : BOT_CONFIGS[difficulty].name;
  const activeOpponentAvatar = gameMode === "pvp" ? pvp.opponent?.avatar || "⚡" : BOT_CONFIGS[difficulty].avatar;

  return (
    <main className="min-h-screen bg-[#070B14] text-slate-100 p-4 sm:p-6 lg:p-8 pb-24 space-y-6">
      <BattleHeader
        gameState={gameState}
        gameMode={gameMode}
        onSelectGameMode={setGameMode}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        roomError={pvp.roomError}
        onDismissError={() => pvp.setRoomError(null)}
      />

      {(gameState === "lobby" || gameState === "waiting-room") && (
        <BattleLobby
          gameState={gameState}
          gameMode={gameMode}
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          onStartSolo={() => startMatch()}
          inputRoomCode={pvp.inputRoomCode}
          onInputRoomCodeChange={pvp.setInputRoomCode}
          onCreateRoom={pvp.handleCreateRoom}
          onJoinRoom={pvp.handleJoinRoom}
          roomCode={pvp.roomCode}
          copiedLink={pvp.copiedLink}
          onCopyInviteLink={pvp.copyInviteLink}
          roomPlayers={pvp.roomPlayers}
          isHost={pvp.isHost}
          onHostStart={pvp.handleHostStart}
          onLeaveRoom={resetToLobby}
        />
      )}

      {gameState === "playing" && (
        <BattleArena
          gameMode={gameMode}
          roomCode={pvp.roomCode}
          currentQIndex={currentQIndex}
          currentQ={currentQ}
          timeLeft={timeLeft}
          playerHp={playerHp}
          botHp={botHp}
          playerScore={playerScore}
          botScore={botScore}
          comboStreak={comboStreak}
          activeOpponentName={activeOpponentName}
          activeOpponentAvatar={activeOpponentAvatar}
          selectedOption={selectedOption}
          isAnswerRevealed={isAnswerRevealed}
          battleLogs={battleLogs}
          onPlayerAnswer={handlePlayerAnswer}
          onExitMatch={resetToLobby}
        />
      )}

      {gameState === "gameover" && (
        <BattleGameOver
          didWinMatch={didWinMatch}
          gameMode={gameMode}
          isHost={pvp.isHost}
          activeOpponentName={activeOpponentName}
          playerScore={playerScore}
          playerHp={playerHp}
          botScore={botScore}
          botHp={botHp}
          earnedXp={earnedXp}
          onRematch={() => {
            if (gameMode === "pvp" && pvp.isHost) void pvp.handleHostStart();
            else startMatch();
          }}
          onReturnLobby={resetToLobby}
        />
      )}
    </main>
  );
}
