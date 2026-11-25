"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Send,
  Sparkles,
  Zap,
  Scale,
  Atom,
  Flame,
  HelpCircle,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  GitFork,
  ArrowRight,
  ShieldAlert,
  BookOpen,
  FlaskConical,
  Compass,
  PlusCircle,
  Database,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { RedoxStepSolution } from "@/lib/chem-redox";
import { completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

interface AiActionChip {
  label: string;
  href: string;
  type?: string;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  time: string;
  personaAvatar?: string;
  personaName?: string;
  actions?: AiActionChip[];
  toolsUsed?: string[];
}

const SCIENTIST_PERSONAS = [
  {
    id: "socratic",
    name: "Thầy Socratic",
    role: "Cố vấn tư duy 4 định luật",
    avatar: "🎓",
    badgeColor: "border-purple-500/50 bg-purple-500/15 text-purple-300",
    intro: `Xin chào em! Thầy là **Giáo sư Hóa học Socratic ChemVerse VN** 🧪.
Thầy có thể giải đáp **TOÀN DIỆN MỌI CHỦ ĐỀ** môn Hóa học THPT (Lớp 10, 11, 12). Em đang thắc mắc bài toán, cơ chế phản ứng hay câu hỏi lý thuyết nào? Hãy nhập ngay bên dưới nhé!`,
  },
  {
    id: "mendeleev",
    name: "Dmitri Mendeleev",
    role: "Cha đẻ Bảng tuần hoàn",
    avatar: "👴",
    badgeColor: "border-amber-500/50 bg-amber-500/15 text-amber-300",
    intro: `Chào bạn trẻ! Ta là **Dmitri Ivanovich Mendeleev** 📜.
Mọi bí ẩn của hóa học đều vận hành theo **Quy luật Tuần hoàn**. Hãy nói cho ta biết nguyên tố hay phản ứng nào đang làm ngươi băn khoăn, ta sẽ chỉ cho ngươi trật tự hoàn mỹ của tự nhiên!`,
  },
  {
    id: "curie",
    name: "Marie Curie",
    role: "Nobel kép & Thực nghiệm",
    avatar: "👩‍🔬",
    badgeColor: "border-teal-500/50 bg-teal-500/15 text-teal-300",
    intro: `Xin chào em! Cô là **Marie Curie** 🔬.
Khoa học đòi hỏi sự kiên nhẫn phi thường và lòng tôn trọng thực nghiệm. Cô sẽ đồng hành cùng em khám phá cấu trúc hạt nhân, liên kết electron và sự an toàn trong phòng thí nghiệm. Em muốn tìm hiểu điều gì hôm nay?`,
  },
  {
    id: "chembro",
    name: "Gen Z ChemBro",
    role: "Học bá chill & Meme hóa",
    avatar: "⚡",
    badgeColor: "border-rose-500/50 bg-rose-500/15 text-rose-300",
    intro: `Hế lô bro! **ChemBro** đây ⚡!
Hóa học không khó, chỉ tại bro chưa tìm đúng người "bật mood" thôi. Quăng bài tập vào đây, tôi giải thích bằng ví dụ đời sống, meme trà sữa và mách nước né sạch mọi bẫy đề thi THPT 2025!`,
  },
];

interface PromptCategory {
  id: string;
  label: string;
  icon: any;
  color: string;
  prompts: string[];
}

const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    id: "organic",
    label: "Hóa Hữu Cơ (12)",
    icon: Flame,
    color: "#F59E0B",
    prompts: [
      "Làm sao phân biệt nhanh Glucose và Fructose bằng phản ứng hóa học?",
      "Phương pháp giải bài toán thủy phân hỗn hợp Ester đơn chức và Ester của Phenol?",
      "Quy tắc gọi tên danh pháp IUPAC mới cho Ester, Amine và Amino Acid?",
      "Phân biệt tơ thiên nhiên, tơ bán tổng hợp (nhân tạo) và tơ tổng hợp trong đề thi?",
    ],
  },
  {
    id: "metal-elec",
    label: "Kim Loại & Điện Hóa (12)",
    icon: Zap,
    color: "#00F5D4",
    prompts: [
      "Thứ tự điện phân tại Cathode (-) và Anode (+) trong dung dịch chứa CuSO₄ và NaCl?",
      "Cách tính sức điện động chuẩn của pin điện hóa Galvani Zn-Cu và ý nghĩa cầu muối?",
      "Phân biệt ăn mòn hóa học và ăn mòn điện hóa: 3 điều kiện phát sinh dòng điện?",
      "Quy tắc alpha và cách xác định chiều phản ứng giữa 2 cặp oxi hóa - khử?",
    ],
  },
  {
    id: "equilibrium",
    label: "Cân Bằng & Dung Dịch (11)",
    icon: Scale,
    color: "#38BDF8",
    prompts: [
      "Nguyên lý Le Chatelier: Khi tăng áp suất hoặc nhiệt độ, cân bằng N₂ + 3H₂ ⇌ 2NH₃ chuyển dịch thế nào?",
      "Cách tính pH của dung dịch đệm và acid/base yếu theo hằng số phân ly Ka, Kb?",
      "Nhận biết các ion và phân tử lưỡng tính theo thuyết Brønsted - Lowry thường gặp trong đề thi?",
      "Cơ chế hóa học hình thành hiện tượng Mưa acid từ SO₂ và khí thải NOₓ?",
    ],
  },
  {
    id: "general-10",
    label: "Nguyên Tử & Enthalpy (10)",
    icon: Atom,
    color: "#8B5CF6",
    prompts: [
      "Cách viết cấu hình electron của nguyên tử và các ion Fe²⁺, Fe³⁺, Cr³⁺, Cu⁺?",
      "Công thức tính biến thiên Enthalpy chuẩn ΔᵣH° theo nhiệt tạo thành và năng lượng liên kết Eb?",
      "5 yếu tố làm thay đổi tốc độ phản ứng: khi nào hằng số tốc độ k thay đổi?",
      "Bản chất liên kết hydrogen và vì sao nước sôi ở 100°C trong khi H₂S sôi ở -60°C?",
    ],
  },
  {
    id: "traps-2025",
    label: "Bẫy Đề Thi Đúng/Sai 2025",
    icon: ShieldAlert,
    color: "#EC4899",
    prompts: [
      "Chỉ ra các bẫy câu hỏi Đúng/Sai về tính chất của chất béo và xà phòng trong nước cứng?",
      "Các phát biểu lừa về carbohydrate: thủy phân cellulose, phản ứng màu iodine của tinh bột?",
      "Bẫy thụ động hóa của Al, Fe, Cr trong HNO₃ và H₂SO₄ đặc nguội: khi nào phản ứng vẫn xảy ra?",
      "Bẫy phát biểu về polymer: phân loại chất dẻo nhiệt rắn bakelite và tơ polyamide?",
    ],
  },
  {
    id: "conservation",
    label: "4 Định Luật Bảo Toàn",
    icon: Compass,
    color: "#10B981",
    prompts: [
      "Làm sao áp dụng bảo toàn electron cho bài toán sắt và oxit sắt tác dụng với HNO₃?",
      "Phương pháp giải nhanh thủy phân ester bằng bảo toàn khối lượng?",
      "Bảo toàn nguyên tố Oxygen trong phản ứng khử oxit kim loại bằng CO/H₂?",
      "Bảo toàn điện tích trong dung dịch: cách chặn khoảng số mol và giải bài toán kết tủa?",
    ],
  },
];

