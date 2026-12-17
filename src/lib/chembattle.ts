/**
 * CHEMVERSE VN — CHEMBATTLE SHARED DOMAIN LOGIC
 * Single source of truth for questions, deterministic deck shuffling,
 * combo/damage calculations, server-authoritative answer evaluation,
 * and public room projection (hiding `seed`, `correctIndex`, `explanation`).
 */

export interface ChemQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PublicBattleQuestion {
  index: number;
  question: string;
  options: string[];
}

export type BotDifficulty = "easy" | "medium" | "hard";
export type GameMode = "bot" | "pvp";

export interface RoomPlayerSummary {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  score: number;
  combo: number;
  currentQIndex: number;
  ready?: boolean;
  lastActive?: number;
}

export interface BattlePlayer {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  score: number;
  combo: number;
  currentQIndex: number;
  ready: boolean;
  lastActive: number;
}

export interface BattleRoom {
  code: string;
  hostId: string;
  seed: number;
  version: number;
  status: "waiting" | "in-battle" | "finished";
  createdAt: number;
  startedAt: number | null;
  durationSeconds: number;
  players: Record<string, BattlePlayer>;
  winnerId: string | null;
}

export interface PublicBattleRoom {
  code: string;
  hostId: string;
  status: "waiting" | "in-battle" | "finished";
  version: number;
  createdAt: number;
  startedAt: number | null;
  durationSeconds: number;
  endsAt: number | null;
  serverNow: number;
  players: Record<string, BattlePlayer>;
  winnerId: string | null;
  currentQuestion: PublicBattleQuestion | null;
}

export interface BattleAnswerFeedback {
  questionIndex: number;
  selectedOption: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  damageDealt: number;
  selfDamage: number;
  scoreGained: number;
  combo: number;
  multiplier: number;
}

export type EvaluateBattleAnswerResult =
  | {
      ok: true;
      room: BattleRoom;
      answerFeedback: BattleAnswerFeedback;
    }
  | {
      ok: false;
      status: number;
      code:
        | "NOT_IN_ROOM"
        | "MATCH_NOT_ACTIVE"
        | "MATCH_EXPIRED"
        | "QUESTION_INDEX_MISMATCH"
        | "INVALID_OPTION";
      error: string;
      room?: BattleRoom;
    };

export const BATTLE_DURATION_SECONDS = 60;
export const BATTLE_INITIAL_HP = 100;
export const BATTLE_BASE_DAMAGE = 20;
export const BATTLE_BASE_SCORE = 100;
export const BATTLE_WRONG_SELF_DAMAGE = 10;
export const BATTLE_TIMEOUT_GRACE_MS = 1000;

export const BOT_CONFIGS: Record<
  BotDifficulty,
  { name: string; speed: number; accuracy: number; avatar: string }
> = {
  easy: { name: "Bot Oxygen (Tân binh)", speed: 10, accuracy: 0.65, avatar: "O₂" },
  medium: { name: "Bot Benzene (Chuyên Hóa)", speed: 7, accuracy: 0.8, avatar: "Bz" },
  hard: { name: "Bot Kim Cương (Bá Chủ QG)", speed: 4, accuracy: 0.95, avatar: "C" },
};

export function getComboMultiplier(comboStreak: number): number {
  if (comboStreak >= 5) return 3;
  if (comboStreak >= 3) return 2;
  return 1;
}

