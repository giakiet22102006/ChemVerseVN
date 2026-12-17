"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { calculateBattleXp } from "@/lib/gamification";
import {
  BATTLE_BASE_DAMAGE,
  BATTLE_BASE_SCORE,
  BATTLE_DURATION_SECONDS,
  BATTLE_INITIAL_HP,
  BATTLE_QUESTIONS,
  BATTLE_WRONG_SELF_DAMAGE,
  BOT_CONFIGS,
  buildShuffledDeck,
  didPlayerWin,
  getComboMultiplier,
  mulberry32,
  type BotDifficulty,
  type ChemQuestion,
  type GameMode,
  type PublicBattleQuestion,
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

export default function ChemBattlePage() {
  const [gameMode, setGameMode] = useState<GameMode>("bot");
  const [gameState, setGameState] = useState<BattleGameState>("lobby");
  const [difficulty, setDifficulty] = useState<BotDifficulty>("medium");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [matchDeck, setMatchDeck] = useState<ChemQuestion[]>(() => buildShuffledDeck(BATTLE_QUESTIONS, 2025));
  const [pvpQuestion, setPvpQuestion] = useState<PublicBattleQuestion | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(BATTLE_DURATION_SECONDS);
  const [playerHp, setPlayerHp] = useState(BATTLE_INITIAL_HP);
  const [botHp, setBotHp] = useState(BATTLE_INITIAL_HP);
  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [revealedCorrectIndex, setRevealedCorrectIndex] = useState<number | null>(null);
  const [revealedExplanation, setRevealedExplanation] = useState<string | null>(null);
  const [battleLogs, setBattleLogs] = useState<string[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const [didWinMatch, setDidWinMatch] = useState(false);

  // Live refs to avoid stale closures in timers/intervals
  const playerHpRef = useRef(BATTLE_INITIAL_HP);
  const botHpRef = useRef(BATTLE_INITIAL_HP);
  const playerScoreRef = useRef(0);
  const botScoreRef = useRef(0);
  const comboStreakRef = useRef(0);
  const maxComboRef = useRef(0);
  const correctCountRef = useRef(0);
  const matchIdRef = useRef<string>("");
  const currentQIndexRef = useRef(0);
  const gameStateRef = useRef<BattleGameState>(gameState);
  const gameModeRef = useRef<GameMode>(gameMode);
  const isAnswerRevealedRef = useRef(false);
  const activeStartedAtRef = useRef<number | null>(null);
  const pendingNextQuestionRef = useRef<PublicBattleQuestion | null>(null);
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
  isAnswerRevealedRef.current = isAnswerRevealed;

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
      setIsSubmittingAnswer(false);
      if (won) playBeep("win");

      const correctCount = correctCountRef.current;
      const maxCombo = maxComboRef.current;
      const matchId = matchIdRef.current || `match-${Date.now()}`;
      const previewXp = calculateBattleXp(correctCount, maxCombo);
      setEarnedXp(previewXp);

      void Promise.all([
        fetch("/api/student/gamification/battle-xp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matchId,
            correctCount,
            maxCombo,
          }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null),
        fetch("/api/student/gamification/quest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questId: "quest-battle" }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .catch(() => null),
      ]).then(([battleRes, questRes]) => {
        const battleAwarded =
          battleRes && battleRes.ok && typeof battleRes.awarded === "number"
            ? battleRes.awarded
            : null;
        const questAwarded =
          questRes && questRes.ok && typeof questRes.awarded === "number"
            ? questRes.awarded
            : 0;
        if (battleAwarded !== null) {
          setEarnedXp(battleAwarded + questAwarded);
        }
      });
    },
    [playBeep]
  );

  const startMatch = useCallback(
    (options?: {
      oppNameOverride?: string;
      startedAt?: number | null;
      initialQuestion?: PublicBattleQuestion | null;
      initialTimeLeft?: number;
    }) => {
      if (answerTimerRef.current) {
        clearTimeout(answerTimerRef.current);
        answerTimerRef.current = null;
      }

      const soloSeed = Math.floor(1 + mulberry32(Date.now())() * 2_000_000_000);
      activeStartedAtRef.current = options?.startedAt ?? null;
      pendingNextQuestionRef.current = null;
      gameEndedRef.current = false;
      correctCountRef.current = 0;
      maxComboRef.current = 0;
      matchIdRef.current = options?.startedAt
        ? `pvp-${options.startedAt}`
        : `solo-${Date.now()}-${soloSeed}`;

      if (options?.initialQuestion) {
        setPvpQuestion(options.initialQuestion);
        currentQIndexRef.current = options.initialQuestion.index;
        setCurrentQIndex(options.initialQuestion.index);
      } else {
        setPvpQuestion(null);
        setMatchDeck(buildShuffledDeck(BATTLE_QUESTIONS, soloSeed));
        currentQIndexRef.current = 0;
        setCurrentQIndex(0);
      }

      setGameState("playing");
      setTimeLeft(options?.initialTimeLeft ?? BATTLE_DURATION_SECONDS);

      playerHpRef.current = BATTLE_INITIAL_HP;
      botHpRef.current = BATTLE_INITIAL_HP;
      playerScoreRef.current = 0;
      botScoreRef.current = 0;
      comboStreakRef.current = 0;

      setPlayerHp(BATTLE_INITIAL_HP);
      setBotHp(BATTLE_INITIAL_HP);
      setPlayerScore(0);
      setBotScore(0);
      setComboStreak(0);
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setIsSubmittingAnswer(false);
      setRevealedCorrectIndex(null);
      setRevealedExplanation(null);
      setDidWinMatch(false);

      const oppName = options?.oppNameOverride || opponentNameRef.current || BOT_CONFIGS[difficulty].name;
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
        setBattleLogs((prev) => [`${config.name} giải đúng, gây -${dmg} HP cho bạn.`, ...prev.slice(0, 4)]);
      } else {
        setBattleLogs((prev) => [`${config.name} trả lời sai và bị phản phệ.`, ...prev.slice(0, 4)]);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [currentQIndex, gameState, isAnswerRevealed, gameMode, difficulty]);

  useEffect(() => {
    if (gameMode === "bot" && gameState === "playing" && (playerHp <= 0 || botHp <= 0)) {
      endGame();
    }
  }, [gameMode, playerHp, botHp, gameState, endGame]);

  const handlePlayerAnswer = (optionIdx: number) => {
    if (isAnswerRevealed || isSubmittingAnswer || gameState !== "playing") return;

    if (gameModeRef.current === "pvp" && pvp.roomCodeRef.current) {
      setSelectedOption(optionIdx);
      setIsSubmittingAnswer(true);

      const submittedIndex = pvpQuestion?.index ?? currentQIndexRef.current;

      void postBattleRoomAction({
        action: "answer",
        code: pvp.roomCodeRef.current,
        questionIndex: submittedIndex,
        selectedOption: optionIdx,
      })
        .then((json) => {
          setIsSubmittingAnswer(false);
          if (!json.ok || !json.room || !json.answerFeedback) {
            setSelectedOption(null);
            if (json.room) {
              pvp.applyRoomSyncState(json.room);
            }
            if (json.error) {
              setBattleLogs((prev) => [json.error!, ...prev.slice(0, 4)]);
            }
            return;
          }

          const fb = json.answerFeedback;
          pendingNextQuestionRef.current = json.room.currentQuestion;
          setRevealedCorrectIndex(fb.correctIndex);
          setRevealedExplanation(fb.explanation);
          setIsAnswerRevealed(true);
          isAnswerRevealedRef.current = true;

          if (fb.isCorrect) {
            correctCountRef.current += 1;
            maxComboRef.current = Math.max(maxComboRef.current, fb.combo);
            playBeep(fb.combo >= 3 ? "combo" : "correct");
            setBattleLogs((prev) => [
              fb.combo >= 3
                ? `Combo x${fb.multiplier}: Bạn tung đòn chí mạng -${fb.damageDealt} HP vào đối thủ.`
                : `Bạn trả lời đúng, gây -${fb.damageDealt} HP cho đối thủ.`,
              ...prev.slice(0, 4),
            ]);
          } else {
            playBeep("wrong");
            setBattleLogs((prev) => [
              `Bạn trả lời sai, bị phản ứng phụ mất -${fb.selfDamage} HP.`,
              ...prev.slice(0, 4),
            ]);
          }

          pvp.applyRoomSyncState(json.room, { skipQuestionUpdate: true });

          if (json.room.status !== "finished") {
            answerTimerRef.current = setTimeout(() => {
              if (gameStateRef.current !== "playing") return;
              setSelectedOption(null);
              setIsAnswerRevealed(false);
              isAnswerRevealedRef.current = false;
              setRevealedCorrectIndex(null);
              setRevealedExplanation(null);
              const nextQ = pendingNextQuestionRef.current;
              if (nextQ) {
                setPvpQuestion(nextQ);
                currentQIndexRef.current = nextQ.index;
                setCurrentQIndex(nextQ.index);
              }
            }, 1800);
          }
        })
        .catch(() => {
          setIsSubmittingAnswer(false);
          setSelectedOption(null);
          setBattleLogs((prev) => [
            "Chưa gửi được câu trả lời lên máy chủ, vui lòng thử lại...",
            ...prev.slice(0, 4),
          ]);
        });
      return;
    }

    // Solo Bot mode (uses shared domain constants from @/lib/chembattle)
    setSelectedOption(optionIdx);
    setIsAnswerRevealed(true);

    const currentQ = matchDeck[currentQIndex % matchDeck.length];
    const isCorrect = optionIdx === currentQ.correctIndex;
    setRevealedCorrectIndex(currentQ.correctIndex);
    setRevealedExplanation(currentQ.explanation);

    if (isCorrect) {
      const nextStreak = comboStreakRef.current + 1;
      comboStreakRef.current = nextStreak;
      correctCountRef.current += 1;
      maxComboRef.current = Math.max(maxComboRef.current, nextStreak);
      setComboStreak(nextStreak);
      const multiplier = getComboMultiplier(nextStreak);
      const dmg = BATTLE_BASE_DAMAGE * multiplier;
      const nextScore = playerScoreRef.current + BATTLE_BASE_SCORE * multiplier;
      const nextBotHp = Math.max(0, botHpRef.current - dmg);
      botHpRef.current = nextBotHp;
      playerScoreRef.current = nextScore;
      setBotHp(nextBotHp);
      setPlayerScore(nextScore);
      playBeep(nextStreak >= 3 ? "combo" : "correct");
      setBattleLogs((prev) => [
        nextStreak >= 3
          ? `Combo x${multiplier}: Bạn tung đòn chí mạng -${dmg} HP vào đối thủ.`
          : `Bạn trả lời đúng, gây -${dmg} HP cho đối thủ.`,
        ...prev.slice(0, 4),
      ]);
    } else {
      comboStreakRef.current = 0;
      setComboStreak(0);
      playBeep("wrong");
      const selfPenalty = BATTLE_WRONG_SELF_DAMAGE;
      const nextPlayerHp = Math.max(0, playerHpRef.current - selfPenalty);
      playerHpRef.current = nextPlayerHp;
      setPlayerHp(nextPlayerHp);
      setBattleLogs((prev) => [`Bạn trả lời sai, bị phản ứng phụ mất -${selfPenalty} HP.`, ...prev.slice(0, 4)]);
    }

    answerTimerRef.current = setTimeout(() => {
      if (gameStateRef.current !== "playing") return;
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setRevealedCorrectIndex(null);
      setRevealedExplanation(null);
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
    setPvpQuestion(null);
    pvp.setRoomCode("");
  };

  const soloQuestion = matchDeck[currentQIndex % matchDeck.length];
  const activeQuestion =
    gameMode === "pvp"
      ? pvpQuestion ?? { question: "Đang tải câu hỏi từ máy chủ...", options: [] }
      : soloQuestion;
  const activeOpponentName = gameMode === "pvp" ? pvp.opponent?.name || "Bạn học (PVP)" : BOT_CONFIGS[difficulty].name;
  const activeOpponentAvatar = gameMode === "pvp" ? pvp.opponent?.avatar || "VS" : BOT_CONFIGS[difficulty].avatar;

  return (
    <main className="min-h-screen bg-canvas text-ink p-4 sm:p-6 lg:p-8 pb-24 space-y-6">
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
          currentQ={activeQuestion}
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
          isSubmittingAnswer={isSubmittingAnswer}
          revealedCorrectIndex={revealedCorrectIndex}
          revealedExplanation={revealedExplanation}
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
