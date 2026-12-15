import type { LucideIcon } from "lucide-react";
import {
  Zap,
  Scale,
  Atom,
  Flame,
  ShieldAlert,
  Compass,
} from "lucide-react";

export interface AiActionChip {
  label: string;
  href: string;
  type?: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  time: string;
  personaAvatar?: string;
  personaName?: string;
  actions?: AiActionChip[];
  toolsUsed?: string[];
}

export interface ScientistPersona {
  id: string;
  name: string;
  role: string;
  avatar: string;
  badgeColor: string;
  intro: string;
}

export const SCIENTIST_PERSONAS: ScientistPersona[] = [
  {
    id: "socratic",
    name: "Thầy Socratic",
    role: "Cố vấn tư duy 4 định luật",
    avatar: "So",
    badgeColor: "border-accent/30 bg-accent-soft text-accent-ink",
    intro: `Xin chào em. Thầy là **Giáo sư Hóa học Socratic ChemVerse VN**.
Thầy có thể giải đáp toàn diện các chủ đề Hóa học THPT (Lớp 10, 11, 12). Em đang thắc mắc bài toán, cơ chế phản ứng hay câu hỏi lý thuyết nào? Hãy nhập ngay bên dưới.`,
  },
  {
    id: "mendeleev",
    name: "Dmitri Mendeleev",
    role: "Cha đẻ Bảng tuần hoàn",
    avatar: "Md",
    badgeColor: "border-warning/30 bg-warning-soft text-warning-ink",
    intro: `Chào bạn trẻ. Ta là **Dmitri Ivanovich Mendeleev**.
Mọi bí ẩn của hóa học đều vận hành theo **Quy luật Tuần hoàn**. Hãy nói cho ta biết nguyên tố hay phản ứng nào đang làm bạn băn khoăn, ta sẽ chỉ ra trật tự của tự nhiên.`,
  },
  {
    id: "curie",
    name: "Marie Curie",
    role: "Nobel kép & Thực nghiệm",
    avatar: "Mc",
    badgeColor: "border-copper/30 bg-copper-soft text-copper-ink",
    intro: `Xin chào em. Cô là **Marie Curie**.
Khoa học đòi hỏi sự kiên nhẫn và lòng tôn trọng thực nghiệm. Cô sẽ đồng hành cùng em khám phá cấu trúc hạt nhân, liên kết electron và an toàn phòng thí nghiệm. Em muốn tìm hiểu điều gì hôm nay?`,
  },
  {
    id: "chembro",
    name: "Gen Z ChemBro",
    role: "Học bá giải thích đời sống",
    avatar: "Cb",
    badgeColor: "border-sodium/30 bg-sodium-soft text-sodium-ink",
    intro: `Chào bro. **ChemBro** đây.
Hóa học sẽ dễ nhớ hơn nhiều khi gắn với ví dụ đời sống. Đưa bài tập vào đây, tôi sẽ giải thích ngắn gọn và chỉ ra các bẫy hay gặp trong đề thi THPT 2025.`,
  },
];

export interface PromptCategory {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  prompts: string[];
}