export function didPlayerWin(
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

export function resolveWinnerByStats(players: BattlePlayer[]): string | null {
  if (players.length < 2) return players[0]?.id ?? null;
  const [p1, p2] = players;

  if (p1.hp <= 0 && p2.hp > 0) return p2.id;
  if (p2.hp <= 0 && p1.hp > 0) return p1.id;
  if (p1.score !== p2.score) return p1.score > p2.score ? p1.id : p2.id;
  if (p1.hp !== p2.hp) return p1.hp > p2.hp ? p1.id : p2.id;
  return null;
}

export function mulberry32(seed: number): () => number {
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

export function buildShuffledDeck(
  questions: ChemQuestion[],
  seed: number
): ChemQuestion[] {
  const orderRng = mulberry32(seed || 1337);
  return shuffleWithRng(questions, orderRng).map((q, qPos) => {
    const optSeed =
      (seed ^
        Math.imul(q.id + 17, 2654435761) ^
        Math.imul(qPos + 3, 2246822519)) >>>
      0;
    const tagged = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const shuffledOptions = shuffleWithRng(tagged, mulberry32(optSeed));
    const newCorrectIndex = shuffledOptions.findIndex((o) => o.isCorrect);
    return {
      ...q,
      options: shuffledOptions.map((o) => o.text),
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    };
  });
}

export function getRoomEndsAt(room: Pick<BattleRoom, "startedAt" | "durationSeconds">): number | null {
  if (room.startedAt === null) return null;
  return room.startedAt + room.durationSeconds * 1000;
}

function cloneRoom(room: BattleRoom): BattleRoom {
  const clonedPlayers: Record<string, BattlePlayer> = {};
  for (const [id, player] of Object.entries(room.players)) {
    clonedPlayers[id] = { ...player };
  }
  return {
    ...room,
    players: clonedPlayers,
  };
}

/**
 * Pure server-authoritative answer evaluator.
 * Does not mutate `room`; returns a cloned room with incremented `version`
 * so Redis CAS retry loops can re-evaluate safely against fresh state.
 */
export function evaluateBattleAnswer(
  room: BattleRoom,
  userId: string,
  questionIndex: number,
  selectedOption: number,
  now: number = Date.now()
): EvaluateBattleAnswerResult {
  const existingPlayer = room.players[userId];
  if (!existingPlayer) {
    return {
      ok: false,
      status: 403,
      code: "NOT_IN_ROOM",
      error: "Bạn không thuộc phòng đấu này",
    };
  }

  if (room.status !== "in-battle") {
    return {
      ok: false,
      status: 409,
      code: "MATCH_NOT_ACTIVE",
      error: "Trận đấu hiện không ở trạng thái thi đấu.",
    };
  }

  const endsAt = getRoomEndsAt(room);
  if (endsAt !== null && now >= endsAt) {
    const expiredRoom = cloneRoom(room);
    expiredRoom.status = "finished";
    expiredRoom.winnerId = resolveWinnerByStats(Object.values(expiredRoom.players));
    expiredRoom.version = room.version + 1;
    return {
      ok: false,
      status: 409,
      code: "MATCH_EXPIRED",
      error: "Trận đấu đã hết giờ.",
      room: expiredRoom,
    };
  }

  if (!Number.isInteger(questionIndex) || questionIndex !== existingPlayer.currentQIndex) {
    return {
      ok: false,
      status: 409,
      code: "QUESTION_INDEX_MISMATCH",
      error: "Câu hỏi không khớp với tiến độ hiện tại hoặc đã được trả lời.",
    };
  }

  const deck = buildShuffledDeck(BATTLE_QUESTIONS, room.seed);
  const currentQ = deck[questionIndex % deck.length];

  if (
    !Number.isInteger(selectedOption) ||
    selectedOption < 0 ||
    selectedOption >= currentQ.options.length
  ) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_OPTION",
      error: "Đáp án lựa chọn không hợp lệ.",
    };
  }

  const nextRoom = cloneRoom(room);
  const self = nextRoom.players[userId];
  const opponent = Object.values(nextRoom.players).find((p) => p.id !== userId);
  const isCorrect = selectedOption === currentQ.correctIndex;

  let damageDealt = 0;
  let selfDamage = 0;
  let scoreGained = 0;
  let multiplier = 1;

  if (isCorrect) {
    self.combo += 1;
    multiplier = getComboMultiplier(self.combo);
    damageDealt = BATTLE_BASE_DAMAGE * multiplier;
    scoreGained = BATTLE_BASE_SCORE * multiplier;
    self.score += scoreGained;
    if (opponent) {
      opponent.hp = Math.max(0, opponent.hp - damageDealt);
    }
  } else {
    self.combo = 0;
    selfDamage = BATTLE_WRONG_SELF_DAMAGE;
    self.hp = Math.max(0, self.hp - selfDamage);
  }

  self.currentQIndex = questionIndex + 1;
  self.lastActive = now;
  nextRoom.version = room.version + 1;

  const pList = Object.values(nextRoom.players);
  if (pList.length === 2 && pList.some((p) => p.hp <= 0)) {
    nextRoom.status = "finished";
    nextRoom.winnerId = resolveWinnerByStats(pList);
  }

  return {
    ok: true,
    room: nextRoom,
    answerFeedback: {
      questionIndex,
      selectedOption,
      correctIndex: currentQ.correctIndex,
      isCorrect,
      explanation: currentQ.explanation,
      damageDealt,
      selfDamage,
      scoreGained,
      combo: self.combo,
      multiplier,
    },
  };
}

/**
 * Projects internal `BattleRoom` into a client-safe payload:
 * - Strips `seed` completely so clients cannot reconstruct future answers.
 * - Never exposes `correctIndex` or `explanation` in `currentQuestion`.
 */
export function toPublicBattleRoom(
  room: BattleRoom,
  viewerUserId: string,
  serverNow: number = Date.now()
): PublicBattleRoom {
  const viewer = room.players[viewerUserId];
  let currentQuestion: PublicBattleQuestion | null = null;

  if (room.status === "in-battle" && viewer) {
    const deck = buildShuffledDeck(BATTLE_QUESTIONS, room.seed);
    const q = deck[viewer.currentQIndex % deck.length];
    currentQuestion = {
      index: viewer.currentQIndex,
      question: q.question,
      options: [...q.options],
    };
  }

  const playersCopy: Record<string, BattlePlayer> = {};
  for (const [id, p] of Object.entries(room.players)) {
    playersCopy[id] = { ...p };
  }

  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    version: room.version,
    createdAt: room.createdAt,
    startedAt: room.startedAt,
    durationSeconds: room.durationSeconds,
    endsAt: getRoomEndsAt(room),
    serverNow,
    players: playersCopy,
    winnerId: room.winnerId,
    currentQuestion,
  };
}

export const BATTLE_QUESTIONS: ChemQuestion[] = [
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
