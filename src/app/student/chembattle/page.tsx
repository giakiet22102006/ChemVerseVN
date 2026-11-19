"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Swords,
  Trophy,
  Zap,
  Flame,
  Shield,
  Heart,
  Timer,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Bot,
  User,
  CheckCircle2,
  XCircle,
  Volume2,
  VolumeX,
  Share2,
  Play,
  RotateCcw,
  Users,
  Copy,
  DoorOpen,
  LogOut,
} from "lucide-react";
import { addStudentXp, completeQuest } from "@/lib/gamification";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface ChemQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const BATTLE_QUESTIONS: ChemQuestion[] = [
  {
    id: 1,
    question: "Dung dịch nào sau đây làm quỳ tím chuyển sang màu hồng/đỏ?",
    options: [
      "$\\ce{CH3COOH}$ (Acetic acid)",
      "$\\ce{C2H5OH}$ (Ethanol)",
      "$\\ce{CH3NH2}$ (Methylamine)",
      "$\\ce{NaCl}$ (Muối ăn)",
    ],
    correctIndex: 0,
    explanation: "$\\ce{CH3COOH}$ là carboxylic acid có tính acid yếu làm quỳ tím hóa đỏ hồng.",
  },
  {
    id: 2,
    question: "Trong pin Galvani $\\ce{Zn - Cu}$, ở cực âm (Anode) xảy ra quá trình nào?",
    options: [
      "Oxi hóa $\\ce{Zn}$: $\\ce{Zn -> Zn^{2+} + 2e}$",
      "Khử $\\ce{Cu^{2+}}$: $\\ce{Cu^{2+} + 2e -> Cu}$",
      "Khử $\\ce{Zn^{2+}}$: $\\ce{Zn^{2+} + 2e -> Zn}$",
      "Oxi hóa $\\ce{Cu}$: $\\ce{Cu -> Cu^{2+} + 2e}$",
    ],
    correctIndex: 0,
    explanation: "Ở cực âm Anode xảy ra quá trình oxi hóa kẽm: $\\ce{Zn -> Zn^{2+} + 2e}$.",
  },
  {
    id: 3,
    question: "Chất nào sau đây tác dụng với $\\ce{Cu(OH)2}$ ở nhiệt độ phòng tạo dung dịch màu xanh lam thẫm?",
    options: [
      "Glucose ($\\ce{C6H12O6}$)",
      "Ethanol ($\\ce{C2H5OH}$)",
      "Formaldehyde ($\\ce{HCHO}$)",
      "Dimethyl ether",
    ],
    correctIndex: 0,
    explanation: "Glucose có nhiều nhóm $-\\ce{OH}$ kề nhau (polyalcohol) hòa tan $\\ce{Cu(OH)2}$ tạo phức xanh lam thẫm.",
  },
  {
    id: 4,
    question: "Khi điện phân dung dịch $\\ce{CuSO4}$ với điện cực trơ, tại Anode (+) sinh ra khí gì?",
    options: ["Khí $\\ce{O2}$", "Khí $\\ce{H2}$", "Khí $\\ce{SO2}$", "Khí $\\ce{Cl2}$"],
    correctIndex: 0,
    explanation: "Tại Anode (+), nước bị oxi hóa trước ion $\\ce{SO4^{2-}}$: $\\ce{2H2O -> O2 ^ + 4H+ + 4e}$.",
  },
  {
    id: 5,
    question: "Thủy phân hoàn toàn chất béo (Triglyceride) trong môi trường kiềm $\\ce{NaOH}$ luôn thu được sản phẩm nào?",
    options: ["Glycerol ($\\ce{C3H5(OH)3}$)", "Ethylene glycol", "Ethanol", "Glucose"],
    correctIndex: 0,
    explanation: "Phản ứng xà phòng hóa chất béo luôn sinh ra muối của acid béo và Glycerol.",
  },
  {
    id: 6,
    question: "Kim loại nào sau đây có khả năng dẫn điện và dẫn nhiệt tốt nhất ở điều kiện thường?",
    options: [
      "Bạc (Silver - $\\ce{Ag}$)",
      "Đồng (Copper - $\\ce{Cu}$)",
      "Vàng (Gold - $\\ce{Au}$)",
      "Nhôm (Aluminium - $\\ce{Al}$)",
    ],
    correctIndex: 0,
    explanation: "Thứ tự dẫn điện giảm dần: $\\ce{Ag > Cu > Au > Al > Fe}$.",
  },
  {
    id: 7,
    question: "Khí nào sau đây là nguyên nhân chính gây ra hiện tượng mưa acid?",
    options: ["$\\ce{SO2}$ và $\\ce{NO2}$", "$\\ce{CO}$ và $\\ce{CO2}$", "$\\ce{CH4}$ và $\\ce{N2}$", "$\\ce{O2}$ và $\\ce{Ar}$"],
    correctIndex: 0,
    explanation: "$\\ce{SO2}$ và $\\ce{NO2}$ bị oxi hóa trong nước mưa tạo thành $\\ce{H2SO4}$ và $\\ce{HNO3}$ gây mưa acid.",
  },
  {
    id: 8,
    question: "Phát biểu nào sau đây ĐÚNG về liên kết trong phân tử Benzene ($\\ce{C6H6}$)?",
    options: [
      "6 electron pi giải tỏa đều trên vòng 6 cạnh",
      "Gồm 3 liên kết đơn và 3 liên kết đôi cô lập",
      "Có dạng hình học tứ diện",
      "Dễ tham gia phản ứng cộng hơn phản ứng thế",
    ],
    correctIndex: 0,
    explanation: "Vòng Benzene rất bền vững do hệ 6 electron pi liên hợp giải tỏa đều.",
  },
  {
    id: 9,
    question: "Ion kim loại nào sau đây có tính oxi hóa mạnh nhất trong dãy điện hóa?",
    options: [
      "$\\ce{Ag+}$ (Bạc)",
      "$\\ce{Cu^{2+}}$ (Đồng)",
      "$\\ce{Fe^{2+}}$ (Sắt)",
      "$\\ce{Zn^{2+}}$ (Kẽm)",
    ],
    correctIndex: 0,
    explanation: "Theo dãy điện hóa chuẩn: $\\ce{Ag+ > Cu^{2+} > Fe^{2+} > Zn^{2+}}$.",
  },
  {
    id: 10,
    question: "Hợp chất nào sau đây là thành phần chính cấu tạo nên vỏ sò, đá vôi và thạch nhũ?",
    options: [
      "$\\ce{CaCO3}$ (Calcium carbonate)",
      "$\\ce{CaSO4}$ (Thạch cao)",
      "$\\ce{CaCl2}$",
      "$\\ce{Ca(HCO3)2}$",
    ],
    correctIndex: 0,
    explanation: "Đá vôi và vỏ sò có thành phần chính là Calcium carbonate ($\\ce{CaCO3}$).",
  },
];

