export interface ChemElementBadge {
  z: number;
  symbol: string;
  name: string;
  englishName: string;
  category: "nonmetal" | "noble" | "alkali" | "alkaline-earth" | "transition" | "post-transition" | "metalloid" | "halogen" | "lanthanide" | "actinide" | "superheavy";
  color: string;
  glowColor: string;
  minXp: number;
  funFact: string;
}

export interface AlchemistRank {
  name: string;
  titleEn: string;
  minLevel: number;
  color: string;
  icon: string;
  description: string;
}

// 12 mốc nguyên tố tiêu biểu trong hành trình tiến hóa 118 nguyên tố
export const KEYSTONE_ELEMENTS: ChemElementBadge[] = [
  {
    z: 1,
    symbol: "H",
    name: "Hydrogen",
    englishName: "Hydrogen",
    category: "nonmetal",
    color: "#38BDF8",
    glowColor: "rgba(56, 189, 248, 0.4)",
    minXp: 0,
    funFact: "Nguyên tố phổ biến nhất trong vũ trụ, khởi nguồn của mọi ngôi sao.",
  },
  {
    z: 2,
    symbol: "He",
    name: "Helium",
    englishName: "Helium",
    category: "noble",
    color: "#F472B6",
    glowColor: "rgba(244, 114, 182, 0.4)",
    minXp: 100,
    funFact: "Khí hiếm nhẹ hơn không khí, không cháy và trơ về mặt hóa học.",
  },
  {
    z: 6,
    symbol: "C",
    name: "Carbon",
    englishName: "Carbon",
    category: "nonmetal",
    color: "#10B981",
    glowColor: "rgba(16, 185, 129, 0.4)",
    minXp: 300,
    funFact: "Xương sống của sự sống hữu cơ, từ than chì mềm đến kim cương siêu cứng.",
  },
  {
    z: 8,
    symbol: "O",
    name: "Oxygen",
    englishName: "Oxygen",
    category: "nonmetal",
    color: "#EF4444",
    glowColor: "rgba(239, 68, 68, 0.4)",
    minXp: 600,
    funFact: "Duy trì sự sống và phản ứng cháy, chiếm 21% thể tích khí quyển Trái Đất.",
  },
  {
    z: 11,
    symbol: "Na",
    name: "Sodium",
    englishName: "Sodium",
    category: "alkali",
    color: "#F59E0B",
    glowColor: "rgba(245, 158, 11, 0.4)",
    minXp: 1000,
    funFact: "Kim loại kiềm hoạt động mạnh, bốc cháy rực rỡ với ngọn lửa màu vàng khi gặp nước.",
  },
  {
    z: 17,
    symbol: "Cl",
    name: "Chlorine",
    englishName: "Chlorine",
    category: "halogen",
    color: "#84CC16",
    glowColor: "rgba(132, 204, 22, 0.4)",
    minXp: 1500,
    funFact: "Halogen có tính oxi hóa mạnh, khử trùng nước sinh hoạt và tạo muối ăn NaCl.",
  },
  {
    z: 26,
    symbol: "Fe",
    name: "Sắt",
    englishName: "Iron",
    category: "transition",
    color: "#94A3B8",
    glowColor: "rgba(148, 163, 184, 0.4)",
    minXp: 2200,
    funFact: "Cốt lõi của nền văn minh công nghiệp và trung tâm phân tử Hemoglobin vận chuyển oxygen trong máu.",
  },
  {
    z: 29,
    symbol: "Cu",
    name: "Đồng",
    englishName: "Copper",
    category: "transition",
    color: "#FB923C",
    glowColor: "rgba(251, 146, 60, 0.4)",
    minXp: 3000,
    funFact: "Dẫn điện và dẫn nhiệt xuất sắc, tạo ngọn lửa màu xanh lục đặc trưng trong pháo hoa.",
  },
  {
    z: 47,
    symbol: "Ag",
    name: "Bạc",
    englishName: "Silver",
    category: "transition",
    color: "#E2E8F0",
    glowColor: "rgba(226, 232, 240, 0.5)",
    minXp: 4000,
    funFact: "Kim loại dẫn điện tốt nhất thế giới, làm sáng bóng các bề mặt tráng gương tráng ruột phích.",
  },
  {
    z: 79,
    symbol: "Au",
    name: "Vàng",
    englishName: "Gold",
    category: "transition",
    color: "#FBBF24",
    glowColor: "rgba(251, 191, 36, 0.6)",
    minXp: 5500,
    funFact: "Kim loại quý trơ tuyệt đối, không bị oxi hóa trong không khí và acid thông thường.",
  },
  {
    z: 92,
    symbol: "U",
    name: "Uranium",
    englishName: "Uranium",
    category: "actinide",
    color: "#A855F7",
    glowColor: "rgba(168, 85, 247, 0.6)",
    minXp: 7500,
    funFact: "Nguyên tố phóng xạ tự nhiên nặng nhất, cung cấp năng lượng hạt nhân khổng lồ cho tương lai.",
  },
  {
    z: 118,
    symbol: "Og",
    name: "Oganesson",
    englishName: "Oganesson",
    category: "superheavy",
    color: "#00F5D4",
    glowColor: "rgba(0, 245, 212, 0.8)",
    minXp: 10000,
    funFact: "Nguyên tố cuối cùng của Bảng Tuần Hoàn, đỉnh cao giả kim của nhân loại thời hiện đại.",
  },
];