export const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    id: "organic",
    label: "Hóa hữu cơ (12)",
    icon: Flame,
    color: "#C2410C",
    prompts: [
      "Làm sao phân biệt nhanh Glucose và Fructose bằng phản ứng hóa học?",
      "Phương pháp giải bài toán thủy phân hỗn hợp Ester đơn chức và Ester của Phenol?",
      "Quy tắc gọi tên danh pháp IUPAC mới cho Ester, Amine và Amino Acid?",
      "Phân biệt tơ thiên nhiên, tơ bán tổng hợp (nhân tạo) và tơ tổng hợp trong đề thi?",
    ],
  },
  {
    id: "metal-elec",
    label: "Kim loại & điện hóa (12)",
    icon: Zap,
    color: "#0F766E",
    prompts: [
      "Thứ tự điện phân tại Cathode (-) và Anode (+) trong dung dịch chứa CuSO₄ và NaCl?",
      "Cách tính sức điện động chuẩn của pin điện hóa Galvani Zn-Cu và ý nghĩa cầu muối?",
      "Phân biệt ăn mòn hóa học và ăn mòn điện hóa: 3 điều kiện phát sinh dòng điện?",
      "Quy tắc alpha và cách xác định chiều phản ứng giữa 2 cặp oxi hóa - khử?",
    ],
  },
  {
    id: "equilibrium",
    label: "Cân bằng & dung dịch (11)",
    icon: Scale,
    color: "#1D4ED8",
    prompts: [
      "Nguyên lý Le Chatelier: Khi tăng áp suất hoặc nhiệt độ, cân bằng N₂ + 3H₂ ⇌ 2NH₃ chuyển dịch thế nào?",
      "Cách tính pH của dung dịch đệm và acid/base yếu theo hằng số phân ly Ka, Kb?",
      "Nhận biết các ion và phân tử lưỡng tính theo thuyết Brønsted - Lowry thường gặp trong đề thi?",
      "Cơ chế hóa học hình thành hiện tượng Mưa acid từ SO₂ và khí thải NOₓ?",
    ],
  },
  {
    id: "general-10",
    label: "Nguyên tử & Enthalpy (10)",
    icon: Atom,
    color: "#7E22CE",
    prompts: [
      "Cách viết cấu hình electron của nguyên tử và các ion Fe²⁺, Fe³⁺, Cr³⁺, Cu⁺?",
      "Công thức tính biến thiên Enthalpy chuẩn ΔᵣH° theo nhiệt tạo thành và năng lượng liên kết Eb?",
      "5 yếu tố làm thay đổi tốc độ phản ứng: khi nào hằng số tốc độ k thay đổi?",
      "Bản chất liên kết hydrogen và vì sao nước sôi ở 100°C trong khi H₂S sôi ở -60°C?",
    ],
  },
  {
    id: "traps-2025",
    label: "Bẫy đề thi Đúng/Sai 2025",
    icon: ShieldAlert,
    color: "#BE123C",
    prompts: [
      "Chỉ ra các bẫy câu hỏi Đúng/Sai về tính chất của chất béo và xà phòng trong nước cứng?",
      "Các phát biểu lừa về carbohydrate: thủy phân cellulose, phản ứng màu iodine của tinh bột?",
      "Bẫy thụ động hóa của Al, Fe, Cr trong HNO₃ và H₂SO₄ đặc nguội: khi nào phản ứng vẫn xảy ra?",
      "Bẫy phát biểu về polymer: phân loại chất dẻo nhiệt rắn bakelite và tơ polyamide?",
    ],
  },
  {
    id: "conservation",
    label: "4 Định luật bảo toàn",
    icon: Compass,
    color: "#15803D",
    prompts: [
      "Làm sao áp dụng bảo toàn electron cho bài toán sắt và oxit sắt tác dụng với HNO₃?",
      "Phương pháp giải nhanh thủy phân ester bằng bảo toàn khối lượng?",
      "Bảo toàn nguyên tố Oxygen trong phản ứng khử oxit kim loại bằng CO/H₂?",
      "Bảo toàn điện tích trong dung dịch: cách chặn khoảng số mol và giải bài toán kết tủa?",
    ],
  },
];

export const REDOX_PRESETS = [
  { label: "Fe₃O₄ + HNO₃", value: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O" },
  { label: "Cu + HNO₃ đặc", value: "Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O" },
  { label: "Cu + HNO₃ loãng", value: "Cu + HNO3(loãng) -> Cu(NO3)2 + NO + H2O" },
  { label: "Fe + H₂SO₄ đặc nóng", value: "Fe + H2SO4(đặc, nóng) -> Fe2(SO4)3 + SO2 + H2O" },
  { label: "KMnO₄ + HCl", value: "KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O" },
  { label: "Al + HNO₃ tạo NH₄NO₃", value: "Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O" },
  { label: "FeSO₄ + KMnO₄ + H₂SO₄", value: "FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O" },
];

export const CHAIN_PRESETS = [
  {
    start: "CH4 (Methane)",
    end: "CH3COOC2H5 (Ethyl acetate)",
    label: "CH₄ (Methane) → CH₃COOC₂H₅ (Ethyl acetate)",
  },
  {
    start: "C2H4 (Ethylene)",
    end: "Poly(vinyl chloride) (PVC)",
    label: "C₂H₄ (Ethylene) → Poly(vinyl chloride) (PVC)",
  },
  {
    start: "Tinh bột",
    end: "Cao su Buna",
    label: "Tinh bột → Cao su Buna",
  },
  {
    start: "FeS2 (Pyrite)",
    end: "Fe2(SO4)3",
    label: "FeS₂ (Pyrite) → Fe₂(SO₄)₃",
  },
];
