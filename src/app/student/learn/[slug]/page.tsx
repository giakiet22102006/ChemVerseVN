"use client";

import React, { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, FlaskConical } from "lucide-react";
import {
  formatChemicalProse,
  parseJsonArray,
  resolveSimType,
  type AiChatMessage,
  type FlashcardItem,
  type IupacGlossaryItem,
  type LessonData,
  type LessonTab,
} from "./_data/types";
import { LessonHeaderBanner } from "./_components/LessonHeaderBanner";
import { LessonTheoryTab } from "./_components/LessonTheoryTab";
import { LessonSimulationTab } from "./_components/LessonSimulationTab";
import { LessonQuizTab } from "./_components/LessonQuizTab";
import { LessonAiTutorTab } from "./_components/LessonAiTutorTab";
import { LessonFlashcardsTab } from "./_components/LessonFlashcardsTab";

export default function LessonStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<LessonTab>("THEORY");
  const [isCompleted, setIsCompleted] = useState(false);

  const [simStep, setSimStep] = useState<number>(1);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState<boolean>(false);

  const [lessonConversationId, setLessonConversationId] = useState<string | null>(null);
  const [aiChatMessages, setAiChatMessages] = useState<AiChatMessage[]>([]);
  const [aiInputText, setAiInputText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  const simType = useMemo(() => resolveSimType(slug), [slug]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("chemverse_completed_lessons");
      if (saved) {
        const list: unknown = JSON.parse(saved);
        setIsCompleted(Array.isArray(list) && list.includes(slug));
      } else {
        setIsCompleted(false);
      }
    } catch {
      setIsCompleted(false);
    }
  }, [slug]);

  const toggleCompleteLesson = () => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("chemverse_completed_lessons");
      let list: string[] = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(list)) list = [];
      if (list.includes(slug)) {
        list = list.filter((s) => s !== slug);
        setIsCompleted(false);
      } else {
        list.push(slug);
        setIsCompleted(true);
      }
      localStorage.setItem("chemverse_completed_lessons", JSON.stringify(list));
    } catch {
      setIsCompleted((prev) => !prev);
    }
  };

  const fetchLesson = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/student/lessons/${slug}`, { cache: "no-store" });
      const data = await res.json();
      if (data.ok && data.lesson) {
        setLesson(data.lesson);
      } else {
        setLesson(null);
        setLoadError(data.error || "Không tìm thấy bài học này.");
      }
    } catch {
      setLesson(null);
      setLoadError("Không thể kết nối máy chủ để tải bài học.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  const fetchLessonAiHistory = useCallback(async (lessonSlug: string) => {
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
      setLessonConversationId((prev) => prev);
    }
  }, []);

  useEffect(() => {
    setLessonConversationId(null);
    setAiChatMessages([]);
    fetchLesson();
    fetchLessonAiHistory(slug);
  }, [slug, fetchLesson, fetchLessonAiHistory]);

  useEffect(() => {
    if (activeTab === "AI_TUTOR" && !lessonConversationId && aiChatMessages.length === 0) {
      fetchLessonAiHistory(lesson?.slug || slug);
    }
  }, [activeTab, lesson?.slug, slug, lessonConversationId, aiChatMessages.length, fetchLessonAiHistory]);

  const handleSendAiMessage = async (textToSend?: string) => {
    const question = (textToSend || aiInputText).trim();
    if (!question || aiLoading) return;

    setAiInputText("");
    const newChat: AiChatMessage[] = [...aiChatMessages, { sender: "user", text: question }];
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
    } catch {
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
        <p className="text-slate-300">{loadError || "Không tìm thấy bài học này."}</p>
        <Link
          href="/student/learn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Lộ trình
        </Link>
      </main>
    );
  }

  const keyEquations = parseJsonArray<string>(lesson.keyEquationsJson);
  const iupacGlossary = parseJsonArray<IupacGlossaryItem>(lesson.iupacGlossaryJson);
  const conservationTips = parseJsonArray<string>(lesson.conservationTipsJson);

  const topicLessons = lesson.topic.lessons || [];
  const currentIdx = topicLessons.findIndex((l) => l.slug === lesson.slug);
  const prevLesson = currentIdx > 0 ? topicLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx < topicLessons.length - 1 ? topicLessons[currentIdx + 1] : null;

  const flashcardsList: FlashcardItem[] = [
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
      <LessonHeaderBanner
        lesson={lesson}
        isCompleted={isCompleted}
        activeTab={activeTab}
        onToggleComplete={toggleCompleteLesson}
        onSelectTab={setActiveTab}
      />

      {/* 3. Tab Contents */}
      {activeTab === "THEORY" && (
        <LessonTheoryTab
          contentMarkdown={lesson.contentMarkdown}
          topicTitle={lesson.topic.title}
          durationMinutes={lesson.durationMinutes}
          keyEquations={keyEquations}
          iupacGlossary={iupacGlossary}
          conservationTips={conservationTips}
          onNavigateToSimulation={() => setActiveTab("SIMULATION")}
          onNavigateToQuiz={() => setActiveTab("QUIZ")}
        />
      )}

      {activeTab === "SIMULATION" && (
        <LessonSimulationTab simType={simType} simStep={simStep} onSelectStep={setSimStep} />
      )}

      {activeTab === "QUIZ" && (
        <LessonQuizTab
          lessonTitle={lesson.title}
          questions={lesson.topic.questions || []}
          selectedAnswers={selectedAnswers}
          submittedQuiz={submittedQuiz}
          onSelectAnswer={(qId, key) =>
            setSelectedAnswers((prev) => ({ ...prev, [qId]: key }))
          }
          onSubmitQuiz={() => setSubmittedQuiz(true)}
          onResetQuiz={() => {
            setSelectedAnswers({});
            setSubmittedQuiz(false);
          }}
          onGoToFlashcards={() => setActiveTab("FLASHCARDS")}
          onAskAiForQuiz={() => {
            setActiveTab("AI_TUTOR");
            handleSendAiMessage(
              `Hãy tạo giúp em 3 câu hỏi trắc nghiệm ôn tập ngắn (kèm đáp án và lời giải súc tích) về bài "${lesson.title}".`
            );
          }}
        />
      )}

      {activeTab === "AI_TUTOR" && (
        <LessonAiTutorTab
          messages={aiChatMessages}
          inputText={aiInputText}
          loading={aiLoading}
          onInputChange={setAiInputText}
          onSendMessage={handleSendAiMessage}
        />
      )}

      {activeTab === "FLASHCARDS" && (
        <LessonFlashcardsTab
          cards={flashcardsList}
          flippedCards={flippedCards}
          onToggleFlip={(idx) =>
            setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }))
          }
        />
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