export const ALCHEMIST_RANKS: AlchemistRank[] = [
  {
    name: "Tập Sự Giả Kim",
    titleEn: "Novice Alchemist",
    minLevel: 1,
    color: "#94A3B8",
    icon: "🧪",
    description: "Vừa bước chân vào thế giới nguyên tử và phản ứng hóa học.",
  },
  {
    name: "Nhà Thực Nghiệm",
    titleEn: "Lab Experimenter",
    minLevel: 6,
    color: "#38BDF8",
    icon: "🔬",
    description: "Thành thạo cân bằng phản ứng và nhận biết các chất cơ bản.",
  },
  {
    name: "Bậc Thầy Liên Kết",
    titleEn: "Bonder Specialist",
    minLevel: 17,
    color: "#10B981",
    icon: "⚛️",
    description: "Làm chủ cấu trúc electron, lai hóa orbital và hình học VSEPR.",
  },
  {
    name: "Chuyên Gia Tổng Hợp",
    titleEn: "Synthesis Master",
    minLevel: 29,
    color: "#FB923C",
    icon: "⚡",
    description: "Khống chế dòng electron điện hóa, pin Galvani và chuỗi phản ứng hữu cơ.",
  },
  {
    name: "Đại Giả Kim Sư Vàng",
    titleEn: "Golden Alchemist",
    minLevel: 79,
    color: "#FBBF24",
    icon: "👑",
    description: "Luyện đề bất bại, nhìn thấu mọi bẫy đề thi Tốt nghiệp THPT.",
  },
  {
    name: "Thần Thoại Siêu Nặng",
    titleEn: "Cosmic Chem Master",
    minLevel: 118,
    color: "#00F5D4",
    icon: "🌌",
    description: "Chinh phục đỉnh cao 118 nguyên tố, giải cứu mọi bí ẩn của hóa học.",
  },
];

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  icon: string;
  completed: boolean;
  link: string;
}