const REDOX_PRESETS = [
  { label: "Fe₃O₄ + HNO₃", value: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O" },
  { label: "Cu + HNO₃ đặc", value: "Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O" },
  { label: "Cu + HNO₃ loãng", value: "Cu + HNO3(loãng) -> Cu(NO3)2 + NO + H2O" },
  { label: "Fe + H₂SO₄ đặc nóng", value: "Fe + H2SO4(đặc, nóng) -> Fe2(SO4)3 + SO2 + H2O" },
  { label: "KMnO₄ + HCl", value: "KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O" },
  { label: "Al + HNO₃ tạo NH₄NO₃", value: "Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O" },
  { label: "FeSO₄ + KMnO₄ + H₂SO₄", value: "FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O" },
];

export default function StudentAiTutorPage() {
  const { user } = useSessionGuard();
  const [activeTab, setActiveTab] = useState<"chat" | "chains" | "redox">("chat");

  useEffect(() => {
    if (user?.id) setActiveGamificationUser(user.id);
  }, [user?.id]);
  const [selectedCategory, setSelectedCategory] = useState<string>("organic");
  const [selectedPersona, setSelectedPersona] = useState<string>("socratic");

  const currentPersonaData =
    SCIENTIST_PERSONAS.find((p) => p.id === selectedPersona) || SCIENTIST_PERSONAS[0];

  // Chat state
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ai",
      text: SCIENTIST_PERSONAS[0].intro,
      time: "Vừa xong",
      personaAvatar: SCIENTIST_PERSONAS[0].avatar,
      personaName: SCIENTIST_PERSONAS[0].name,
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Hydrate persisted global conversation on mount
  useEffect(() => {
    let cancelled = false;
    const loadHistory = async () => {
      try {
        const res = await fetch("/api/student/ai-tutor?contextType=global", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json.ok || !json.conversation) return;

        setConversationId(json.conversation.id);
        const savedPersonaId = json.conversation.persona;
        const matchedPersona =
          SCIENTIST_PERSONAS.find((p) => p.id === savedPersonaId) ||
          SCIENTIST_PERSONAS[0];
        if (matchedPersona) {
          setSelectedPersona(matchedPersona.id);
        }

        if (Array.isArray(json.messages) && json.messages.length > 0) {
          const restored: ChatMessage[] = json.messages.map(
            (m: {
              id: string;
              sender: string;
              content: string;
              actions?: AiActionChip[];
              toolsUsed?: string[];
              createdAt?: string;
            }) => ({
              id: m.id,
              sender: m.sender === "user" ? "user" : "ai",
              text: m.content,
              time: m.createdAt
                ? new Date(m.createdAt).toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Đã lưu",
              personaAvatar: matchedPersona.avatar,
              personaName: matchedPersona.name,
              actions: Array.isArray(m.actions) ? m.actions : [],
              toolsUsed: Array.isArray(m.toolsUsed) ? m.toolsUsed : [],
            })
          );
          setMessages(restored);
        }
      } catch {
        // Ignore network/auth errors on initial hydration
      }
    };
    loadHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleNewConversation = () => {
    setConversationId(null);
    setMessages([
      {
        id: "welcome-" + Date.now(),
        sender: "ai",
        text: currentPersonaData.intro,
        time: "Vừa xong",
        personaAvatar: currentPersonaData.avatar,
        personaName: currentPersonaData.name,
      },
    ]);
  };

  const handleSelectPersona = (personaId: string) => {
    setSelectedPersona(personaId);
    const p = SCIENTIST_PERSONAS.find((item) => item.id === personaId);
    if (p) {
      setMessages((prev) => [
        ...prev,
        {
          id: "switch-" + Date.now(),
          sender: "ai",
          text: p.intro,
          time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
          personaAvatar: p.avatar,
          personaName: p.name,
        },
      ]);
    }
  };

  // Reaction Chain State
  const [startCompound, setStartCompound] = useState("CH4");
  const [targetCompound, setTargetCompound] = useState("Ethyl ethanoate (CH3COOC2H5)");
  const [chainResult, setChainResult] = useState<string | null>(null);
  const [isDesigningChain, setIsDesigningChain] = useState(false);

  // Redox Balancer state
  const [equationInput, setEquationInput] = useState("Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O");
  const [redoxSolution, setRedoxSolution] = useState<RedoxStepSolution | null>(null);
  const [redoxError, setRedoxError] = useState<string | null>(null);
  const [isBalancing, setIsBalancing] = useState(false);

  // Send Chat message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || userInput).trim();
    if (!text || isAiTyping) return;

    const userMsg: ChatMessage = {
      id: "user-" + Date.now(),
      sender: "user",
      text,
      time: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setUserInput("");
    setIsAiTyping(true);

    // Kích hoạt thưởng quest AI
    completeQuest("quest-ai", user?.id);

    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          conversationId,
          message: text,
          persona: selectedPersona,
          pageContext: {
            route: "/student/ai-tutor",
            entityType: "global",
          },
        }),
      });
      const json = await res.json();
      if (json.conversationId) {
        setConversationId(json.conversationId);
      }

      const aiReply = json.replyText || "Đã ghi nhận câu hỏi của bạn.";
      setMessages((prev) => [
        ...prev,
        {
          id: "ai-" + Date.now(),
          sender: "ai",
          text: aiReply,
          time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          personaAvatar: currentPersonaData.avatar,
          personaName: currentPersonaData.name,
          actions: Array.isArray(json.actions) ? json.actions : [],
          toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: "ai-err-" + Date.now(),
          sender: "ai",
          text: "Đã có gián đoạn kết nối tới AI Engine. Em hãy thử lại nhé!",
          time: new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      setIsAiTyping(false);
    }
  };

  // Run Reaction Chain Designer
  const handleDesignChain = async () => {
    if (!startCompound.trim() || !targetCompound.trim() || isDesigningChain) return;

    setIsDesigningChain(true);
    setChainResult(null);

    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reaction-chain",
          startCompound: startCompound.trim(),
          targetCompound: targetCompound.trim(),
        }),
      });
      const json = await res.json();
      if (json.ok && json.replyText) {
        setChainResult(json.replyText);
      } else {
        setChainResult("Không thể thiết kế chuỗi chuyển hóa này. Vui lòng kiểm tra lại chất đầu và chất sản phẩm.");
      }
    } catch {
      setChainResult("Lỗi kết nối khi thiết kế lộ trình chuyển hóa hóa học.");
    } finally {
      setIsDesigningChain(false);
    }
  };

  // Run Redox Balance
  const handleBalanceRedox = async (customEq?: string) => {
    const eq = (typeof customEq === "string" ? customEq : equationInput).trim();
    if (!eq) return;

    setIsBalancing(true);
    setRedoxError(null);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "redox", equation: eq }),
      });
      const json = await res.json();
      if (json.ok && json.solution) {
        setRedoxSolution(json.solution);
      } else {
        setRedoxSolution(null);
        setRedoxError(json.error || "Không thể xử lý phương trình này.");
      }
    } catch {
      setRedoxError("Lỗi kết nối khi cân bằng phản ứng.");
    } finally {
      setIsBalancing(false);
    }
  };

  const activeCategoryData =
    PROMPT_CATEGORIES.find((c) => c.id === selectedCategory) || PROMPT_CATEGORIES[0];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {/* 1. Header Banner */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-purple-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/40">
              <Bot className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
              TOÀN NĂNG HÓA HỌC THPT — GDPT 2018 &amp; ĐỀ THI 2025
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Gia Sư Hóa Học Thông Minh ChemVerse AI
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Giải đáp mọi câu hỏi trong toàn bộ chương trình Hóa học Lớp 10, 11, 12: Hóa Hữu cơ,
              Hóa Vô cơ, Điện hóa, Cân bằng Le Chatelier, pH, Năng lượng Enthalpy, phát hiện bẫy trắc nghiệm Đúng/Sai,
              và cố vấn giải nhanh bằng 4 Định luật Bảo toàn.
            </p>
          </div>
        </div>

        {/* 2. Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
              activeTab === "chat"
                ? "bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30"
                : "bg-slate-900 text-slate-400 hover:text-white border-slate-800"
            }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>Trò Chuyện &amp; Hỏi Đáp Toàn Năng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("chains")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
              activeTab === "chains"
                ? "bg-sky-500 text-slate-950 border-sky-400 font-black shadow-lg shadow-sky-500/25"
                : "bg-slate-900 text-slate-400 hover:text-white border-slate-800"
            }`}
          >
            <GitFork className="w-4 h-4 shrink-0" />
            <span>Thiết Kế Chuỗi Chuyển Hóa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("redox");
              if (!redoxSolution) handleBalanceRedox();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
              activeTab === "redox"
                ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4] font-black shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-400 hover:text-white border-slate-800"
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>Cân Bằng Oxi Hóa - Khử Tự Động</span>
          </button>
        </div>
      </section>

      {/* ======================================================== */}
      {/* TAB 1: SOCRATIC CHAT WORKSPACE                          */}
      {/* ======================================================== */}
      {activeTab === "chat" && (
        <section className="space-y-4">
          {/* Persona Switcher Bar */}
          <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-slate-900/90 via-purple-950/20 to-slate-900/90 border border-purple-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-purple-300 font-extrabold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00F5D4] shrink-0" />
                Chọn Nhà Khoa Học / Nhân Cách Đồng Hành:
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Chuyển đổi phong cách đàm đạo theo sở thích
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SCIENTIST_PERSONAS.map((p) => {
                const isSelected = selectedPersona === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPersona(p.id)}
                    className={`p-3 rounded-2xl border text-left transition flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 cursor-pointer min-w-0 ${
                      isSelected
                        ? "bg-purple-600/20 border-purple-400 text-white shadow-lg shadow-purple-500/20 ring-1 ring-purple-400"
                        : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-850"
                    }`}
                  >
                    <div className="text-xl sm:text-2xl shrink-0 p-1 rounded-xl bg-slate-800/80 border border-slate-700">
                      {p.avatar}
                    </div>
                    <div className="min-w-0 w-full">
                      <div className="font-bold text-xs text-white leading-snug sm:truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-2 sm:truncate leading-tight mt-0.5">{p.role}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Categories Bar */}
          <div className="rounded-2xl p-4 bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" /> Chọn chủ đề em cần hỏi nhanh:
              </span>
              <span className="text-[11px] text-slate-500">Bao phủ toàn bộ Lớp 10, 11, 12</span>
            </div>

            {/* Quick Tier 3-4 Smart Actions */}
            <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-800/80">
              <span className="text-[11px] font-mono font-bold text-[#00F5D4] flex items-center gap-1">
                <Database className="w-3 h-3" />
                Tra cứu cá nhân:
              </span>
              {[
                "Phân tích điểm yếu của em qua các bài thi gần đây và gợi ý bài cần ôn",
                "Tìm cho em bài học về Ester - Lipid",
              ].map((smartPrompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(smartPrompt)}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-xs text-purple-200 hover:text-white transition cursor-pointer text-left flex items-center gap-1.5"
                >
                  <Sparkles className="w-3 h-3 text-[#00F5D4] shrink-0" />
                  <span>{smartPrompt}</span>
                </button>
              ))}
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {PROMPT_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                      isSelected
                        ? "bg-slate-900 font-black shadow-sm"
                        : "bg-slate-950/60 text-slate-400 hover:text-white border-slate-800 hover:bg-slate-900/40"
                    }`}
                    style={
                      isSelected
                        ? { borderColor: `${cat.color}70`, color: cat.color }
                        : {}
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Prompt Chips in active category */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              {activeCategoryData.prompts.map((pText, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => handleSendMessage(pText)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-xs text-slate-300 hover:text-white transition cursor-pointer text-left flex items-center gap-1.5 group"
                >
                  <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition" />
                  <span>{pText}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lab-glass-card rounded-3xl p-6 border border-slate-800 flex flex-col h-[650px]">
            {/* Chat Window Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-bold min-w-0">
                <span className="text-base shrink-0">{currentPersonaData.avatar}</span>
                <span className="truncate">{currentPersonaData.name}</span>
                {conversationId && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0 whitespace-nowrap">
                    Đã lưu lịch sử
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleNewConversation}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                <span>Cuộc trò chuyện mới</span>
              </button>
            </div>

            {/* Chat Messages Log */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4 scrollbar-thin">
              {messages.map((m) => {
                const isAi = m.sender === "ai";
                return (
                  <div
                    key={m.id}
                    className={`flex items-start gap-3 ${
                      isAi ? "justify-start" : "justify-end"
                    }`}
                  >
                    {isAi && (
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-lg shrink-0 mt-1 shadow-inner">
                        {m.personaAvatar || currentPersonaData.avatar}
                      </div>
                    )}

                    <div
                      className={`max-w-2xl p-4 sm:p-5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isAi
                          ? "bg-slate-900/90 border border-slate-800 text-slate-200 shadow-md"
                          : "bg-purple-600 text-white font-medium shadow-md shadow-purple-600/20"
                      }`}
                    >
                      {isAi && (
                        <div className="text-[11px] font-bold text-purple-300 mb-1 flex flex-wrap items-center gap-1.5">
                          <span>{m.personaName || currentPersonaData.name}</span>
                          {m.toolsUsed && m.toolsUsed.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                              <Database className="w-2.5 h-2.5" />
                              Đã tra cứu: {m.toolsUsed.join(", ")}
                            </span>
                          )}
                        </div>
                      )}
                      <ChemFormula content={m.text} />
                      {isAi && m.actions && m.actions.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-2">
                          {m.actions.map((a, aIdx) => (
                            <Link
                              key={aIdx}
                              href={a.href}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
                            >
                              <ArrowRight className="w-3 h-3 shrink-0" />
                              <span>{a.label}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                      <div
                        className={`text-[10px] mt-2 font-mono text-right ${
                          isAi ? "text-slate-500" : "text-purple-200/80"
                        }`}
                      >
                        {m.time}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isAiTyping && (
                <div className="flex items-center gap-2 text-xs text-purple-300 font-mono italic p-2 bg-purple-500/10 rounded-xl border border-purple-500/20 w-fit">
                  <span className="text-base animate-bounce">{currentPersonaData.avatar}</span>
                  <span>{currentPersonaData.name} đang suy ngẫm và soạn lời phản hồi...</span>
                </div>
              )}
            </div>

            {/* Input Box */}
            <div className="pt-4 border-t border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Hỏi bất kỳ điều gì: tính pH, thủy phân ester, pin điện hóa, cấu hình electron, bẫy đề thi..."
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  disabled={isAiTyping}
                  className="flex-1 h-12 min-w-0 px-4 rounded-2xl bg-slate-950 border border-slate-800 focus:border-purple-500 text-white text-xs sm:text-sm outline-none transition disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!userInput.trim() || isAiTyping}
                  className="h-12 px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-purple-600/25 shrink-0 whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Gửi Câu Hỏi</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* TAB 2: REACTION CHAIN SYNTHESIS ROUTE DESIGNER          */}
      {/* ======================================================== */}
      {activeTab === "chains" && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/30 space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-mono font-bold text-sky-400 flex items-center gap-1.5">
              <GitFork className="w-4 h-4" /> REACTION ROUTE SYNTHESIZER
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Thiết Kế Chuỗi Chuyển Hóa Hóa Học Tự Động
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Nhập chất ban đầu và chất sản phẩm mục tiêu. Trí tuệ nhân tạo ChemVerse AI sẽ vạch ra
              lộ trình điều chế từng bước kèm phương trình KaTeX cân bằng, điều kiện xúc tác và bẫy đề thi.
            </p>
          </div>

          {/* Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                Chất xuất phát (Starting Compound):
              </label>
              <input
                type="text"
                value={startCompound}
                onChange={(e) => setStartCompound(e.target.value)}
                placeholder="Ví dụ: CH4, C2H4, Tinh bột, FeS2..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                Sản phẩm đích cần điều chế (Target Compound):
              </label>
              <input
                type="text"
                value={targetCompound}
                onChange={(e) => setTargetCompound(e.target.value)}
                placeholder="Ví dụ: Ethyl acetate, Cao su Buna, Picric acid..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:border-sky-500 outline-none"
              />
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-bold">Chuỗi điển hình:</span>
            {[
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
            ].map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setStartCompound(preset.start);
                  setTargetCompound(preset.end);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleDesignChain}
            disabled={isDesigningChain || !startCompound || !targetCompound}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-110 transition cursor-pointer shadow-lg shadow-sky-500/20 disabled:opacity-50"
          >
            {isDesigningChain ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang tính toán các giai đoạn chuyển hóa...</span>
              </>
            ) : (
              <>
                <GitFork className="w-4 h-4" />
                <span>Thiết Kế Chuỗi Phản Ứng Bằng AI</span>
              </>
            )}
          </button>

          {/* Result Card */}
          {chainResult && (
            <div className="rounded-3xl p-6 bg-slate-950/90 border border-sky-500/40 shadow-xl space-y-4">
              <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Lộ Trình Chuyển Hóa Chi Tiết (GDPT 2018)
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed overflow-x-auto">
                <ChemFormula content={chainResult} />
              </div>
            </div>
          )}
        </section>
      )}

      {/* ======================================================== */}
      {/* TAB 3: REDOX BALANCER WORKSPACE                         */}
      {/* ======================================================== */}
      {activeTab === "redox" && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/30 space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-mono font-bold text-[#00F5D4] flex items-center gap-1.5">
              <Scale className="w-4 h-4" /> AUTOMATIC ELECTRON BALANCER
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Cân Bằng Phản Ứng Oxi Hóa - Khử (4 Bước Thăng Bằng Electron)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Tự động xác định số oxi hóa biến đổi, thiết lập quá trình oxi hóa / khử và tính toán
              hệ số cân bằng tối giản chính xác 100%.
            </p>
          </div>

          {/* Input & Presets */}
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBalanceRedox();
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                type="text"
                value={equationInput}
                onChange={(e) => setEquationInput(e.target.value)}
                placeholder="Nhập phản ứng dạng: Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 + H2O hoặc Fe + H2SO4 đặc nóng..."
                className="flex-1 h-12 min-w-0 px-4 rounded-2xl bg-slate-950 border border-slate-800 text-white font-mono text-xs sm:text-sm focus:border-[#00F5D4] outline-none"
              />
              <button
                type="submit"
                disabled={isBalancing || !equationInput.trim()}
                className="h-12 px-6 rounded-2xl bg-[#00F5D4] text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#00F5D4]/80 transition cursor-pointer shadow-lg shadow-[#00F5D4]/20 disabled:opacity-50 shrink-0 whitespace-nowrap"
              >
                {isBalancing ? (
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Zap className="w-4 h-4 shrink-0" />
                )}
                <span>Cân Bằng Ngay</span>
              </button>
            </form>

            {redoxError && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{redoxError}</span>
              </div>
            )}

            {/* Preset Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 font-bold">Phương trình mẫu:</span>
              {REDOX_PRESETS.map((p, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    setEquationInput(p.value);
                    handleBalanceRedox(p.value);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer font-mono"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Redox Solution Cards */}
          {redoxSolution && (
            <div
              className={`rounded-3xl p-6 bg-slate-950/90 border space-y-5 ${
                redoxSolution.isBalanced ? "border-emerald-500/30" : "border-amber-500/40"
              }`}
            >
              {redoxSolution.isBalanced ? (
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4" /> ✓ KẾT QUẢ CÂN BẰNG HOÀN CHỈNH
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                    <ShieldAlert className="w-4 h-4" /> Chưa Thể Cân Bằng Hoàn Chỉnh
                  </div>
                  {redoxSolution.warning && (
                    <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                      {redoxSolution.warning}
                    </p>
                  )}
                </div>
              )}

              {/* Balanced Equation Big Display */}
              <div
                className={`p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm sm:text-base overflow-x-auto ${
                  redoxSolution.isBalanced ? "text-[#00F5D4]" : "text-amber-300"
                }`}
              >
                <ChemFormula content={redoxSolution.balancedEquation} block />
              </div>

              {/* Step by step */}
              {redoxSolution.isBalanced && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-amber-400">1. Các nguyên tố đổi số oxi hóa:</span>
                    <div className="text-xs text-slate-300 space-y-1">
                      {redoxSolution.oxidationStates?.map((el, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="font-mono text-white">{el.element}:</span>
                          <span>{el.from} → {el.to} ({el.type})</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-purple-400">2. Quá trình oxi hóa &amp; khử:</span>
                    <div className="text-xs text-slate-300 space-y-1">
                      <div>Oxi hóa: <ChemFormula content={redoxSolution.halfReactions.oxidation} /></div>
                      <div>Khử: <ChemFormula content={redoxSolution.halfReactions.reduction} /></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Conservation checks & notes */}
              {redoxSolution.conservationNotes && redoxSolution.conservationNotes.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-1.5 text-xs text-slate-300">
                  <div className="font-bold text-cyan-300">Kiểm chứng bảo toàn nguyên tố &amp; electron:</div>
                  <ul className="list-disc pl-5 space-y-1">
                    {redoxSolution.conservationNotes.map((note, nIdx) => (
                      <li key={nIdx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Ion equation if available */}
              {redoxSolution.isBalanced && redoxSolution.netIonicEquation && (
                <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-400">Phương trình ion rút gọn:</span>
                  <ChemFormula content={redoxSolution.netIonicEquation} />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
