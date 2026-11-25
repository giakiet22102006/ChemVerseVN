"use client";

import React, { use, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FlaskConical,
  GraduationCap,
  Sparkles,
  HelpCircle,
  Lightbulb,
  Zap,
  Volume2,
  Send,
  RotateCcw,
  Bot,
  Layers,
  ChevronRight,
  Sliders,
  Check,
  X,
  Share2,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { LessonTheoryViewer } from "@/components/chem/LessonTheoryViewer";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

const SUB_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
};
const SUP_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻",
};
const toSub = (s: string) => s.replace(/\d/g, (d) => SUB_MAP[d] || d);
const toSup = (s: string) => s.replace(/[0-9+-]/g, (c) => SUP_MAP[c] || c);

function formatChemicalProse(text: string): string {
  if (!text) return "";
  return text
    .replace(/Delta_([rf])\s*H\^o_298/g, (_, k) => (k === "r" ? "ΔᵣH°₂₉₈" : "ΔfH°₂₉₈"))
    .replace(/10\^(-?\d+)/g, (_, p) => "10" + toSup(p))
    .replace(/\bNOx\b/g, "NOₓ")
    .replace(/([A-Za-z0-9\)])(\d+[+-])(?=$|[\s,.;:)\]])/g, (_, base, chg) => base + toSup(chg))
    .replace(/\b(H|Na|K|Ag|NH4|Cl|Br|I|OH|NO3|HCO3|CH3COO)([+-])(?=$|[\s,.;:)\]])/g, (_, base, sgn) => base + (sgn === "+" ? "⁺" : "⁻"))
    .replace(/\b((?:[A-Z][a-z]?\d*|\([A-Za-z0-9]+\)\d*)+)/g, (m) => {
      if (!/[A-Z]/.test(m) || !/\d/.test(m)) return m;
      if (/^L\d+$/.test(m)) return m;
      return m.replace(/(?<=[A-Za-z\)])(\d+)/g, (d) => toSub(d));
    })
    .replace(/\)(n)\b/g, ")ₙ");
}

interface LessonData {
  id: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  keyEquationsJson: string;
  iupacGlossaryJson: string;
  conservationTipsJson: string;
  durationMinutes: number;
  orderIndex: number;
  topic: {
    id: string;
    code: string;
    title: string;
    grade: number;
    textbookSeries: string;
    colorAccent: string;
    lessons: Array<{ id: string; title: string; slug: string; orderIndex: number }>;
    questions?: Array<{
      id: string;
      type: string;
      stem: string;
      optionsJson: string | null;
      correctOption: string | null;
      explanation: string;
      conservationMethod?: string;
      commonMisconception?: string;
    }>;
  };
}