export const DEFAULT_DAILY_QUESTS: DailyQuest[] = [
  {
    id: "quest-3d",
    title: "Khám phá Phân tử 3D",
    description: "Xoay và tương tác với ít nhất 1 phân tử 3D trong không gian WebGL.",
    xpReward: 80,
    icon: "Atom",
    completed: false,
    link: "/student/molecular-3d",
  },
  {
    id: "quest-battle",
    title: "Thách đấu ChemBattle 1v1",
    description: "Tham gia 1 trận đối kháng Hóa học 60s để rèn phản xạ nhận biết chất.",
    xpReward: 120,
    icon: "Swords",
    completed: false,
    link: "/student/chembattle",
  },
  {
    id: "quest-lab",
    title: "Vận hành Phòng Thí Nghiệm Ảo",
    description: "Thực hiện 1 thí nghiệm điện hóa hoặc chuẩn độ trong Virtual Lab.",
    xpReward: 100,
    icon: "FlaskConical",
    completed: false,
    link: "/student/virtual-lab",
  },
  {
    id: "quest-ai",
    title: "Hỏi Gia Sư AI Socratic",
    description: "Thảo luận 1 thắc mắc với Marie Curie hoặc Dmitri Mendeleev.",
    xpReward: 50,
    icon: "Bot",
    completed: false,
    link: "/student/ai-tutor",
  },
];

export const DEFAULT_STARTING_XP = 0;

export type XpSourceType =
  | "LESSON_COMPLETE"
  | "EXAM_SUBMIT"
  | "DAILY_QUEST"
  | "CHEMBATTLE";

export const XP_REWARDS = {
  LESSON_COMPLETE: 60,
  EXAM_SUBMIT_BASE: 50,
  EXAM_SUBMIT_PER_POINT: 10,
  EXAM_SUBMIT_MAX: 150,
  CHEMBATTLE_MATCH_MAX: 120,
} as const;

export const DAILY_XP_CAPS = {
  EXAM_SUBMIT: 400,
  CHEMBATTLE: 300,
} as const;

export interface ElementProgress {
  currentElement: ChemElementBadge;
  nextElement: ChemElementBadge | null;
  level: number;
  progressPercent: number;
  xpInCurrentTier: number;
  xpNeededForNextTier: number;
  currentRank: AlchemistRank;
}

export interface GamificationSnapshot {
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null;
  todayDateKey: string;
  dailyQuests: DailyQuest[];
  elementProgress: ElementProgress;
  completedLessonSlugs: string[];
  completedLessonCount: number;
}

const VIETNAM_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Chuẩn hóa ngày học tập theo múi giờ Việt Nam (Asia/Ho_Chi_Minh) -> "YYYY-MM-DD",
 * đảm bảo đồng nhất giữa server UTC (Vercel/Docker) và đồng hồ học sinh Việt Nam.
 */
export function getVietnamDateKey(now: Date = new Date()): string {
  return VIETNAM_DATE_FORMATTER.format(now);
}

/**
 * Trừ đúng 1 ngày lịch từ khóa ngày "YYYY-MM-DD" bằng số học UTC thuần (không lệch DST/TZ).
 */