type BotDifficulty = "easy" | "medium" | "hard";
type GameMode = "bot" | "pvp";

export default function ChemBattlePage() {
  const [gameMode, setGameMode] = useState<GameMode>("bot");
  const [gameState, setGameState] = useState<"lobby" | "waiting-room" | "playing" | "gameover">("lobby");
  const [difficulty, setDifficulty] = useState<BotDifficulty>("medium");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // PVP Room State
  const [roomCode, setRoomCode] = useState<string>("");
  const [inputRoomCode, setInputRoomCode] = useState<string>("");
  const [isHost, setIsHost] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [roomPlayers, setRoomPlayers] = useState<Array<{ id: string; name: string; avatar: string; hp: number; score: number }>>([]);
  const [opponent, setOpponent] = useState<{ id: string; name: string; avatar: string; hp: number; score: number } | null>(null);

  // Match stats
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

  // Web Audio Synthesizer
  const playBeep = (type: "correct" | "wrong" | "combo" | "win") => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === "correct") {
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "wrong") {
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(164.81, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === "combo") {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        osc.frequency.setValueAtTime(1046.5, now + 0.24);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === "win") {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(659.25, now + 0.15);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      }
    } catch {
      // Ignored
    }
  };

  // Bot Configs
  const botNames = {
    easy: { name: "Bot Oxygen (Tân binh)", speed: 10, accuracy: 0.65, avatar: "🟢" },
    medium: { name: "Bot Benzene (Chuyên Hóa)", speed: 7, accuracy: 0.8, avatar: "🟡" },
    hard: { name: "Bot Kim Cương (Bá Chủ QG)", speed: 4, accuracy: 0.95, avatar: "🔴" },
  };

  // Check URL params for room code
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const r = params.get("room");
      if (r) {
        setInputRoomCode(r.toUpperCase());
        setGameMode("pvp");
      }
    }
  }, []);

  // Countdown timer in battle
  useEffect(() => {
    if (gameState !== "playing") return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          endGame();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState]);

  // Bot simulation turns (Solo mode only)
  useEffect(() => {
    if (gameMode !== "bot" || gameState !== "playing" || isAnswerRevealed) return;
    const config = botNames[difficulty];
    const delay = (Math.random() * 2 + config.speed - 2) * 1000;

    const timer = setTimeout(() => {
      if (gameState !== "playing" || isAnswerRevealed) return;
      const isCorrect = Math.random() < config.accuracy;
      if (isCorrect) {
        const dmg = 15;
        setPlayerHp((prev) => Math.max(0, prev - dmg));
        setBotScore((prev) => prev + 100);
        setBattleLogs((prev) => [
          `⚔️ ${config.name} giải đúng! Tấn công -${dmg} HP của bạn!`,
          ...prev.slice(0, 4),
        ]);
      } else {
        setBattleLogs((prev) => [
          `🛡️ ${config.name} trả lời sai và bị phản phệ!`,
          ...prev.slice(0, 4),
        ]);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [currentQIndex, gameState, isAnswerRevealed, gameMode]);

  // PVP Heartbeat / Synchronization Polling
  useEffect(() => {
    if (gameMode !== "pvp" || !roomCode) return;
    if (gameState !== "waiting-room" && gameState !== "playing") return;

    const interval = setInterval(async () => {
      try {
        if (gameState === "waiting-room") {
          const res = await fetch(`/api/student/chembattle/room?code=${roomCode}`);
          const json = await res.json();
          if (json.ok && json.room) {
            const list = Object.values(json.room.players) as any[];
            setRoomPlayers(list);
            const opp = list.find((p) => (isHost ? p.id !== json.room.hostId : p.id === json.room.hostId));
            if (opp) setOpponent(opp);

            // If match started by host, guest enters playing
            if (json.room.status === "in-battle" && gameState === "waiting-room") {
              startMatch();
            }
          }
        } else if (gameState === "playing") {
          // Sync live combat score & hp
          const res = await fetch("/api/student/chembattle/room", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "sync",
              code: roomCode,
              hp: playerHp,
              score: playerScore,
              combo: comboStreak,
              currentQIndex,
            }),
          });
          const json = await res.json();
          if (json.ok && json.room) {
            const list = Object.values(json.room.players) as any[];
            const opp = list.find((p) => (isHost ? p.id !== json.room.hostId : p.id === json.room.hostId));
            if (opp) {
              setOpponent(opp);
              setBotHp(opp.hp);
              setBotScore(opp.score);
            }
            if (json.room.status === "finished") {
              endGame();
            }
          }
        }
      } catch (err) {
        console.error("Room sync error:", err);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [gameMode, roomCode, gameState, playerHp, playerScore, comboStreak, currentQIndex, isHost]);

  // Check game over
  useEffect(() => {
    if (gameState === "playing") {
      if (playerHp <= 0 || botHp <= 0) {
        endGame();
      }
    }
  }, [playerHp, botHp, gameState]);

  // PVP: CREATE ROOM
  const handleCreateRoom = async () => {
    setRoomError(null);
    try {
      const res = await fetch("/api/student/chembattle/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const json = await res.json();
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

  // PVP: JOIN ROOM
  const handleJoinRoom = async () => {
    const code = inputRoomCode.trim().toUpperCase();
    if (!code) {
      setRoomError("Vui lòng nhập mã phòng!");
      return;
    }
    setRoomError(null);
    try {
      const res = await fetch("/api/student/chembattle/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", code }),
      });
      const json = await res.json();
      if (json.ok && json.room) {
        setRoomCode(json.room.code);
        setIsHost(false);
        setRoomPlayers(Object.values(json.room.players));
        setGameState("waiting-room");
      } else {
        setRoomError(json.error || "Mã phòng không hợp lệ");
      }
    } catch {
      setRoomError("Lỗi kết nối khi vào phòng");
    }
  };

  // PVP: HOST STARTS MATCH
  const handleHostStart = async () => {
    try {
      const res = await fetch("/api/student/chembattle/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", code: roomCode }),
      });
      const json = await res.json();
      if (json.ok) {
        startMatch();
      }
    } catch {
      setRoomError("Lỗi bắt đầu trận");
    }
  };

  const startMatch = () => {
    setGameState("playing");
    setTimeLeft(60);
    setPlayerHp(100);
    setBotHp(100);
    setPlayerScore(0);
    setBotScore(0);
    setComboStreak(0);
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsAnswerRevealed(false);
    const oppName = opponent?.name || botNames[difficulty].name;
    setBattleLogs([`Trận đấu bắt đầu! Đối đầu cùng ${oppName}`]);
  };

  const handlePlayerAnswer = (optionIdx: number) => {
    if (isAnswerRevealed || gameState !== "playing") return;

    setSelectedOption(optionIdx);
    setIsAnswerRevealed(true);

    const currentQ = BATTLE_QUESTIONS[currentQIndex % BATTLE_QUESTIONS.length];
    const isCorrect = optionIdx === currentQ.correctIndex;

    if (isCorrect) {
      const newStreak = comboStreak + 1;
      setComboStreak(newStreak);
      const multiplier = newStreak >= 5 ? 3 : newStreak >= 3 ? 2 : 1;
      const dmg = 20 * multiplier;
      const pts = 100 * multiplier;

      setBotHp((prev) => Math.max(0, prev - dmg));
      setPlayerScore((prev) => prev + pts);

      if (newStreak >= 3) {
        playBeep("combo");
        setBattleLogs((prev) => [
          `🔥 COMBO x${multiplier}! Bạn tung đòn chí mạng -${dmg} HP vào đối thủ!`,
          ...prev.slice(0, 4),
        ]);
      } else {
        playBeep("correct");
        setBattleLogs((prev) => [
          `✨ Bạn trả lời ĐÚNG! Gây -${dmg} HP cho đối thủ!`,
          ...prev.slice(0, 4),
        ]);
      }
    } else {
      setComboStreak(0);
      playBeep("wrong");
      const penalty = 10;
      setPlayerHp((prev) => Math.max(0, prev - penalty));
      setBattleLogs((prev) => [
        `❌ Bạn trả lời SAI! Bị phản ứng phụ mất -${penalty} HP!`,
        ...prev.slice(0, 4),
      ]);
    }

    setTimeout(() => {
      setSelectedOption(null);
      setIsAnswerRevealed(false);
      setCurrentQIndex((prev) => prev + 1);
    }, 1800);
  };

  const endGame = () => {
    setGameState("gameover");
    const won = playerHp > botHp || playerScore > botScore;
    if (won) playBeep("win");

    const xpGained = won ? 180 : 70;
    setEarnedXp(xpGained);
    addStudentXp(xpGained);
    completeQuest("quest-battle");
  };

  const copyInviteLink = () => {
    if (typeof window !== "undefined" && roomCode) {
      const url = `${window.location.origin}/student/chembattle?room=${roomCode}`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const currentQ = BATTLE_QUESTIONS[currentQIndex % BATTLE_QUESTIONS.length];
  const activeOpponentName = gameMode === "pvp" ? opponent?.name || "Bạn học (PVP)" : botNames[difficulty].name;
  const activeOpponentAvatar = gameMode === "pvp" ? opponent?.avatar || "⚡" : botNames[difficulty].avatar;

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/60 border border-rose-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-semibold uppercase tracking-wider">
              <Swords className="w-4 h-4 animate-bounce" />
              Đấu Trường Hóa Học Đối Kháng THPT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              ChemBattle <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-400">1v1 Live Arena</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Thi đấu giải nhanh Hóa học 60 giây. Đấu với AI thông minh hoặc Tạo phòng thách đấu trực tiếp cùng bạn bè!
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 hover:bg-slate-700 text-xs text-slate-300 transition cursor-pointer"
              title="Bật/Tắt hiệu ứng âm thanh thi đấu"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-teal-400" />
                  <span className="text-teal-400 font-semibold">Âm thanh: Bật</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-slate-500" />
                  <span className="text-slate-400">Âm thanh: Tắt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        {gameState === "lobby" && (
          <div className="flex gap-2 pt-5 border-t border-slate-800/80 mt-5">
            <button
              type="button"
              onClick={() => setGameMode("bot")}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                gameMode === "bot"
                  ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30 font-black"
                  : "bg-slate-800/60 text-slate-400 hover:text-white"
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>Đấu Với AI (Luyện Tập)</span>
            </button>
            <button
              type="button"
              onClick={() => setGameMode("pvp")}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                gameMode === "pvp"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black"
                  : "bg-slate-800/60 text-slate-400 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Tạo Phòng Đấu 1v1 Với Bạn Học (PVP)</span>
            </button>
          </div>
        )}
      </div>

      {/* Error message */}
      {roomError && (
        <div className="max-w-2xl mx-auto p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500 text-rose-300 text-xs font-semibold flex items-center justify-between">
          <span>⚠️ {roomError}</span>
          <button onClick={() => setRoomError(null)} className="text-rose-400 font-bold ml-2">✕</button>
        </div>
      )}

      {/* LOBBY: BOT MODE */}
      {gameState === "lobby" && gameMode === "bot" && (
        <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 mx-auto flex items-center justify-center text-white shadow-xl shadow-rose-500/30">
              <Bot className="w-8 h-8" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Chọn Mức Độ Thử Thách AI</h2>
            <p className="text-xs text-slate-400">
              Rèn phản xạ nhận biết chất, bẫy trắc nghiệm Đúng/Sai THPT 2025.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["easy", "medium", "hard"] as BotDifficulty[]).map((level) => {
              const active = difficulty === level;
              const bot = botNames[level];
              return (
                <button
                  key={level}
                  onClick={() => setDifficulty(level)}
                  className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                    active
                      ? "bg-rose-500/15 border-rose-500 text-white shadow-lg shadow-rose-500/20"
                      : "bg-slate-800/60 border-slate-700/60 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                  }`}
                >
                  <div className="text-2xl mb-2">{bot.avatar}</div>
                  <div className="font-bold text-sm text-white">{bot.name}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Tốc độ: ~{bot.speed}s/câu
                    <br />
                    Tỉ lệ đúng: {Math.round(bot.accuracy * 100)}%
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={startMatch}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 hover:from-rose-600 hover:to-amber-600 text-white font-black text-lg shadow-xl shadow-rose-500/30 transition transform hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Vào Trận Solo Ngay (60s)</span>
          </button>
        </div>
      )}

      {/* LOBBY: PVP ROOM MODE */}
      {gameState === "lobby" && gameMode === "pvp" && (
        <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 mx-auto flex items-center justify-center text-slate-950 font-black shadow-xl shadow-amber-500/30">
              <Users className="w-8 h-8" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Đấu Trường 1v1 Cùng Bạn Học</h2>
            <p className="text-xs text-slate-400">
              Tạo phòng đấu hoặc nhập mã phòng của bạn bè để so tài kiến thức Hóa học.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Box 1: Tạo phòng */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-amber-500/40 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-amber-400 font-black text-sm uppercase flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Cách 1: Tạo Phòng Mới</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Nhận mã phòng 6 ký tự để gửi cho bạn cùng lớp vào thách đấu.
                </p>
              </div>
              <button
                onClick={handleCreateRoom}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
              >
                <DoorOpen className="w-4 h-4" />
                <span>Tạo Phòng Ngay</span>
              </button>
            </div>

            {/* Box 2: Tham gia phòng */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-rose-500/40 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-rose-400 font-black text-sm uppercase flex items-center gap-1.5">
                  <Swords className="w-4 h-4" />
                  <span>Cách 2: Tham Gia Phòng</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Nhập mã phòng do bạn bè chia sẻ để vào thi đấu ngay.
                </p>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Nhập mã (VD: CB4892)"
                  value={inputRoomCode}
                  onChange={(e) => setInputRoomCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-center tracking-widest text-sm focus:outline-none focus:border-rose-400 uppercase"
                />
                <button
                  onClick={handleJoinRoom}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>Vào Phòng</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WAITING ROOM (PVP LOBBY) */}
      {gameState === "waiting-room" && (
        <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/95 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 text-xs font-bold uppercase">
              Phòng Đấu Đang Chờ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Mã Phòng: <span className="text-[#00F5D4] font-mono tracking-widest">{roomCode}</span></h2>
            <p className="text-xs text-slate-400">
              Chia sẻ mã phòng hoặc link này cho đối thủ của bạn.
            </p>
          </div>

          {/* Copy link bar */}
          <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
            <input
              readOnly
              value={typeof window !== "undefined" ? `${window.location.origin}/student/chembattle?room=${roomCode}` : ""}
              className="flex-1 bg-transparent text-xs text-slate-400 font-mono outline-none px-2"
            />
            <button
              onClick={copyInviteLink}
              className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedLink ? "Đã copy link!" : "Copy Link"}</span>
            </button>
          </div>

          {/* Players in room */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
            <div className="text-center p-3 rounded-xl bg-slate-900 border border-teal-500/40 space-y-1">
              <div className="text-2xl">🧪</div>
              <div className="font-bold text-sm text-white">{roomPlayers[0]?.name || "Bạn (Host)"}</div>
              <span className="text-[10px] text-teal-400 font-semibold">● Đã sẵn sàng</span>
            </div>

            <div className="text-center p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <div className="text-2xl">{roomPlayers[1] ? "⚡" : "⏳"}</div>
              <div className="font-bold text-sm text-white">
                {roomPlayers[1]?.name || "Đang đợi bạn học..."}
              </div>
              <span className={`text-[10px] font-semibold ${roomPlayers[1] ? "text-emerald-400" : "text-slate-500 animate-pulse"}`}>
                {roomPlayers[1] ? "● Đã vào phòng" : "Chờ đối thủ kết nối..."}
              </span>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex gap-3">
            {isHost ? (
              <button
                disabled={roomPlayers.length < 2}
                onClick={handleHostStart}
                className={`flex-1 py-4 rounded-2xl font-black text-sm transition flex items-center justify-center gap-2 ${
                  roomPlayers.length >= 2
                    ? "bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-slate-950 shadow-xl shadow-amber-500/20 cursor-pointer"
                    : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{roomPlayers.length >= 2 ? "Bắt Đầu Trận Đấu Ngay!" : "Đang chờ đối thủ vào phòng..."}</span>
              </button>
            ) : (
              <div className="flex-1 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs text-center flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
                <span>Đang chờ Chủ phòng (Host) bấm Bắt đầu trận đấu...</span>
              </div>
            )}
            <button
              onClick={() => {
                setGameState("lobby");
                setRoomCode("");
              }}
              className="px-4 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title="Rời phòng"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PLAYING BATTLE STAGE */}
      {gameState === "playing" && (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Health Bars & Live Timer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-900/95 border border-slate-800 rounded-3xl p-5 shadow-2xl">
            {/* Player Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-teal-400">
                  <User className="w-4 h-4" />
                  Bạn (Thí sinh)
                </span>
                <span className="text-white">{playerHp}/100 HP</span>
              </div>
              <div className="h-3.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-300"
                  style={{ width: `${playerHp}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Điểm: <strong className="text-teal-400">{playerScore}</strong></span>
                {comboStreak >= 2 && (
                  <span className="text-amber-400 font-extrabold flex items-center gap-1 animate-pulse">
                    <Flame className="w-3.5 h-3.5" />
                    Streak {comboStreak} (x{comboStreak >= 5 ? 3 : 2})
                  </span>
                )}
              </div>
            </div>

            {/* Timer Center */}
            <div className="flex flex-col items-center justify-center text-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 font-black text-xl shadow-lg">
                <Timer className="w-5 h-5 animate-spin-slow" />
                <span>{timeLeft}s</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">
                  {gameMode === "pvp" ? `Phòng ${roomCode} • Câu ${currentQIndex + 1}` : `Câu hỏi ${currentQIndex + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGameState("lobby");
                    setRoomCode("");
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-[11px] text-slate-300 hover:text-rose-300 font-semibold transition cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Thoát trận</span>
                </button>
              </div>
            </div>

            {/* Opponent Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="text-sm">{activeOpponentAvatar}</span>
                  {activeOpponentName}
                </span>
                <span className="text-white">{botHp}/100 HP</span>
              </div>
              <div className="h-3.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${botHp}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Điểm đối thủ: <strong className="text-rose-400">{botScore}</strong></span>
                <span className="text-rose-400 font-mono text-[10px]">{gameMode === "pvp" ? "LIVE PVP" : "AI"}</span>
              </div>
            </div>
          </div>

          {/* Question Box */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="space-y-2">
              <div className="text-xs uppercase font-extrabold tracking-wider text-rose-400">
                Câu hỏi đối kháng:
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
                <ChemFormula content={currentQ.question} className="font-bold" />
              </h3>
            </div>

            {/* 4 Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentQ.options.map((opt, idx) => {
                let btnStyle = "bg-slate-800/80 border-slate-700/80 hover:bg-slate-700/80 text-slate-200";

                if (isAnswerRevealed) {
                  if (idx === currentQ.correctIndex) {
                    btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-lg shadow-emerald-500/20";
                  } else if (idx === selectedOption) {
                    btnStyle = "bg-rose-500/20 border-rose-500 text-rose-300 font-bold";
                  } else {
                    btnStyle = "bg-slate-800/30 border-slate-800 text-slate-500 opacity-50";
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswerRevealed}
                    onClick={() => handlePlayerAnswer(idx)}
                    className={`p-4 rounded-2xl border text-left text-sm transition transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-900/90 border border-slate-700 font-mono font-bold text-xs text-[#00F5D4] flex items-center justify-center shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="min-w-0">
                        <ChemFormula content={opt} />
                      </span>
                    </span>
                    {isAnswerRevealed && idx === currentQ.correctIndex && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                    {isAnswerRevealed && idx === selectedOption && idx !== currentQ.correctIndex && (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswerRevealed && (
              <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs animate-in fade-in">
                <strong>💡 Giải thích nhanh:</strong>{" "}
                <ChemFormula content={currentQ.explanation} />
              </div>
            )}
          </div>

          {/* Activity Ticker */}
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-xs space-y-1.5">
            <div className="font-semibold text-slate-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Nhật ký trận đấu realtime:</span>
            </div>
            {battleLogs.map((log, i) => (
              <div key={i} className="text-slate-300 font-mono text-[11px] truncate">
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GAME OVER SCREEN */}
      {gameState === "gameover" && (
        <div className="max-w-xl mx-auto rounded-3xl bg-slate-900/95 border border-slate-800 p-6 sm:p-8 space-y-6 text-center shadow-2xl animate-in zoom-in-95">
          {playerHp > botHp || playerScore > botScore ? (
            <div className="space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-emerald-400 mx-auto flex items-center justify-center text-slate-900 shadow-xl shadow-amber-500/20">
                <Trophy className="w-10 h-10 animate-bounce" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                🎉 BẠN ĐÃ CHIẾN THẮNG!
              </h2>
              <p className="text-sm text-emerald-400 font-semibold">
                {gameMode === "pvp" ? `Bạn đã vượt qua ${activeOpponentName}!` : "Bạn đã áp đảo AI bằng kiến thức hóa học chuẩn xác!"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center text-slate-400">
                <Shield className="w-10 h-10" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                TRẬN ĐẤU KẾT THÚC
              </h2>
              <p className="text-sm text-slate-400">
                {gameMode === "pvp" ? `${activeOpponentName} đã thắng trận này. Hãy tái đấu để phục thù!` : "Luyện thêm vài trận nữa để khắc chế các bẫy câu hỏi nhé!"}
              </p>
            </div>
          )}

          {/* Scores Overview */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700 text-left">
            <div>
              <div className="text-[11px] text-slate-400">Điểm của bạn</div>
              <div className="text-2xl font-black text-teal-400">{playerScore}</div>
              <div className="text-[11px] text-slate-400 mt-1">HP: {playerHp}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{activeOpponentName}</div>
              <div className="text-2xl font-black text-rose-400">{botScore}</div>
              <div className="text-[11px] text-slate-400 mt-1">HP: {botHp}%</div>
            </div>
          </div>

          {/* Reward Alert */}
          <div className="p-4 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-[#00F5D4] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              <span className="font-bold text-sm">Phần thưởng thi đấu</span>
            </div>
            <div className="text-lg font-black">+{earnedXp} XP Nguyên Tố</div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                if (gameMode === "pvp" && isHost) {
                  handleHostStart();
                } else {
                  startMatch();
                }
              }}
              className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tái Đấu Ngay</span>
            </button>
            <button
              onClick={() => {
                setGameState("lobby");
                setRoomCode("");
              }}
              className="flex-1 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition cursor-pointer"
            >
              Về Phòng Chờ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