export default function LessonStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "THEORY" | "SIMULATION" | "QUIZ" | "AI_TUTOR" | "FLASHCARDS"
  >("THEORY");

  // Progress
  const [isCompleted, setIsCompleted] = useState(false);

  // Simulation state inside lesson
  const [simStep, setSimStep] = useState<number>(1);
  const [simReagentMol, setSimReagentMol] = useState<number>(1.0);

  // Quiz interactive state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState<boolean>(false);

  // AI Tutor in-lesson chat
  const [lessonConversationId, setLessonConversationId] = useState<string | null>(null);
  const [aiChatMessages, setAiChatMessages] = useState<
    Array<{
      sender: "user" | "ai";
      text: string;
      actions?: Array<{ label: string; href: string; type?: string }>;
      toolsUsed?: string[];
    }>
  >([]);
  const [aiInputText, setAiInputText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Flashcards state
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  const simType = useMemo(() => {
    const s = slug.toLowerCase();
    if (s.includes("ester") || s.includes("etyl-axetat") || s.includes("polymer") || s.includes("vat-lieu")) return "ester-prep";
    if (s.includes("lipid") || s.includes("xa-phong") || s.includes("chat-beo")) return "saponification";
    if (s.includes("glucose") || s.includes("fructose") || s.includes("tollens") || s.includes("aldehyde") || s.includes("carbonyl") || s.includes("carboxylic")) return "glucose-tollens";
    if (s.includes("tinh-bot") || s.includes("iodine") || s.includes("cellulose")) return "starch-iodine";
    if (s.includes("peptide") || s.includes("biuret") || s.includes("protein") || s.includes("amine") || s.includes("amino")) return "biuret-protein";
    if (s.includes("dien-phan") || s.includes("faraday") || s.includes("ion") || s.includes("sulfur") || s.includes("mua-acid")) return "electrolysis";
    if (s.includes("pin-galvani") || s.includes("the-dien-cuc") || s.includes("oxi-hoa-khu") || s.includes("thang-bang")) return "galvanic";
    if (s.includes("can-bang") || s.includes("chatelier") || s.includes("nitrogen") || s.includes("ammonia") || s.includes("toc-do") || s.includes("acid-base") || s.includes("ph-") || s.includes("enthalpy") || s.includes("orbital")) return "equilibrium";
    return "general";
  }, [slug]);

  useEffect(() => {
    // Check if lesson is marked completed in localStorage
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("chemverse_completed_lessons");
        if (saved) {
          const list: string[] = JSON.parse(saved);
          setIsCompleted(list.includes(slug));
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [slug]);

  const toggleCompleteLesson = () => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("chemverse_completed_lessons");
        let list: string[] = saved ? JSON.parse(saved) : [];
        if (list.includes(slug)) {
          list = list.filter((s) => s !== slug);
          setIsCompleted(false);
        } else {
          list.push(slug);
          setIsCompleted(true);
        }
        localStorage.setItem("chemverse_completed_lessons", JSON.stringify(list));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const fetchLesson = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/student/lessons/${slug}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.ok && data.lesson) {
        setLesson(data.lesson);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchLessonAiHistory = async (lessonSlug: string) => {
    try {
      const res = await fetch(
        `/api/student/ai-tutor?contextType=lesson&contextId=${encodeURIComponent(lessonSlug)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = await res.json();
      if (json.ok && json.conversation) {
        setLessonConversationId(json.conversation.id);
        if (Array.isArray(json.messages)) {
          setAiChatMessages(
            json.messages.map(
              (m: {
                sender: string;
                content: string;
                actions?: Array<{ label: string; href: string; type?: string }>;
                toolsUsed?: string[];
              }) => ({
                sender: m.sender === "user" ? "user" : "ai",
                text: m.content,
                actions: Array.isArray(m.actions) ? m.actions : [],
                toolsUsed: Array.isArray(m.toolsUsed) ? m.toolsUsed : [],
              })
            )
          );
        }
      }
    } catch {
      // Ignore history hydration errors
    }
  };

  useEffect(() => {
    setLessonConversationId(null);
    setAiChatMessages([]);
    fetchLesson();
    fetchLessonAiHistory(slug);
  }, [slug]);

  useEffect(() => {
    if (activeTab === "AI_TUTOR" && !lessonConversationId && aiChatMessages.length === 0) {
      fetchLessonAiHistory(lesson?.slug || slug);
    }
  }, [activeTab, lesson?.slug, slug]);

  // AI Send Message
  const handleSendAiMessage = async (textToSend?: string) => {
    const question = (textToSend || aiInputText).trim();
    if (!question || aiLoading) return;

    setAiInputText("");
    const newChat = [...aiChatMessages, { sender: "user" as const, text: question }];
    setAiChatMessages(newChat);
    setAiLoading(true);

    try {
      const targetSlug = lesson?.slug || slug;
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          conversationId: lessonConversationId,
          message: question,
          pageContext: {
            route: `/student/learn/${targetSlug}`,
            entityType: "lesson",
            entityId: targetSlug,
            title: lesson?.title,
          },
        }),
      });
      const json = await res.json();
      if (json.conversationId) {
        setLessonConversationId(json.conversationId);
      }
      const aiReply = json.replyText || json.reply;
      if (json.ok && aiReply) {
        setAiChatMessages([
          ...newChat,
          {
            sender: "ai",
            text: aiReply,
            actions: Array.isArray(json.actions) ? json.actions : [],
            toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
          },
        ]);
      } else {
        setAiChatMessages([
          ...newChat,
          {
            sender: "ai",
            text: "Xin lỗi, hiện tại Gia sư AI chưa thể xử lý câu hỏi này. Bạn hãy thử lại sau ít giây nhé!",
          },
        ]);
      }
    } catch (err) {
      setAiChatMessages([
        ...newChat,
        {
          sender: "ai",
          text: "Đã xảy ra lỗi kết nối mạng. Vui lòng thử lại sau.",
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-400 text-sm">
        <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
        Đang mở phòng học tương tác 4-trong-1...
      </main>
    );
  }

  if (!lesson) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-slate-300">Không tìm thấy bài học này.</p>
        <Link
          href="/student/learn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Lộ trình
        </Link>
      </main>
    );
  }

  // Parse JSON helpers
  let keyEquations: string[] = [];
  try {
    keyEquations = JSON.parse(lesson.keyEquationsJson || "[]");
  } catch (e) {}

  let iupacGlossary: Array<{ old: string; iupac: string; pronunciation?: string }> = [];
  try {
    iupacGlossary = JSON.parse(lesson.iupacGlossaryJson || "[]");
  } catch (e) {}

  let conservationTips: string[] = [];
  try {
    conservationTips = JSON.parse(lesson.conservationTipsJson || "[]");
  } catch (e) {}

  // Current topic lessons navigation
  const topicLessons = lesson.topic.lessons || [];
  const currentIdx = topicLessons.findIndex((l) => l.slug === lesson.slug);
  const prevLesson = currentIdx > 0 ? topicLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx < topicLessons.length - 1 ? topicLessons[currentIdx + 1] : null;

  // Flashcards generated from equations and glossary (contextualized with lesson.title)
  const flashcardsList = [
    ...iupacGlossary.map((item) => ({
      front: `Trong "${lesson.title}", danh pháp IUPAC của "${item.old}" là gì?`,
      back: `${item.iupac} (Phát âm: ${item.pronunciation || "N/A"})`,
      tag: "IUPAC Naming",
    })),
    ...keyEquations.map((eq, idx) => ({
      front: `Trong "${lesson.title}", viết phương trình phản ứng trọng tâm #${idx + 1}:`,
      back: eq,
      tag: "Chemical Equation",
    })),
    ...conservationTips.map((tip, idx) => ({
      front: `Trong "${lesson.title}", mẹo giải nhanh & bẫy trắc nghiệm #${idx + 1} là gì?`,
      back: formatChemicalProse(tip),
      tag: "Conservation Pro-Tip",
    })),
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 space-y-6">
      {/* 1. Breadcrumbs & Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link
            href="/student/learn"
            className="hover:text-white flex items-center gap-1 transition font-medium whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            Lộ trình học tập
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="text-slate-300 whitespace-nowrap shrink-0">Lớp {lesson.topic.grade}</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="text-[#00F5D4] truncate max-w-[200px] sm:max-w-none">
            {lesson.topic.title}
          </span>
        </div>

        {/* Nút đánh dấu hoàn thành */}
        <button
          type="button"
          onClick={toggleCompleteLesson}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border whitespace-nowrap shrink-0 ${
            isCompleted
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
              : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${isCompleted ? "text-emerald-400" : "text-slate-500"}`}
          />
          <span>{isCompleted ? "Đã Hoàn Thành Bài Học" : "Đánh Dấu Hoàn Thành"}</span>
        </button>
      </div>

      {/* 2. Lesson Title Banner */}
      <section className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-7 space-y-3 relative overflow-hidden bg-gradient-to-br from-slate-900/90 via-[#0A0F1D] to-slate-950">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap shrink-0">
            {lesson.topic.code}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 whitespace-nowrap shrink-0">
            Sách {lesson.topic.textbookSeries}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono whitespace-nowrap shrink-0">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            {lesson.durationMinutes} phút
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
          {lesson.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
          <ChemFormula content={formatChemicalProse(lesson.summary)} />
        </p>

        {/* Tab Navigation Menu */}
        <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto max-w-full scrollbar-none">
          {[
            { id: "THEORY", label: "📖 Lý Thuyết Trọng Tâm", color: "#00F5D4" },
            { id: "SIMULATION", label: "🔬 Mô Phỏng Nhúng", color: "#EC4899" },
            { id: "QUIZ", label: "✍️ Luyện Tập Nhanh", color: "#F59E0B" },
            { id: "AI_TUTOR", label: "🤖 Hỏi Gia Sư AI", color: "#8B5CF6" },
            { id: "FLASHCARDS", label: "🃏 Thẻ Ghi Nhớ (Flashcards)", color: "#38BDF8" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                activeTab === tab.id
                  ? "bg-slate-900 border font-black shadow-sm"
                  : "bg-slate-950/60 text-slate-400 hover:text-white border-transparent hover:bg-slate-900/40"
              }`}
              style={
                activeTab === tab.id
                  ? { borderColor: `${tab.color}70`, color: tab.color }
                  : {}
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Tab Contents */}

      {/* TAB 1: LÝ THUYẾT TRỌNG TÂM */}
      {activeTab === "THEORY" && (
        <div className="space-y-6">
          {/* Enhanced Pedagogical Theory Viewer with KaTeX & Structured Cards */}
          <LessonTheoryViewer
            contentMarkdown={lesson.contentMarkdown}
            topicTitle={lesson.topic.title}
            durationMinutes={lesson.durationMinutes}
            onNavigateToSimulation={() => setActiveTab("SIMULATION")}
            onNavigateToQuiz={() => setActiveTab("QUIZ")}
          />

          {/* Key Equations Box */}
          {keyEquations.length > 0 && (
            <div className="rounded-3xl lab-glass-card border border-sky-500/30 p-6 space-y-4 bg-sky-950/10">
              <h3 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                Phương Trình Hóa Học Trọng Tâm Cần Nhớ ({keyEquations.length})
              </h3>
              <div className="grid grid-cols-1 gap-2.5">
                {keyEquations.map((eq, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono"
                  >
                    <div className="min-w-0 overflow-x-auto">
                      <ChemFormula content={`$${eq}$`} />
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 shrink-0 whitespace-nowrap">
                      PTPỨ #{i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IUPAC Glossary Box */}
          {iupacGlossary.length > 0 && (
            <div className="rounded-3xl lab-glass-card border border-purple-500/30 p-6 space-y-4 bg-purple-950/10">
              <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
                Bảng Danh Pháp IUPAC Chuẩn GDPT 2018 Trong Bài
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {iupacGlossary.map((term, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#00F5D4] min-w-0">
                        {term.iupac}
                      </span>
                      {term.pronunciation && (
                        <span className="text-[10px] font-mono text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/30 shrink-0 whitespace-nowrap">
                          {term.pronunciation}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Tên SGK cũ: <span className="line-through text-slate-500">{term.old}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conservation Pro-Tips */}
          {conservationTips.length > 0 && (
            <div className="rounded-3xl lab-glass-card border border-amber-500/30 p-6 space-y-3 bg-amber-950/10">
              <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                Mẹo Giải Nhanh &amp; 4 Định Luật Bảo Toàn
              </h3>
              <div className="space-y-2">
                {conservationTips.map((tip, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-amber-500/15 text-amber-400 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <ChemFormula content={formatChemicalProse(tip)} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MÔ PHỎNG THÍ NGHIỆM NHÚNG CHUYÊN BIỆT THEO TỪNG BÀI */}
      {activeTab === "SIMULATION" && (
        <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-pink-400" />
                Mô Phỏng Thí Nghiệm Trực Quan:{" "}
                <span className="text-[#00F5D4]">
                  {simType === "ester-prep"
                    ? "Điều Chế Ethyl Acetate (Phản Ứng Ester Hóa)"
                    : simType === "saponification"
                    ? "Xà Phòng Hóa Chất Béo & Tách Xà Phòng Bằng NaCl"
                    : simType === "glucose-tollens"
                    ? "Phản Ứng Tráng Bạc Của Glucose Với Thuốc Thử Tollens"
                    : simType === "starch-iodine"
                    ? "Phản Ứng Màu Giữa Hồ Tinh Bột & Iodine (Thuận Nghịch Theo Nhiệt Độ)"
                    : simType === "biuret-protein"
                    ? "Phản Ứng Màu Biuret Của Peptide/Protein Với CuSO₄"
                    : simType === "electrolysis"
                    ? "Bình Điện Phân Dung Dịch CuSO₄ (Bám Cu Đỏ & Sủi Khí O₂)"
                    : simType === "galvanic"
                    ? "Pin Điện Hóa Galvani Zn - Cu (Sức Điện Động E° = 1.10 V)"
                    : simType === "equilibrium"
                    ? "Chuyển Dịch Cân Bằng Le Chatelier: Khí NO₂ (Nâu Đỏ) ⇌ N₂O₄ (Không Màu)"
                    : "Mô Phỏng Ống Nghiệm Thí Nghiệm Hóa Học"}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Mô hình trực quan chuẩn sư phạm bám sát thí nghiệm thực hành SGK mới GDPT 2018.
              </p>
            </div>
            <Link
              href="/student/virtual-lab"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-pink-500 text-xs font-semibold text-slate-300 transition"
            >
              <span>Khám Phá Tất Cả Trong Virtual Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* SIMULATION APPARATUS WORKBENCH */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Visual Graphic Screen (7 cols) */}
            <div className="lg:col-span-7 relative h-80 rounded-3xl bg-slate-950/95 border border-slate-800 p-4 flex flex-col items-center justify-center overflow-hidden shadow-2xl">
              {/* 1. THÍ NGHIỆM ĐIỀU CHẾ ESTER */}
              {simType === "ester-prep" && (
                <div className="w-full h-full flex flex-col items-center justify-between pt-10 pb-2 relative">
                  {/* Trạng thái nhiệt độ */}
                  <div className="absolute top-2 left-3 flex items-center gap-2 z-20">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        simStep === 2 ? "bg-rose-500 animate-ping" : "bg-slate-600"
                      }`}
                    />
                    <span className="text-[11px] font-mono font-bold text-slate-300">
                      Nhiệt độ nồi cách thủy: {simStep === 2 ? "68°C (Đang đun)" : "25°C (Nguội)"}
                    </span>
                  </div>

                  {/* 2 ống nghiệm nối bằng ống sinh hàn dẫn hơi */}
                  <div className="flex items-end justify-center gap-8 sm:gap-16 w-full my-auto">
                    {/* Ống 1: Đun hỗn hợp acid + alcohol */}
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] font-mono font-bold text-slate-400 mb-1 max-w-[130px] text-center leading-tight">
                        Ống 1: CH₃COOH + C₂H₅OH + H₂SO₄
                      </span>
                      <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 backdrop-blur-sm flex flex-col justify-end overflow-hidden">
                        <div
                          className="w-full bg-cyan-500/30 transition-all duration-500"
                          style={{ height: simStep === 2 ? "50%" : "60%" }}
                        >
                          {simStep === 2 && (
                            <div className="absolute inset-0 flex justify-around">
                              <div className="w-1.5 h-1.5 rounded-full bg-white/70 animate-ping" />
                              <div className="w-1 h-1 rounded-full bg-white/90 animate-bounce delay-100" />
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Ngọn lửa đèn cồn phía dưới */}
                      {simStep === 2 && (
                        <div className="flex flex-col items-center mt-1 animate-pulse">
                          <div className="w-3 h-4 bg-gradient-to-t from-orange-500 via-amber-400 to-yellow-200 rounded-t-full shadow-lg shadow-orange-500/50" />
                          <span className="text-[8px] font-bold text-amber-400">Đèn cồn</span>
                        </div>
                      )}
                    </div>

                    {/* Ống dẫn hơi thủy tinh cong */}
                    <div className="absolute top-20 w-28 sm:w-36 h-10 pointer-events-none">
                      <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
                        <path
                          d="M 10 35 L 10 5 Q 10 0, 20 0 L 100 0 Q 110 0, 110 5 L 110 35"
                          fill="none"
                          stroke="rgba(255,255,255,0.7)"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {simStep === 2 && (
                          <circle cx="60" cy="0" r="2.5" fill="#00F5D4" className="animate-ping" />
                        )}
                      </svg>
                    </div>

                    {/* Ống 2: Thu este trong dung dịch NaCl bão hòa */}
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] font-mono font-bold text-slate-400 mb-1 max-w-[130px] text-center leading-tight">
                        Ống 2: Nước lạnh + NaCl bão hòa
                      </span>
                      <div className="relative w-16 h-36 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 backdrop-blur-sm flex flex-col justify-end overflow-hidden">
                        {/* Lớp NaCl ở dưới */}
                        <div className="w-full h-16 bg-slate-400/20 relative" />
                        {/* Lớp Este tách lớp ở trên */}
                        {simStep >= 2 && (
                          <div className="w-full h-8 bg-[#00F5D4]/40 border-b border-[#00F5D4] transition-all duration-700 flex items-center justify-center">
                            <span className="text-[8px] font-bold text-slate-900 bg-[#00F5D4] px-1 rounded truncate">
                              Ester nổi lên
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. THÍ NGHIỆM XÀ PHÒNG HÓA CHẤT BÉO */}
              {simType === "saponification" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
                  <div className="text-xs font-mono font-bold text-slate-300 text-center">
                    Bát sứ: Đun sôi mỡ lợn/dầu ăn + dung dịch NaOH 40%
                  </div>

                  {/* Bát sứ xà phòng hóa */}
                  <div className="relative w-44 sm:w-52 h-28 rounded-b-full border-4 border-slate-300/60 bg-slate-900/50 backdrop-blur-md shadow-2xl flex flex-col justify-end overflow-hidden p-2">
                    {/* Dung dịch hỗn hợp */}
                    <div
                      className="w-full transition-all duration-500 rounded-b-full flex flex-col justify-end relative"
                      style={{
                        height: "75%",
                        backgroundColor:
                          simStep === 1
                            ? "rgba(234, 179, 8, 0.4)"
                            : simStep === 2
                            ? "rgba(249, 115, 22, 0.6)"
                            : "rgba(241, 245, 249, 0.8)",
                      }}
                    >
                      {/* Bánh xà phòng kết tinh trắng xốp nổi lên */}
                      {simStep === 3 && (
                        <div className="w-full py-1.5 bg-white text-slate-950 font-black text-[9px] text-center shadow-lg rounded">
                          ✨ Bánh xà phòng trắng xốp đóng mảng nổi lên trên ✨
                        </div>
                      )}
                    </div>
                  </div>

                  {simStep === 2 && (
                    <div className="flex items-center gap-1 text-[11px] text-amber-400 font-bold animate-pulse">
                      <span>Đang đun sôi nhẹ và khuấy đều bằng đũa thủy tinh...</span>
                    </div>
                  )}
                </div>
              )}

              {/* 3. THÍ NGHIỆM TRÁNG BẠC TOLLENS CỦA GLUCOSE */}
              {simType === "glucose-tollens" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-2 relative">
                  <div className="text-xs font-mono font-bold text-slate-300">
                    Ống nghiệm ngâm trong cốc nước nóng (65 - 70°C)
                  </div>

                  {/* Cốc nước nóng bên ngoài */}
                  <div className="relative w-44 h-48 rounded-b-2xl border-2 border-slate-500/40 bg-slate-900/30 flex items-center justify-center p-3">
                    <span className="absolute bottom-2 text-[9px] text-slate-500 font-mono">
                      Cốc nước nóng 70°C
                    </span>

                    {/* Ống nghiệm kính bên trong */}
                    <div className="relative w-20 h-40 rounded-b-full border-2 border-slate-300/80 bg-slate-950/60 shadow-2xl overflow-hidden flex flex-col justify-end">
                      {/* Lớp gương bạc Ag sáng bóng */}
                      {simStep >= 2 ? (
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-100 via-slate-200 to-slate-100 transition-opacity duration-700 flex flex-col items-center justify-center p-1 shadow-inner">
                          <span className="text-[9px] font-mono font-black text-slate-900 text-center uppercase tracking-wider">
                            ✨ LỚP GƯƠNG BẠC SÁNG BÓNG (Ag) ✨
                          </span>
                        </div>
                      ) : (
                        <div className="w-full h-24 bg-sky-400/20" />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. THÍ NGHIỆM TINH BỘT + IODINE */}
              {simType === "starch-iodine" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
                  <div className="text-xs font-mono font-bold text-slate-300">
                    Phản ứng màu giữa Hồ Tinh Bột &amp; Dung dịch Iodine (I₂)
                  </div>

                  <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
                    <div
                      className="w-full transition-all duration-700 flex items-center justify-center"
                      style={{
                        height: "75%",
                        backgroundColor:
                          simStep === 1
                            ? "rgba(148, 163, 184, 0.2)" // trong suốt ban đầu
                            : simStep === 2
                            ? "#1e1b4b" // Xanh tím đậm đặc trưng
                            : simStep === 3
                            ? "rgba(148, 163, 184, 0.2)" // đun nóng mất màu
                            : "#1e1b4b", // để nguội xanh tím lại
                      }}
                    >
                      <span className="text-[9px] font-mono font-bold text-white text-center px-1">
                        {simStep === 1
                          ? "Hồ tinh bột"
                          : simStep === 2
                          ? "XANH TÍM ĐẬM"
                          : simStep === 3
                          ? "MẤT MÀU (Khi đun nóng)"
                          : "XANH TÍM LẠI (Khi nguội)"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. THÍ NGHIỆM BIURET PEPTIDE */}
              {simType === "biuret-protein" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
                  <div className="text-xs font-mono font-bold text-slate-300">
                    Lòng trắng trứng + dung dịch NaOH 30% + nhỏ giọt CuSO₄ 2%
                  </div>

                  <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
                    <div
                      className="w-full transition-all duration-700 flex items-center justify-center p-1"
                      style={{
                        height: "75%",
                        backgroundColor:
                          simStep === 1
                            ? "rgba(241, 245, 249, 0.3)"
                            : "rgba(168, 85, 247, 0.85)", // Tím thẫm biuret
                      }}
                    >
                      <span className="text-[9px] font-mono font-bold text-white text-center">
                        {simStep === 1 ? "Dung dịch ban đầu" : "✨ MÀU TÍM BIURET ✨"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. THÍ NGHIỆM ĐIỆN PHÂN DUNG DỊCH CUSO4 */}
              {simType === "electrolysis" && (
                <div className="w-full h-full flex flex-col items-center justify-between py-1">
                  {/* Nguồn điện DC */}
                  <div className="w-56 bg-slate-900 border border-slate-700 rounded-xl p-2 flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-400 font-bold">
                      {simStep >= 2 ? "● DC: 6.0V | 2.5A" : "○ DC: OFF"}
                    </span>
                    <span className="text-slate-400 text-[10px]">Cực trơ Graphite</span>
                  </div>

                  {/* Cốc điện phân với 2 điện cực */}
                  <div className="relative w-48 h-40 rounded-b-2xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden">
                    {/* 2 Điện cực */}
                    <div className="absolute inset-0 flex justify-between px-8 pt-1 z-10 pointer-events-none">
                      {/* Anode (+) sủi bọt */}
                      <div className="flex flex-col items-center">
                        <span className="text-[8px] font-bold text-rose-400">Anode (+)</span>
                        <div className="w-3 h-28 bg-slate-700 rounded relative">
                          {simStep >= 2 && (
                            <div className="absolute inset-0 flex flex-col justify-around items-center">
                              <div className="w-1 h-1 rounded-full bg-white animate-ping" />
                              <div className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" />
                            </div>
                          )}
                        </div>
                        {simStep >= 2 && (
                          <span className="text-[7px] text-cyan-300 font-bold">O₂ ↑</span>
                        )}
                      </div>

                      {/* Cathode (-) bám đồng đỏ */}
                      <div className="flex flex-col items-center">
                        <span className="text-[8px] font-bold text-cyan-300">Cathode (-)</span>
                        <div className="w-3 h-28 bg-slate-700 rounded relative overflow-hidden flex flex-col justify-end">
                          {simStep >= 2 && (
                            <div className="w-full h-20 bg-gradient-to-r from-red-600 to-amber-600 shadow-md" />
                          )}
                        </div>
                        {simStep >= 2 && (
                          <span className="text-[7px] text-amber-300 font-bold">Cu đỏ</span>
                        )}
                      </div>
                    </div>

                    {/* Dung dịch CuSO4 */}
                    <div
                      className="w-full transition-all duration-700"
                      style={{
                        height: "70%",
                        backgroundColor:
                          simStep === 1
                            ? "rgba(14, 165, 233, 0.65)" // xanh lam đậm
                            : simStep === 2
                            ? "rgba(14, 165, 233, 0.3)" // nhạt dần
                            : "rgba(148, 163, 184, 0.15)", // trong suốt H2SO4
                      }}
                    />
                  </div>
                </div>
              )}

              {/* 7. PIN ĐIỆN HÓA GALVANI */}
              {simType === "galvanic" && (
                <div className="w-full h-full flex flex-col items-center justify-between py-1">
                  {/* Vôn kế điện tử */}
                  <div className="w-44 bg-slate-900 border border-amber-500/50 rounded-xl p-1.5 flex items-center justify-between text-xs font-mono font-bold text-amber-400">
                    <span>VÔN KẾ:</span>
                    <span>{simStep >= 2 ? "1.10 V" : "0.00 V"}</span>
                  </div>

                  {/* 2 cốc Zn - Cu */}
                  <div className="flex items-end justify-center gap-4 relative">
                    {/* Cốc Zn */}
                    <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden p-1">
                      <div className="w-3 h-20 bg-slate-400 rounded mx-auto" />
                      <div className="w-full h-14 bg-slate-400/20 text-[8px] text-center text-slate-300 pt-1">
                        ZnSO₄
                      </div>
                    </div>

                    {/* Cầu muối chữ U */}
                    <div className="absolute top-0 z-20 pointer-events-none">
                      <svg width="60" height="40" viewBox="0 0 60 40">
                        <path
                          d="M 10 35 L 10 10 Q 10 0, 20 0 L 40 0 Q 50 0, 50 10 L 50 35"
                          fill="none"
                          stroke="#a855f7"
                          strokeWidth="6"
                        />
                      </svg>
                    </div>

                    {/* Cốc Cu */}
                    <div className="w-20 h-32 rounded-b-xl border-2 border-slate-400/50 bg-slate-900/30 flex flex-col justify-end overflow-hidden p-1">
                      <div className="w-3 h-20 bg-orange-600 rounded mx-auto" />
                      <div className="w-full h-14 bg-sky-500/40 text-[8px] text-center text-cyan-200 pt-1">
                        CuSO₄
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. CHUYỂN DỊCH CÂN BẰNG LE CHATELIER NO2 <=> N2O4 */}
              {simType === "equilibrium" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
                  <div className="text-xs font-mono font-bold text-slate-300 text-center">
                    Cân bằng: 2NO₂ (Khí nâu đỏ) ⇌ N₂O₄ (Khí không màu), ΔᵣH° &lt; 0
                  </div>

                  <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
                    <div
                      className="w-full h-full transition-all duration-700 flex items-center justify-center p-2"
                      style={{
                        backgroundColor:
                          simStep === 1
                            ? "rgba(180, 83, 9, 0.45)" // nâu đỏ vừa ở 25°C
                            : simStep === 2
                            ? "rgba(180, 83, 9, 0.1)" // làm lạnh nhạt màu gần không màu
                            : "rgba(180, 83, 9, 0.85)", // đun nóng nâu đỏ đậm đặc
                      }}
                    >
                      <span className="text-[9px] font-mono font-black text-white text-center">
                        {simStep === 1
                          ? "Nhiệt độ phòng (25°C)"
                          : simStep === 2
                          ? "NƯỚC ĐÁ (0°C): Mất màu"
                          : "NƯỚC NÓNG (80°C): NÂU ĐỎ ĐẬM"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* MẶC ĐỊNH CHO CÁC BÀI KHÁC */}
              {simType === "general" && (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
                  <div className="text-xs font-mono font-bold text-slate-300">
                    Ống Nghiệm Kính Mờ &amp; Nhỏ Giọt Dung Dịch
                  </div>
                  <div className="relative w-24 h-48 rounded-b-full border-4 border-slate-400/60 bg-slate-900/40 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col justify-end">
                    <div
                      className="w-full transition-all duration-700 flex items-center justify-center"
                      style={{
                        height: "65%",
                        backgroundColor:
                          simStep === 1
                            ? "rgba(14, 165, 233, 0.4)"
                            : simStep === 2
                            ? "rgba(236, 72, 153, 0.6)"
                            : "rgba(16, 185, 129, 0.6)",
                      }}
                    >
                      <span className="text-[9px] font-bold text-white text-center">
                        Giai đoạn #{simStep}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Step-by-Step Control Panel (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
                  <span>Điều khiển thao tác thí nghiệm:</span>
                  <span className="text-[#00F5D4] font-mono">Giai đoạn {simStep}</span>
                </div>

                {/* Nút bấm tương tác theo từng thí nghiệm */}
                {simType === "ester-prep" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-[#00F5D4]/20 border-[#00F5D4] text-[#00F5D4]"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Cho hỗn hợp C₂H₅OH + CH₃COOH + H₂SO₄ vào ống 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-rose-500/20 border-rose-500 text-rose-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Bật đèn cồn đun cách thủy (65 - 70°C) dẫn hơi sang ống 2
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(3)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 3
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      3. Quan sát: Lớp Ethyl acetate nổi lên trên dung dịch NaCl
                    </button>
                  </div>
                )}

                {simType === "saponification" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-amber-500/20 border-amber-500 text-amber-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Cho dầu ăn / mỡ lợn + dung dịch NaOH vào bát sứ
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-orange-500/20 border-orange-500 text-orange-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Đun sôi nhẹ và khuấy đều (thêm nước cất để giữ thể tích)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(3)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 3
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      3. Rót dung dịch NaCl bão hòa vào: Xà phòng đóng bánh nổi lên
                    </button>
                  </div>
                )}

                {simType === "glucose-tollens" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-sky-500/20 border-sky-500 text-sky-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Chuẩn bị dung dịch AgNO₃ + NH₃ + Glucose trong ống nghiệm
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-slate-200/20 border-slate-300 text-white font-bold"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Nhúng vào cốc nước nóng 70°C: Bám lớp gương bạc sáng bóng
                    </button>
                  </div>
                )}

                {simType === "starch-iodine" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-indigo-500/20 border-indigo-500 text-indigo-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Nhỏ 2 giọt Iodine vào hồ tinh bột: Chuyển màu xanh tím
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(3)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 3
                          ? "bg-rose-500/20 border-rose-500 text-rose-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Đun nóng trên ngọn đèn cồn: Màu xanh tím biến mất
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(4)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 4
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      3. Để nguội ống nghiệm: Màu xanh tím xuất hiện trở lại
                    </button>
                  </div>
                )}

                {simType === "biuret-protein" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-slate-800 text-white"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Lòng trắng trứng (Albumin) + dung dịch NaOH
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-purple-500/20 border-purple-500 text-purple-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Nhỏ 2-3 giọt CuSO₄ 2%: Tạo phức chất màu tím đặc trưng
                    </button>
                  </div>
                )}

                {simType === "electrolysis" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-sky-500/20 border-sky-500 text-sky-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Ban đầu: Dung dịch CuSO₄ xanh lam đậm (Chưa cấp điện)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-amber-500/20 border-amber-500 text-amber-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Bật nguồn điện DC: Anode sủi khí O₂ ↑, Cathode bám Cu đỏ
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(3)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 3
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      3. Cu²⁺ điện phân hết: Dung dịch H₂SO₄ trong suốt không màu
                    </button>
                  </div>
                )}

                {simType === "galvanic" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-slate-800 text-white"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Mạch hở: Chưa cắm cầu muối, Vôn kế đo được 0.00 V
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-amber-500/20 border-amber-500 text-amber-300 font-bold"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Đóng mạch điện qua cầu muối KCl: Sức điện động E° = 1.10 V
                    </button>
                  </div>
                )}

                {simType === "equilibrium" && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSimStep(1)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 1
                          ? "bg-amber-500/20 border-amber-500 text-amber-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      1. Ở 25°C: Khí trong ống nghiệm có màu nâu đỏ vừa phải
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(2)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 2
                          ? "bg-sky-500/20 border-sky-500 text-sky-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      2. Ngâm nước đá lạnh (0°C): Cân bằng tỏa nhiệt, khí mất màu
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep(3)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition border ${
                        simStep === 3
                          ? "bg-rose-500/20 border-rose-500 text-rose-300"
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      3. Ngâm nước nóng (80°C): Cân bằng thu nhiệt, màu nâu đỏ đậm đặc
                    </button>
                  </div>
                )}

                {simType === "general" && (
                  <div className="flex items-center gap-2">
                    {[1, 2, 3].map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setSimStep(step)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition border ${
                          simStep === step
                            ? "bg-[#00F5D4] text-slate-950 border-[#00F5D4]"
                            : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                        }`}
                      >
                        Bước {step}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Giải thích hiện tượng */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-1.5 leading-relaxed">
                <div className="font-bold text-[#00F5D4] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#00F5D4]" />
                  <span>Giải thích bản chất hiện tượng:</span>
                </div>
                <p>
                  {simType === "ester-prep"
                    ? "H₂SO₄ đặc vừa đóng vai trò chất xúc tác cho phản ứng ester hóa, vừa hút nước làm cân bằng dịch chuyển mạnh theo chiều thuận tạo nhiều ethyl acetate hơn. Dung dịch NaCl bão hòa làm tăng tỉ trọng pha nước giúp ester dễ dàng tách lớp nổi lên trên."
                    : simType === "saponification"
                    ? "Dung dịch NaCl bão hòa làm giảm độ tan của muối carboxylate (hiệu ứng ion chung và tăng tỉ trọng), khiến xà phòng bị đông kết thành khối nhẹ xốp nổi lên trên mặt dung dịch để dễ dàng vớt và đổ khuôn."
                    : simType === "glucose-tollens"
                    ? "Nhóm chức aldehyde (-CH=O) của phân tử Glucose khử phức bạc [Ag(NH₃)₂]⁺ thành kim loại bạc Ag tự do. Khi đun nóng nhẹ và giữ yên ống nghiệm, lớp bạc sinh ra bám đều trên bề mặt thủy tinh tạo thành lớp gương soi hoàn hảo."
                    : simType === "starch-iodine"
                    ? "Phân tử amylose có cấu trúc xoắn ốc dạng lò xo. Phân tử I₂ bị giữ chặt trong lòng ống xoắn tạo phức màu xanh tím. Khi đun nóng, chuyển động nhiệt làm đứt gãy cấu trúc xoắn giải phóng I₂ làm mất màu; để nguội thì xoắn lại và xanh tím trở lại."
                    : simType === "biuret-protein"
                    ? "Hai hay nhiều liên kết peptide (-CO-NH-) ở các chuỗi liền kề nhau phối trí với ion Cu²⁺ trong môi trường kiềm mạnh tạo thành phức chất màu tím đặc trưng. Đây là phản ứng định tính kinh điển của protein."
                    : simType === "electrolysis"
                    ? "Dưới tác dụng của dòng điện một chiều, ion Cu²⁺ di chuyển về cực âm (Cathode) nhận 2e tạo Cu kim loại bám màu đỏ. Nước tại cực dương (Anode) nhường electron bị oxi hóa tạo khí O₂ bay lên và ion H⁺ làm dung dịch có tính acid mạnh."
                    : simType === "galvanic"
                    ? "Thanh Zn có tính khử mạnh hơn Cu nên nhường 2e tạo Zn²⁺ đi vào dung dịch. Các electron chạy qua dây dẫn làm kim vôn kế lệch 1.10 V sang cực Cu, tại đó Cu²⁺ nhận electron bám thành kim loại Cu đỏ. Cầu muối KCl chuyển ion Cl⁻ sang cốc Zn và K⁺ sang cốc Cu để trung hòa điện tích."
                    : simType === "equilibrium"
                    ? "Phản ứng 2NO₂ (nâu đỏ) ⇌ N₂O₄ (không màu) có ΔᵣH° < 0 (chiều thuận là tỏa nhiệt). Khi hạ nhiệt độ (nước đá), cân bằng dịch chuyển theo chiều tỏa nhiệt để chống lại sự giảm nhiệt ⇒ tạo N₂O₄ không màu. Khi tăng nhiệt độ, cân bằng dịch chuyển theo chiều thu nhiệt ⇒ tạo nhiều NO₂ màu nâu đỏ đậm."
                    : "Quan sát sự biến đổi chất, màu sắc dung dịch và tạo sản phẩm mới theo tiến trình phản ứng hóa học."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LUYỆN TẬP & TRẮC NGHIỆM NHANH */}
      {activeTab === "QUIZ" && (
        <div className="rounded-3xl lab-glass-card border border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400 shrink-0" />
                Kiểm Tra Nhanh Độ Hiểu Bài (Checkpoint Quiz)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Trả lời nhanh các câu hỏi để kiểm tra kiến thức vừa học chuẩn ma trận 2025.
              </p>
            </div>
            {submittedQuiz && (
              <button
                type="button"
                onClick={() => {
                  setSelectedAnswers({});
                  setSubmittedQuiz(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                Làm Lại
              </button>
            )}
          </div>

          {(!lesson.topic.questions || lesson.topic.questions.length === 0) ? (
            <div className="p-8 text-center text-xs text-slate-300 bg-slate-950/60 rounded-2xl border border-slate-800 space-y-5">
              <div className="space-y-1.5 max-w-lg mx-auto">
                <p className="text-sm font-bold text-white">
                  Chưa có câu hỏi luyện tập trực tiếp cho bài này
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Em có thể chọn ngay một trong 3 cách ôn tập nhanh bên dưới để củng cố kiến thức bài &ldquo;{lesson.title}&rdquo;.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/student/exams"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:brightness-110 transition"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Luyện Bộ Đề Chuẩn 2025</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab("FLASHCARDS")}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-bold text-xs transition cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Ôn nhanh với Thẻ Ghi Nhớ</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("AI_TUTOR");
                    handleSendAiMessage(
                      `Hãy tạo giúp em 3 câu hỏi trắc nghiệm ôn tập ngắn (kèm đáp án và lời giải súc tích) về bài "${lesson.title}".`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 font-bold text-xs transition cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>Nhờ Gia Sư AI tạo 3 câu hỏi ôn bài</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {lesson.topic.questions.map((q, qIndex) => {
                let options: Record<string, string> = {};
                try {
                  options = q.optionsJson ? JSON.parse(q.optionsJson) : {};
                } catch (e) {}

                const studentAns = selectedAnswers[q.id];
                const isCorrect = studentAns === q.correctOption;

                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        #{qIndex + 1}
                      </span>
                      <div className="text-sm font-semibold text-white leading-relaxed">
                        <ChemFormula content={q.stem} />
                      </div>
                    </div>

                    {/* Options list */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {Object.entries(options).map(([key, val]) => {
                        const isChosen = studentAns === key;
                        let optionStyle =
                          "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white";

                        if (submittedQuiz) {
                          if (key === q.correctOption) {
                            optionStyle =
                              "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold";
                          } else if (isChosen && !isCorrect) {
                            optionStyle =
                              "bg-rose-500/20 border-rose-500 text-rose-300 font-bold";
                          }
                        } else if (isChosen) {
                          optionStyle =
                            "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] font-bold";
                        }

                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={submittedQuiz}
                            onClick={() =>
                              setSelectedAnswers({
                                ...selectedAnswers,
                                [q.id]: key,
                              })
                            }
                            className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer flex items-center gap-2.5 ${optionStyle}`}
                          >
                            <span className="w-6 h-6 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center font-mono font-bold shrink-0">
                              {key}
                            </span>
                            <span className="flex-1">
                              <ChemFormula content={val} />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Feedback when submitted */}
                    {submittedQuiz && (
                      <div
                        className={`p-4 rounded-xl text-xs space-y-1.5 border ${
                          isCorrect
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                            : "bg-rose-500/10 border-rose-500/30 text-rose-200"
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1.5">
                          {isCorrect ? (
                            <>
                              <Check className="w-4 h-4 text-emerald-400" />
                              <span>Chính xác! (+1 điểm)</span>
                            </>
                          ) : (
                            <>
                              <X className="w-4 h-4 text-rose-400" />
                              <span>Chưa chính xác! Đáp án đúng là {q.correctOption}</span>
                            </>
                          )}
                        </div>
                        <div className="text-slate-300 pt-1 leading-relaxed">
                          <strong>Lời giải chi tiết:</strong>{" "}
                          <ChemFormula content={q.explanation} />
                        </div>
                        {q.commonMisconception && (
                          <div className="text-[11px] text-amber-300 pt-1">
                            ⚠️ <strong>Bẫy học sinh hay mắc phải:</strong>{" "}
                            <ChemFormula content={q.commonMisconception} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Submit Quiz button */}
              {!submittedQuiz && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmittedQuiz(true)}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 hover:brightness-110 transition cursor-pointer"
                  >
                    Kiểm Tra Kết Quả Trắc Nghiệm
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TRỢ LÝ AI GIA SƯ SOCRATIC CO-PILOT */}
      {activeTab === "AI_TUTOR" && (
        <div className="rounded-3xl lab-glass-card border border-purple-500/30 p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-800/80 pb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-purple-400" />
              Gia Sư Socratic AI Đồng Hành Cùng Bài Học
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Hỏi đáp thắc mắc về bài giảng này. AI sẽ gợi mở từng bước tư duy theo 4 định luật bảo toàn.
            </p>
          </div>

          {/* Prompt presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400 font-mono">Gợi ý câu hỏi:</span>
            {[
              "Giải thích rõ hơn về quy tắc gọi tên IUPAC trong bài",
              "Tại sao lại có trường hợp phản ứng đặc biệt?",
              "Làm thế nào áp dụng bảo toàn khối lượng vào dạng bài này?",
            ].map((preset, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendAiMessage(preset)}
                className="text-[11px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-purple-300 hover:text-white hover:border-purple-500 transition cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Chat log */}
          <div className="h-72 overflow-y-auto space-y-3 p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs">
            {aiChatMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-2">
                <Sparkles className="w-6 h-6 text-purple-400/50" />
                <p>Hãy đặt bất kỳ câu hỏi nào về bài học này để AI giải đáp nhé!</p>
              </div>
            ) : (
              aiChatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[#00F5D4]/15 border border-[#00F5D4]/30 text-white"
                        : "bg-purple-950/40 border border-purple-500/30 text-slate-200"
                    }`}
                  >
                    <div className="font-bold text-[10px] uppercase font-mono mb-1 text-slate-400 flex flex-wrap items-center gap-1.5">
                      <span>{msg.sender === "user" ? "Bạn" : "Gia sư Socratic AI"}</span>
                      {msg.sender === "ai" && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 lowercase">
                          tra cứu: {msg.toolsUsed.join(", ")}
                        </span>
                      )}
                    </div>
                    <div>
                      <ChemFormula content={msg.text} />
                    </div>
                    {msg.sender === "ai" && msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-purple-500/20 flex flex-wrap gap-1.5">
                        {msg.actions.map((a, aIdx) => (
                          <Link
                            key={aIdx}
                            href={a.href}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
                          >
                            <ArrowRight className="w-3 h-3 shrink-0" />
                            <span>{a.label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {aiLoading && (
              <div className="flex justify-start">
                <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-500/20 text-purple-300 text-xs flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>Gia sư AI đang tư duy và chuẩn bị câu trả lời...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input field */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendAiMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={aiInputText}
              onChange={(e) => setAiInputText(e.target.value)}
              placeholder="Nhập thắc mắc của bạn về bài học này..."
              className="flex-1 h-11 min-w-0 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 transition"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiInputText.trim()}
              className="h-11 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-purple-600/20 shrink-0 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Gửi</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: FLASHCARDS GHI NHỚ TƯƠNG TÁC */}
      {activeTab === "FLASHCARDS" && (
        <div className="rounded-3xl lab-glass-card border border-sky-500/30 p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-800/80 pb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400 shrink-0" />
              Thẻ Ghi Nhớ Tương Tác 2 Mặt (Spaced Repetition Flashcards)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Bấm vào thẻ để lật mặt sau và kiểm tra khả năng ghi nhớ công thức, danh pháp IUPAC.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {flashcardsList.map((card, idx) => {
              const isFlipped = Boolean(flippedCards[idx]);

              return (
                <div
                  key={idx}
                  onClick={() =>
                    setFlippedCards({
                      ...flippedCards,
                      [idx]: !isFlipped,
                    })
                  }
                  className={`min-h-48 rounded-2xl p-5 border transition-all duration-500 cursor-pointer flex flex-col justify-between select-none shadow-lg ${
                    isFlipped
                      ? "bg-slate-900 border-[#00F5D4]/60 shadow-[#00F5D4]/10"
                      : "bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:-translate-y-1"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300">
                      {card.tag}
                    </span>
                    <span className="text-slate-500">
                      {isFlipped ? "Đáp án" : "Câu hỏi (Bấm lật)"}
                    </span>
                  </div>

                  <div className="my-auto text-xs leading-relaxed text-center font-semibold">
                    {isFlipped ? (
                      <div className="text-[#00F5D4]">
                        <ChemFormula content={card.back} />
                      </div>
                    ) : (
                      <div className="text-white">{card.front}</div>
                    )}
                  </div>

                  <div className="text-[10px] text-center font-mono text-slate-500">
                    {isFlipped ? "Bấm để quay lại câu hỏi" : "Bấm để xem đáp án"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Bottom Previous / Next Lesson Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-slate-800/80">
        {prevLesson ? (
          <Link
            href={`/student/learn/${prevLesson.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <div className="text-left min-w-0">
              <div className="text-[10px] text-slate-500">Bài trước</div>
              <div className="truncate max-w-[140px] sm:max-w-[200px]">{prevLesson.title}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson ? (
          <Link
            href={`/student/learn/${nextLesson.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 hover:bg-[#00F5D4]/25 text-xs font-bold text-[#00F5D4] transition"
          >
            <div className="text-right min-w-0">
              <div className="text-[10px] text-slate-400">Bài tiếp theo</div>
              <div className="truncate max-w-[140px] sm:max-w-[200px]">{nextLesson.title}</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        ) : (
          <Link
            href="/student/learn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs whitespace-nowrap"
          >
            <span>Hoàn thành chuyên đề</span>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          </Link>
        )}
      </div>
    </main>
  );
}