export function getPreviousVietnamDateKey(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) {
    throw new Error(`Invalid Vietnam date key: ${dateKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const prev = new Date(Date.UTC(year, month - 1, day) - 86_400_000);
  const y = prev.getUTCFullYear();
  const m = String(prev.getUTCMonth() + 1).padStart(2, "0");
  const d = String(prev.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildDailyQuestsWithCompletions(
  completedQuestIds: Iterable<string>
): DailyQuest[] {
  const completedSet = new Set(completedQuestIds);
  return DEFAULT_DAILY_QUESTS.map((quest) => ({
    ...quest,
    completed: completedSet.has(quest.id),
  }));
}

export function computeNextStreak(
  prev: {
    currentStreak: number;
    longestStreak: number;
    lastStudyDate: string | null;
  },
  todayKey: string
): {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string;
} {
  const safeCurrent = Math.max(0, Math.floor(prev.currentStreak || 0));
  const safeLongest = Math.max(0, Math.floor(prev.longestStreak || 0));

  if (prev.lastStudyDate === todayKey) {
    const currentStreak = Math.max(1, safeCurrent);
    return {
      currentStreak,
      longestStreak: Math.max(safeLongest, currentStreak),
      lastStudyDate: todayKey,
    };
  }

  const yesterdayKey = getPreviousVietnamDateKey(todayKey);
  if (prev.lastStudyDate === yesterdayKey) {
    const currentStreak = safeCurrent + 1;
    return {
      currentStreak,
      longestStreak: Math.max(safeLongest, currentStreak),
      lastStudyDate: todayKey,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(safeLongest, 1),
    lastStudyDate: todayKey,
  };
}

export function calculateExamSubmitXp(totalScore: number): number {
  const safeScore = Number.isFinite(totalScore) ? Math.max(0, totalScore) : 0;
  return Math.min(
    XP_REWARDS.EXAM_SUBMIT_MAX,
    XP_REWARDS.EXAM_SUBMIT_BASE + Math.round(safeScore * XP_REWARDS.EXAM_SUBMIT_PER_POINT)
  );
}

export function calculateBattleXp(correctCount: number, maxCombo: number): number {
  const safeCorrect = Number.isFinite(correctCount) ? Math.floor(correctCount) : 0;
  const safeCombo = Number.isFinite(maxCombo) ? Math.floor(maxCombo) : 0;
  const clampedCorrect = Math.min(20, Math.max(0, safeCorrect));
  const clampedCombo = Math.min(20, Math.max(0, safeCombo));
  return Math.min(
    XP_REWARDS.CHEMBATTLE_MATCH_MAX,
    clampedCorrect * 10 + clampedCombo * 5
  );
}

const XP_STORAGE_PREFIX = "chemverse_student_xp_v1";
const QUESTS_STORAGE_PREFIX = "chemverse_student_quests_v1";
const ACTIVE_UID_STORAGE_KEY = "chemverse_active_gamification_uid";

let activeGamificationUserId: string | null = null;

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function setActiveGamificationUser(userId?: string | null): void {
  const clean = userId?.trim() || null;
  activeGamificationUserId = clean;
  if (typeof window !== "undefined") {
    try {
      if (clean) {
        localStorage.setItem(ACTIVE_UID_STORAGE_KEY, clean);
      } else {
        localStorage.removeItem(ACTIVE_UID_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures
    }
  }
}

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function resolveGamificationUserId(explicitUserId?: string): string {
  if (explicitUserId && explicitUserId.trim()) {
    return explicitUserId.trim();
  }
  if (activeGamificationUserId) {
    return activeGamificationUserId;
  }
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(ACTIVE_UID_STORAGE_KEY);
      if (stored && stored.trim()) {
        return stored.trim();
      }
    } catch {
      // Ignore storage failures
    }
  }
  return "guest";
}

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function getXpStorageKey(userId?: string): string {
  return `${XP_STORAGE_PREFIX}_${resolveGamificationUserId(userId)}`;
}

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function getQuestsStorageKey(userId?: string): string {
  return `${QUESTS_STORAGE_PREFIX}_${resolveGamificationUserId(userId)}`;
}

/** @deprecated Use getVietnamDateKey() for timezone-safe server/client date keys. */
export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function getStudentXp(userId?: string): number {
  if (typeof window === "undefined") return 350;
  try {
    const key = getXpStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, "350");
      return 350;
    }
    const parsed = parseInt(raw, 10);
    return isNaN(parsed) ? 350 : parsed;
  } catch {
    return 350;
  }
}

/** @deprecated Legacy localStorage gamification helper; will be removed in Wave 2 DB sync. */
export function addStudentXp(amount: number, userId?: string): number {
  if (typeof window === "undefined") return 350;
  try {
    const key = getXpStorageKey(userId);
    const current = getStudentXp(userId);
    const updated = Math.max(0, current + amount);
    localStorage.setItem(key, updated.toString());
    window.dispatchEvent(
      new CustomEvent("chemverse-xp-updated", {
        detail: { xp: updated, added: amount, userId: resolveGamificationUserId(userId) },
      })
    );
    return updated;
  } catch {
    return 350;
  }
}

export function getElementProgress(xp: number): ElementProgress {
  let currentIdx = 0;
  for (let i = 0; i < KEYSTONE_ELEMENTS.length; i++) {
    if (xp >= KEYSTONE_ELEMENTS[i].minXp) {
      currentIdx = i;
    } else {
      break;
    }
  }

  const currentElement = KEYSTONE_ELEMENTS[currentIdx];
  const nextElement = currentIdx < KEYSTONE_ELEMENTS.length - 1 ? KEYSTONE_ELEMENTS[currentIdx + 1] : null;

  let progressPercent = 100;
  const xpInCurrentTier = xp - currentElement.minXp;
  let xpNeededForNextTier = 0;

  if (nextElement) {
    const tierSpan = nextElement.minXp - currentElement.minXp;
    xpNeededForNextTier = tierSpan;
    progressPercent = Math.min(100, Math.max(0, Math.round((xpInCurrentTier / tierSpan) * 100)));
  }

  // Determine Rank
  let currentRank = ALCHEMIST_RANKS[0];
  for (const rank of ALCHEMIST_RANKS) {
    if (currentElement.z >= rank.minLevel) {
      currentRank = rank;
    }
  }

  return {
    currentElement,
    nextElement,
    level: currentElement.z,
    progressPercent,
    xpInCurrentTier,
    xpNeededForNextTier,
    currentRank,
  };
}

interface StoredDailyQuests {
  date: string;
  quests: DailyQuest[];
}

function buildFreshQuests(): DailyQuest[] {
  return DEFAULT_DAILY_QUESTS.map((q) => ({ ...q, completed: false }));
}

/** @deprecated Legacy localStorage gamification helper; use buildDailyQuestsWithCompletions + DB API. */
export function getDailyQuests(userId?: string, todayOverride?: string): DailyQuest[] {
  const today = todayOverride || getTodayDateString();
  if (typeof window === "undefined") return buildFreshQuests();
  try {
    const key = getQuestsStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const fresh = buildFreshQuests();
      localStorage.setItem(key, JSON.stringify({ date: today, quests: fresh } satisfies StoredDailyQuests));
      return fresh;
    }

    const parsed = JSON.parse(raw) as StoredDailyQuests | DailyQuest[];
    // Reset cleanly on a new day (or migrate legacy array format without date)
    if (Array.isArray(parsed) || !parsed || parsed.date !== today || !Array.isArray(parsed.quests)) {
      const fresh = buildFreshQuests();
      localStorage.setItem(key, JSON.stringify({ date: today, quests: fresh } satisfies StoredDailyQuests));
      return fresh;
    }

    // Merge with defaults in case quest list changed
    const completedSet = new Set(parsed.quests.filter((q) => q.completed).map((q) => q.id));
    return DEFAULT_DAILY_QUESTS.map((q) => ({
      ...q,
      completed: completedSet.has(q.id),
    }));
  } catch {
    return buildFreshQuests();
  }
}

/** @deprecated Legacy localStorage gamification helper; use POST /api/student/gamification/quest. */
export function completeQuest(
  questId: string,
  userId?: string,
  todayOverride?: string
): { reward: number; alreadyDone: boolean } {
  if (typeof window === "undefined") return { reward: 0, alreadyDone: true };
  const today = todayOverride || getTodayDateString();
  const quests = getDailyQuests(userId, today);
  const q = quests.find((item) => item.id === questId);
  if (!q || q.completed) {
    return { reward: 0, alreadyDone: true };
  }
  q.completed = true;
  localStorage.setItem(
    getQuestsStorageKey(userId),
    JSON.stringify({ date: today, quests } satisfies StoredDailyQuests)
  );
  addStudentXp(q.xpReward, userId);
  return { reward: q.xpReward, alreadyDone: false };
}
