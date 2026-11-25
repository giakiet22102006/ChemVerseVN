"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Swords,
  Trophy,
  Zap,
  Flame,
  Shield,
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
  Play,
  RotateCcw,
  Users,
  Copy,
  DoorOpen,
  LogOut,
} from "lucide-react";
import { addStudentXp, completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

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
      "$\\ce{Ag+}$ (Silver ion)",
      "$\\ce{Cu^{2+}}$ (Copper(II) ion)",
      "$\\ce{Fe^{2+}}$ (Iron(II) ion)",
      "$\\ce{Zn^{2+}}$ (Zinc ion)",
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
  {
    id: 11,
    question: "Tên gọi theo danh pháp IUPAC của ester $\\ce{CH3COOC2H5}$ là gì?",
    options: [
      "Ethyl ethanoate",
      "Methyl propanoate",
      "Methyl ethanoate",
      "Ethyl methanoate",
    ],
    correctIndex: 0,
    explanation: "Gốc alcohol là ethyl ($-\\ce{C2H5}$) và gốc acid là ethanoate ($\\ce{CH3COO-}$) -> Ethyl ethanoate.",
  },
  {
    id: 12,
    question: "Kim loại nào sau đây bị thụ động hóa trong dung dịch $\\ce{HNO3}$ đặc, nguội?",
    options: [
      "$\\ce{Fe}$ và $\\ce{Al}$",
      "$\\ce{Cu}$ và $\\ce{Ag}$",
      "$\\ce{Zn}$ và $\\ce{Mg}$",
      "$\\ce{Na}$ và $\\ce{K}$",
    ],
    correctIndex: 0,
    explanation: "$\\ce{Al, Fe, Cr}$ tạo lớp màng oxide bền bảo vệ nên bị thụ động hóa trong $\\ce{HNO3}$ hoặc $\\ce{H2SO4}$ đặc, nguội.",
  },
  {
    id: 13,
    question: "Polymer nào sau đây được điều chế bằng phản ứng trùng ngưng?",
    options: [
      "Nylon-6,6",
      "Polyethylene (PE)",
      "Poly(vinyl chloride) (PVC)",
      "Polypropylene (PP)",
    ],
    correctIndex: 0,
    explanation: "Nylon-6,6 được tổng hợp bằng phản ứng trùng ngưng giữa hexamethylenediamine và adipic acid.",
  },
  {
    id: 14,
    question: "Dung dịch nào sau đây hòa tan được kết tủa $\\ce{AgCl}$ tạo phức chất tan?",
    options: [
      "Dung dịch $\\ce{NH3}$ dư",
      "Dung dịch $\\ce{HNO3}$ loãng",
      "Dung dịch $\\ce{NaNO3}$",
      "Dung dịch $\\ce{H2SO4}$ loãng",
    ],
    correctIndex: 0,
    explanation: "$\\ce{AgCl}$ tan trong dung dịch $\\ce{NH3}$ do tạo phức diamminesilver(I): $\\ce{[Ag(NH3)2]+}$.",
  },
  {
    id: 15,
    question: "Cho mẩu $\\ce{Na}$ kim loại vào dung dịch $\\ce{CuSO4}$, hiện tượng quan sát được là gì?",
    options: [
      "Sủi bọt khí $\\ce{H2}$ và xuất hiện kết tủa xanh lam $\\ce{Cu(OH)2}$",
      "Kim loại $\\ce{Cu}$ màu đỏ bám vào mẩu $\\ce{Na}$, không có khí",
      "Chỉ có khí màu nâu đỏ thoát ra",
      "Dung dịch chuyển sang màu tím đặc trưng",
    ],
    correctIndex: 0,
    explanation: "$\\ce{Na}$ phản ứng với $\\ce{H2O}$ trước tạo $\\ce{NaOH}$ và khí $\\ce{H2}$, sau đó $\\ce{OH-}$ kết tủa $\\ce{Cu^{2+}}$ thành $\\ce{Cu(OH)2}$.",
  },
  {
    id: 16,
    question: "Amino acid nào sau đây làm quỳ tím hóa xanh?",
    options: [
      "Lysine",
      "Glycine",
      "Alanine",
      "Glutamic acid",
    ],
    correctIndex: 0,
    explanation: "Lysine có 2 nhóm $-\\ce{NH2}$ và 1 nhóm $-\\ce{COOH}$ nên dung dịch có môi trường base, làm quỳ tím hóa xanh.",
  },
  {
    id: 17,
    question: "Ở trạng thái cơ bản, cấu hình electron của nguyên tử Iron ($\\ce{Fe}$, $Z = 26$) là:",
    options: [
      "$\\ce{[Ar]}3d^6 4s^2$",
      "$\\ce{[Ar]}3d^8$",
      "$\\ce{[Ar]}3d^5 4s^3$",
      "$\\ce{[Ar]}3d^7 4s^1$",
    ],
    correctIndex: 0,
    explanation: "Electron điền vào phân lớp $4s^2$ rồi đến $3d^6$, xếp lại theo lớp thành $\\ce{[Ar]}3d^6 4s^2$.",
  },
  {
    id: 18,
    question: "Nước cứng tạm thời chứa nhiều ion $\\ce{Ca^{2+}}$, $\\ce{Mg^{2+}}$ và anion nào?",
    options: [
      "$\\ce{HCO3-}$",
      "$\\ce{Cl-}$",
      "$\\ce{SO4^{2-}}$",
      "$\\ce{NO3-}$",
    ],
    correctIndex: 0,
    explanation: "Tính cứng tạm thời gây ra bởi muối hydrogencarbonate ($\\ce{Ca(HCO3)2, Mg(HCO3)2}$), có thể làm mềm bằng đun sôi.",
  },
  {
    id: 19,
    question: "Thuốc thử dùng để phân biệt Glucose và Fructose trong phòng thí nghiệm là:",
    options: [
      "Nước Bromine ($\\ce{Br2}$)",
      "Thuốc thử Tollens ($\\ce{AgNO3/NH3}$)",
      "Kết tủa $\\ce{Cu(OH)2}$ ở nhiệt độ thường",
      "Kim loại $\\ce{Na}$ khan",
    ],
    correctIndex: 0,
    explanation: "Glucose làm mất màu nước $\\ce{Br2}$ còn Fructose không phản ứng với nước $\\ce{Br2}$.",
  },
  {
    id: 20,
    question: "Phản ứng tỏa nhiệt có biến thiên enthalpy chuẩn ($\\Delta_r H^\\circ_{298}$) thỏa mãn điều kiện nào?",
    options: [
      "$\\Delta_r H^\\circ_{298} < 0$",
      "$\\Delta_r H^\\circ_{298} > 0$",
      "$\\Delta_r H^\\circ_{298} = 0$",
      "Luôn cần đun nóng liên tục",
    ],
    correctIndex: 0,
    explanation: "Phản ứng tỏa nhiệt giải phóng năng lượng ra môi trường nên có $\\Delta_r H^\\circ_{298} < 0$.",
  },
];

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
  const shuffledQuestions = shuffleWithRng(questions, orderRng);

  return shuffledQuestions.map((q, qPos) => {
    const optSeed = (seed ^ Math.imul(q.id + 17, 2654435761) ^ Math.imul(qPos + 3, 2246822519)) >>> 0;
    const optRng = mulberry32(optSeed);
    const tagged = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const shuffledOptions = shuffleWithRng(tagged, optRng);
    const newCorrectIndex = shuffledOptions.findIndex((o) => o.isCorrect);

    return {
      ...q,
      options: shuffledOptions.map((o) => o.text),
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    };
  });
}

