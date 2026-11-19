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

const XP_STORAGE_KEY = "chemverse_student_xp_v1";
const QUESTS_STORAGE_KEY = "chemverse_student_quests_v1";

export function getStudentXp(): number {
  if (typeof window === "undefined") return 350;
  try {
    const raw = localStorage.getItem(XP_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(XP_STORAGE_KEY, "350");
      return 350;
    }
    const parsed = parseInt(raw, 10);
    return isNaN(parsed) ? 350 : parsed;
  } catch {
    return 350;
  }
}

export function addStudentXp(amount: number): number {
  if (typeof window === "undefined") return 350;
  try {
    const current = getStudentXp();
    const updated = Math.max(0, current + amount);
    localStorage.setItem(XP_STORAGE_KEY, updated.toString());
    window.dispatchEvent(new CustomEvent("chemverse-xp-updated", { detail: { xp: updated, added: amount } }));
    return updated;
  } catch {
    return 350;
  }
}

export function getElementProgress(xp: number): {
  currentElement: ChemElementBadge;
  nextElement: ChemElementBadge | null;
  level: number;
  progressPercent: number;
  xpInCurrentTier: number;
  xpNeededForNextTier: number;
  currentRank: AlchemistRank;
} {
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
  let xpInCurrentTier = xp - currentElement.minXp;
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

export function getDailyQuests(): DailyQuest[] {
  if (typeof window === "undefined") return DEFAULT_DAILY_QUESTS;
  try {
    const raw = localStorage.getItem(QUESTS_STORAGE_KEY);
    if (!raw) return DEFAULT_DAILY_QUESTS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_DAILY_QUESTS;
  }
}

export function completeQuest(questId: string): { reward: number; alreadyDone: boolean } {
  if (typeof window === "undefined") return { reward: 0, alreadyDone: true };
  const quests = getDailyQuests();
  const q = quests.find((item) => item.id === questId);
  if (!q || q.completed) {
    return { reward: 0, alreadyDone: true };
  }
  q.completed = true;
  localStorage.setItem(QUESTS_STORAGE_KEY, JSON.stringify(quests));
  addStudentXp(q.xpReward);
  return { reward: q.xpReward, alreadyDone: false };
}