function didPlayerWin(
  finalPlayerHp: number,
  finalBotHp: number,
  finalPlayerScore: number,
  finalBotScore: number
): boolean {
  if (finalPlayerHp <= 0) return false;
  if (finalBotHp <= 0) return true;
  return (
    finalPlayerScore > finalBotScore ||
    (finalPlayerScore === finalBotScore && finalPlayerHp >= finalBotHp)
  );
}

type BotDifficulty = "easy" | "medium" | "hard";
type GameMode = "bot" | "pvp";

interface RoomPlayerSummary {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  score: number;
  combo?: number;
  currentQIndex?: number;
}

export default function ChemBattlePage() {
  const { user } = useSessionGuard();
  const userIdRef = useRef<string | undefined>(undefined);
  userIdRef.current = user?.id;

  useEffect(() => {
    if (user?.id) setActiveGamificationUser(user.id);
  }, [user?.id]);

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
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayerSummary[]>([]);
  const [opponent, setOpponent] = useState<RoomPlayerSummary | null>(null);

  // Match stats & deck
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
  const gameStateRef = useRef(gameState);
  const gameModeRef = useRef<GameMode>(gameMode);
  const roomCodeRef = useRef(roomCode);
  const isHostRef = useRef(isHost);
  const activeSeedRef = useRef<number>(0);
  const gameEndedRef = useRef(false);
  const answerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  playerHpRef.current = playerHp;
  botHpRef.current = botHp;
  playerScoreRef.current = playerScore;
  botScoreRef.current = botScore;
  comboStreakRef.current = comboStreak;
  currentQIndexRef.current = currentQIndex;
  gameStateRef.current = gameState;
  gameModeRef.current = gameMode;
  roomCodeRef.current = roomCode;
  isHostRef.current = isHost;

  // Cleanup AudioContext & pending timers on unmount
  useEffect(() => {
    return () => {
      if (answerTimerRef.current) clearTimeout(answerTimerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Reused single AudioContext Synthesizer
  const playBeep = useCallback(
    (type: "correct" | "wrong" | "combo" | "win") => {
      if (!soundEnabled || typeof window === "undefined") return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }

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
    },
    [soundEnabled]
  );

  // Bot Configs
  const botNames = {
    easy: { name: "Bot Oxygen (Tân binh)", speed: 10, accuracy: 0.65, avatar: "🟢" },
    medium: { name: "Bot Benzene (Chuyên Hóa)", speed: 7, accuracy: 0.8, avatar: "🟡" },
    hard: { name: "Bot Kim Cương (Bá Chủ QG)", speed: 4, accuracy: 0.95, avatar: "🔴" },
  };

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

      const oppName = oppNameOverride || opponent?.name || botNames[difficulty].name;
      setBattleLogs([`Trận đấu bắt đầu! Đối đầu cùng ${oppName}`]);
    },
    [difficulty, opponent?.name]
  );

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

  // Countdown timer in battle (reads latest refs to prevent stale closure)
  useEffect(() => {
    if (gameState !== "playing") return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (gameModeRef.current === "pvp" && roomCodeRef.current) {
            void (async () => {
              try {
                const res = await fetch("/api/student/chembattle/room", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "timeout",
                    code: roomCodeRef.current,
                    score: playerScoreRef.current,
                    combo: comboStreakRef.current,
                    currentQIndex: currentQIndexRef.current,
                  }),
                });
                const json = await res.json();
                if (json.ok && json.room) {
                  const list = Object.values(json.room.players) as RoomPlayerSummary[];
                  const me = list.find((p) =>
                    isHostRef.current ? p.id === json.room.hostId : p.id !== json.room.hostId
                  );
                  const opp = list.find((p) =>
                    isHostRef.current ? p.id !== json.room.hostId : p.id === json.room.hostId
                  );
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
                // Fallback to local ref values
              }
              endGame();
            })();
          } else {
            endGame();
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState, endGame]);

  // Bot simulation turns (Solo mode only)
  useEffect(() => {
    if (gameMode !== "bot" || gameState !== "playing" || isAnswerRevealed) return;
    const config = botNames[difficulty];
    const delay = (Math.random() * 2 + config.speed - 2) * 1000;

    const timer = setTimeout(() => {
      if (gameStateRef.current !== "playing" || isAnswerRevealed) return;
      const isCorrect = Math.random() < config.accuracy;
      if (isCorrect) {
        const dmg = 15;
        const nextHp = Math.max(0, playerHpRef.current - dmg);
        const nextBotScore = botScoreRef.current + 100;
        playerHpRef.current = nextHp;
        botScoreRef.current = nextBotScore;
        setPlayerHp(nextHp);
        setBotScore(nextBotScore);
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
  }, [currentQIndex, gameState, isAnswerRevealed, gameMode, difficulty]);

  // Helper to apply server room state cleanly for PVP
  const applyRoomSyncState = useCallback(
    (room: { hostId: string; status: string; seed?: number; players: Record<string, RoomPlayerSummary> }) => {
      const list = Object.values(room.players);
      setRoomPlayers(list);
      const me = list.find((p) => (isHostRef.current ? p.id === room.hostId : p.id !== room.hostId));
      const opp = list.find((p) => (isHostRef.current ? p.id !== room.hostId : p.id === room.hostId));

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
        const finalPHp = me?.hp ?? playerHpRef.current;
        const finalBHp = opp?.hp ?? botHpRef.current;
        const finalPScore = me?.score ?? playerScoreRef.current;
        const finalBScore = opp?.score ?? botScoreRef.current;
        endGame({ pHp: finalPHp, bHp: finalBHp, pScore: finalPScore, bScore: finalBScore });
      }
    },
    [endGame]
  );

  // PVP Heartbeat / Synchronization Polling (stable interval using refs)
  useEffect(() => {
    if (gameMode !== "pvp" || !roomCode) return;
    if (gameState !== "waiting-room" && gameState !== "playing" && gameState !== "gameover") return;

    const interval = setInterval(async () => {
      try {
        if (gameStateRef.current === "waiting-room" || gameStateRef.current === "gameover") {
          const res = await fetch(`/api/student/chembattle/room?code=${roomCode}`);
          const json = await res.json();
          if (json.ok && json.room) {
            const list = Object.values(json.room.players) as RoomPlayerSummary[];
            setRoomPlayers(list);
            const opp = list.find((p) =>
              isHostRef.current ? p.id !== json.room.hostId : p.id === json.room.hostId
            );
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
          const res = await fetch("/api/student/chembattle/room", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "sync",
              code: roomCode,
              score: playerScoreRef.current,
              combo: comboStreakRef.current,
              currentQIndex: currentQIndexRef.current,
            }),
          });
          const json = await res.json();
          if (json.ok && json.room) {
            applyRoomSyncState(json.room);
          }
        }
      } catch (err) {
        console.error("Room sync error:", err);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [gameMode, roomCode, gameState, startMatch, applyRoomSyncState]);

  // Check game over in Solo mode (or when local HP hits 0)
  useEffect(() => {
    if (gameState === "playing" && (playerHp <= 0 || botHp <= 0)) {
      endGame();
    }
  }, [playerHp, botHp, gameState, endGame]);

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
        const list = Object.values(json.room.players) as RoomPlayerSummary[];
        setRoomPlayers(list);
        const hostPlayer = list.find((p) => p.id === json.room.hostId) ?? null;
        setOpponent(hostPlayer);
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
      if (json.ok && json.room) {
        const list = Object.values(json.room.players) as RoomPlayerSummary[];
        const opp = list.find((p) => p.id !== json.room.hostId);
        if (opp) setOpponent(opp);
        startMatch(json.room.seed, opp?.name);
      } else {
        setRoomError(json.error || "Không thể bắt đầu trận");
      }
    } catch {
      setRoomError("Lỗi bắt đầu trận");
    }
  };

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
      const pts = 100 * multiplier;
      nextScore = playerScoreRef.current + pts;

      const nextBotHp = Math.max(0, botHpRef.current - dmg);
      botHpRef.current = nextBotHp;
      playerScoreRef.current = nextScore;
      setBotHp(nextBotHp);
      setPlayerScore(nextScore);

      if (nextStreak >= 3) {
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
      nextStreak = 0;
      comboStreakRef.current = 0;
      setComboStreak(0);
      playBeep("wrong");

      selfPenalty = 10;
      const nextPlayerHp = Math.max(0, playerHpRef.current - selfPenalty);
      playerHpRef.current = nextPlayerHp;
      setPlayerHp(nextPlayerHp);
      setBattleLogs((prev) => [
        `❌ Bạn trả lời SAI! Bị phản ứng phụ mất -${selfPenalty} HP!`,
        ...prev.slice(0, 4),
      ]);
    }

    if (gameModeRef.current === "pvp" && roomCodeRef.current) {
      void fetch("/api/student/chembattle/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "attack",
          code: roomCodeRef.current,
          damageDealt: dmg > 0 ? dmg : undefined,
          selfDamage: selfPenalty > 0 ? selfPenalty : undefined,
          score: nextScore,
          combo: nextStreak,
          currentQIndex: currentQIndexRef.current,
        }),
      })
        .then((res) => res.json())
        .then((json) => {
          if (json.ok && json.room) {
            applyRoomSyncState(json.room);
          }
        })
        .catch(() => {});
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

  const copyInviteLink = () => {
    if (typeof window !== "undefined" && roomCode) {
      const url = `${window.location.origin}/student/chembattle?room=${roomCode}`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  const currentQ = matchDeck[currentQIndex % matchDeck.length];
  const activeOpponentName = gameMode === "pvp" ? opponent?.name || "Bạn học (PVP)" : botNames[difficulty].name;
  const activeOpponentAvatar = gameMode === "pvp" ? opponent?.avatar || "⚡" : botNames[difficulty].avatar;

  return (
    <main className="min-h-screen bg-[#070B14] text-slate-100 p-4 sm:p-6 lg:p-8 pb-24 space-y-6">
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
          <div className="flex flex-wrap gap-2 pt-5 border-t border-slate-800/80 mt-5">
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
                  className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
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
            onClick={() => startMatch()}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 hover:from-rose-600 hover:to-amber-600 text-white font-black text-lg shadow-xl shadow-rose-500/30 transition transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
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
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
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
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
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
              className="flex-1 min-w-0 h-11 bg-slate-900/70 border border-slate-800 rounded-xl text-xs text-slate-300 font-mono outline-none px-3"
            />
            <button
              onClick={copyInviteLink}
              className="h-11 px-4 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>{copiedLink ? "Đã copy link!" : "Copy Link"}</span>
            </button>
          </div>

          {/* Players in room */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
            <div className="text-center p-3 rounded-xl bg-slate-900 border border-teal-500/40 space-y-1 min-w-0">
              <div className="text-2xl">🧪</div>
              <div className="font-bold text-sm text-white truncate">{roomPlayers[0]?.name || "Bạn (Host)"}</div>
              <span className="text-[10px] text-teal-400 font-semibold">● Đã sẵn sàng</span>
            </div>

            <div className="text-center p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1 min-w-0">
              <div className="text-2xl">{roomPlayers[1] ? "⚡" : "⏳"}</div>
              <div className="font-bold text-sm text-white truncate">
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
              className="px-4 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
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
            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-teal-400 min-w-0">
                  <User className="w-4 h-4 shrink-0" />
                  <span className="truncate">Bạn (Thí sinh)</span>
                </span>
                <span className="text-white shrink-0 whitespace-nowrap">{playerHp}/100 HP</span>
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
                    if (answerTimerRef.current) {
                      clearTimeout(answerTimerRef.current);
                      answerTimerRef.current = null;
                    }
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
            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-rose-400 min-w-0">
                  <span className="text-sm shrink-0">{activeOpponentAvatar}</span>
                  <span className="truncate">{activeOpponentName}</span>
                </span>
                <span className="text-white shrink-0 whitespace-nowrap">{botHp}/100 HP</span>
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
          {didWinMatch ? (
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
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 truncate">Điểm của bạn</div>
              <div className="text-2xl font-black text-teal-400">{playerScore}</div>
              <div className="text-[11px] text-slate-400 mt-1">HP: {playerHp}%</div>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 truncate">{activeOpponentName}</div>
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
            {gameMode === "pvp" && !isHost ? (
              <div className="flex-1 py-3.5 px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                <span>Chờ chủ phòng bấm Tái Đấu...</span>
              </div>
            ) : (
              <button
                onClick={() => {
                  if (gameMode === "pvp" && isHost) {
                    void handleHostStart();
                  } else {
                    startMatch();
                  }
                }}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tái Đấu Ngay</span>
              </button>
            )}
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
    </main>
  );
}
