"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  User as UserIcon,
  Wrench,
  X,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import type { AiActionChip, AiPageContext } from "@/lib/ai-tools";

// Code-split KaTeX + mhchem để không kéo ~100KB JS/CSS xuống trang chủ khi chưa mở Copilot
const ChemFormula = dynamic(
  () => import("@/components/chem/ChemFormula").then((m) => m.ChemFormula),
  { ssr: false }
);

interface CopilotMessage {
  id: string;
  sender: "user" | "ai";
  content: string;
  actions?: AiActionChip[];
  toolsUsed?: string[];
  createdAt?: string;
}

const CONTEXT_LABELS: Record<string, string> = {
  lesson: "Bài học hiện tại",
  "virtual-lab": "Phòng thí nghiệm ảo",
  "reaction-chain": "Chuỗi phản ứng",
  "molecular-3d": "Mô hình phân tử 3D",
  "exam-review": "Xem lại bài thi",
  classroom: "Quản lý lớp học",
  "teacher-dashboard": "Bảng điều khiển Giáo viên",
  global: "Trợ lý ChemVerse toàn cục",
};

function derivePageContext(pathname: string): AiPageContext {
  if (pathname.startsWith("/student/learn/")) {
    const slugSegment = pathname.slice("/student/learn/".length).split("/")[0];
    if (slugSegment) {
      return {
        route: pathname,
        entityType: "lesson",
        entityId: decodeURIComponent(slugSegment),
      };
    }
  }

  if (pathname.startsWith("/student/exam/")) {
    const examSegment = pathname.slice("/student/exam/".length).split("/")[0];
    if (examSegment) {
      return {
        route: pathname,
        entityType: "exam-review",
        entityId: decodeURIComponent(examSegment),
      };
    }
  }

  if (pathname.startsWith("/student/virtual-lab")) {
    return { route: pathname, entityType: "virtual-lab" };
  }

  if (pathname.startsWith("/student/reaction-chains")) {
    return { route: pathname, entityType: "reaction-chain" };
  }

  if (pathname.startsWith("/student/molecular-3d")) {
    return { route: pathname, entityType: "molecular-3d" };
  }

  if (pathname.startsWith("/teacher/classrooms/")) {
    const idSegment = pathname.slice("/teacher/classrooms/".length).split("/")[0];
    if (idSegment) {
      return {
        route: pathname,
        entityType: "classroom",
        entityId: decodeURIComponent(idSegment),
      };
    }
  }

  if (pathname.startsWith("/teacher/dashboard")) {
    return { route: pathname, entityType: "teacher-dashboard" };
  }

  return { route: pathname, entityType: "global" };
}

export function FloatingChemCopilot() {
  const { user, isLoading } = useSessionGuard();
  const pathname = usePathname() ?? "";

  const [isOpen, setIsOpen] = useState(false);
  const [inActiveExam, setInActiveExam] = useState(false);
  const [hasExamSignal, setHasExamSignal] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const loadedContextKeyRef = useRef<string | null>(null);

  const isAuthPage = pathname === "/auth" || pathname.startsWith("/auth/");
  const isAdminPortal = pathname.startsWith("/admin-portal");
  const isDedicatedAiTutorPage = pathname.startsWith("/student/ai-tutor");
  const isExamRoute =
    pathname.startsWith("/student/exam/") || pathname.startsWith("/student/exams/");

  // Lắng nghe sự kiện chemverse:exam-state & đọc dataset.inActiveExam để khóa/mở khóa AI tức thời
  useEffect(() => {
    const syncFromDom = () => {
      if (typeof document === "undefined") return;
      const val = document.body.dataset.inActiveExam;
      if (val === "true") {
        setInActiveExam(true);
        setHasExamSignal(true);
      } else if (val === "false") {
        setInActiveExam(false);
        setHasExamSignal(true);
      } else {
        setInActiveExam(false);
        setHasExamSignal(false);
      }
    };

    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setInActiveExam(custom.detail.inActiveExam);
        setHasExamSignal(true);
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () => window.removeEventListener("chemverse:exam-state", handleExamState);
  }, []);

  useEffect(() => {
    if (!isExamRoute) {
      setInActiveExam(false);
      setHasExamSignal(false);
      return;
    }

    if (typeof document !== "undefined") {
      const val = document.body.dataset.inActiveExam;
      if (val === "true") {
        setInActiveExam(true);
        setHasExamSignal(true);
      } else if (val === "false") {
        setInActiveExam(false);
        setHasExamSignal(true);
      } else {
        // Trên route phòng thi nhưng chưa có tín hiệu review -> mặc định khóa để không lộ flash
        setInActiveExam(true);
        setHasExamSignal(false);
      }
    }
  }, [pathname, isExamRoute]);

  const isExamBlocked = inActiveExam || (isExamRoute && !hasExamSignal);

  const pageContext = useMemo(() => derivePageContext(pathname), [pathname]);

  const endpoint = useMemo(() => {
    if (!user) return "/api/student/ai-tutor";
    if (user.role === "STUDENT") {
      return "/api/student/ai-tutor";
    }
    if (pathname.startsWith("/student/") || pathname.startsWith("/tools/")) {
      return "/api/student/ai-tutor";
    }
    return "/api/teacher/ai-assistant";
  }, [user, pathname]);

  const isTeacherMode = endpoint === "/api/teacher/ai-assistant";

  const contextKey = useMemo(
    () =>
      `${endpoint}::${pageContext.entityType ?? "global"}::${pageContext.entityId ?? ""}`,
    [endpoint, pageContext.entityType, pageContext.entityId]
  );

  // Tự động đóng drawer nếu bước vào phòng thi hoặc trang bị chặn
  useEffect(() => {
    if (isExamBlocked || isAuthPage || isAdminPortal) {
      setIsOpen(false);
    }
  }, [isExamBlocked, isAuthPage, isAdminPortal]);

  // Cuộn xuống cuối khi có tin nhắn mới
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSending, isOpen]);

  // Nạp lại lịch sử hội thoại khi mở drawer hoặc chuyển pathname sang ngữ cảnh khác
  const loadConversationHistory = useCallback(async () => {
    if (!user || isExamBlocked || isAuthPage || isAdminPortal) return;

    setIsFetchingHistory(true);
    setErrorText(null);

    try {
      const params = new URLSearchParams();
      params.set("contextType", pageContext.entityType || "global");
      if (pageContext.entityId) {
        params.set("contextId", pageContext.entityId);
      }

      const res = await fetch(`${endpoint}?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Không thể tải lịch sử hội thoại.");
      }

      setConversationId(data.conversation?.id ?? null);
      const loadedMessages: CopilotMessage[] = Array.isArray(data.messages)
        ? data.messages.map((m: Record<string, unknown>) => ({
            id: String(m.id ?? Math.random()),
            sender: m.sender === "user" ? "user" : "ai",
            content: String(m.content ?? ""),
            actions: Array.isArray(m.actions) ? (m.actions as AiActionChip[]) : [],
            toolsUsed: Array.isArray(m.toolsUsed)
              ? (m.toolsUsed as string[])
              : [],
            createdAt: typeof m.createdAt === "string" ? m.createdAt : undefined,
          }))
        : [];
      setMessages(loadedMessages);
      loadedContextKeyRef.current = contextKey;
    } catch (err) {
      setErrorText((err as Error).message || "Lỗi kết nối trợ lý AI.");
    } finally {
      setIsFetchingHistory(false);
    }
  }, [
    user,
    isExamBlocked,
    isAuthPage,
    isAdminPortal,
    endpoint,
    pageContext.entityType,
    pageContext.entityId,
    contextKey,
  ]);

  useEffect(() => {
    if (!isOpen || !user || isExamBlocked || isAuthPage || isAdminPortal) return;
    if (loadedContextKeyRef.current === contextKey) return;
    void loadConversationHistory();
  }, [
    isOpen,
    user,
    isExamBlocked,
    isAuthPage,
    isAdminPortal,
    contextKey,
    loadConversationHistory,
  ]);

  const handleNewConversation = () => {
    setConversationId(null);
    setMessages([]);
    setErrorText(null);
    loadedContextKeyRef.current = contextKey;
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSending || isExamBlocked || !user) return;

    const tempUserMsg: CopilotMessage = {
      id: `local-${Date.now()}`,
      sender: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setInputValue("");
    setErrorText(null);
    setIsSending(true);

    try {
      const payload: Record<string, unknown> = {
        message: trimmed,
        conversationId,
        pageContext,
      };
      if (!isTeacherMode) {
        payload.mode = "chat";
        payload.persona = "socratic";
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Trợ lý AI chưa thể phản hồi lúc này.");
      }

      if (data.conversationId) {
        setConversationId(String(data.conversationId));
      }

      const aiMsg: CopilotMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        content: String(data.replyText ?? ""),
        actions: Array.isArray(data.actions) ? (data.actions as AiActionChip[]) : [],
        toolsUsed: Array.isArray(data.toolsUsed)
          ? (data.toolsUsed as string[])
          : [],
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setErrorText((err as Error).message || "Không thể gửi tin nhắn.");
    } finally {
      setIsSending(false);
    }
  };

  // Ẩn hoàn toàn trên trang Auth, Admin Portal, trang Gia sư AI toàn màn hình và khi đang trong phòng thi hoạt động
  if (isLoading || !user || isAuthPage || isAdminPortal || isDedicatedAiTutorPage || isExamBlocked) {
    return null;
  }

  const contextLabel =
    CONTEXT_LABELS[pageContext.entityType ?? "global"] ??
    "Trợ lý ChemVerse toàn cục";

  return (
    <>
      {/* Nút Toggle nổi */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở Trợ lý AI ChemVerse"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 w-11 h-11 sm:w-12 sm:h-12 rounded-full z-40 flex items-center justify-center bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 shadow-[0_8px_30px_rgba(0,245,212,0.35)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <Sparkles className="w-5 h-5 shrink-0" />
        </button>
      )}

      {/* Drawer / Popup Trợ lý AI Global */}
      {isOpen && (
        <aside
          aria-label="Floating AI Copilot ChemVerse"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[9150] w-[400px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100dvh-5.5rem)] flex flex-col rounded-2xl border border-cyan-500/30 bg-slate-950/95 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400/20 to-teal-500/20 border border-cyan-400/40 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-cyan-300" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-100 truncate">
                  {isTeacherMode ? "Trợ lý Giáo viên AI" : "Gia sư Hóa học AI"}
                </p>
                <p className="text-[11px] text-cyan-300/80 truncate">
                  {contextLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleNewConversation}
                title="Cuộc trò chuyện mới"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cuộc trò chuyện mới</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng Trợ lý AI"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Danh sách tin nhắn */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {isFetchingHistory && messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
                <span>Đang tải lịch sử hội thoại...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs text-slate-300 space-y-2">
                <p className="font-medium text-cyan-300">
                  {isTeacherMode
                    ? `Xin chào thầy/cô ${user.fullName}!`
                    : `Chào ${user.fullName}! Mình có thể giúp gì cho bạn?`}
                </p>
                <p className="text-slate-400 leading-relaxed">
                  {isTeacherMode
                    ? "Hỏi mình về số liệu lớp học, phân tích lỗ hổng kiến thức hoặc gợi ý kế hoạch ôn tập GDPT 2018."
                    : "Hỏi bất kỳ phương trình, cơ chế phản ứng, cân bằng oxi hóa - khử hoặc bài học Hóa học nào."}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-cyan-300" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed break-words ${
                        isUser
                          ? "bg-cyan-500/20 border border-cyan-400/30 text-slate-100"
                          : "bg-slate-900/90 border border-slate-800 text-slate-200"
                      }`}
                    >
                      <ChemFormula content={msg.content} />

                      {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 text-[10px] text-slate-400">
                          <Wrench className="w-3 h-3 text-cyan-400/80 shrink-0" />
                          <span className="truncate">
                            Đã tra cứu: {msg.toolsUsed.join(", ")}
                          </span>
                        </div>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.actions.map((act, idx) => (
                            <Link
                              key={`${act.href}-${idx}`}
                              href={act.href}
                              className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25 hover:border-cyan-300 transition-colors"
                            >
                              <span>{act.label}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-slate-300" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-cyan-300/90 px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang suy nghĩ...</span>
              </div>
            )}

            {errorText && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {errorText}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Form nhập liệu */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-slate-800 bg-slate-900/70 flex items-end gap-2"
          >
            <textarea
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage();
                }
              }}
              placeholder={
                isTeacherMode
                  ? "Hỏi về lớp học, lỗ hổng kiến thức..."
                  : "Nhập câu hỏi Hóa học..."
              }
              disabled={isSending}
              className="flex-1 min-w-0 min-h-9 resize-none rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-1.5 leading-5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 max-h-24"
            />
            <button
              type="submit"
              disabled={isSending || !inputValue.trim()}
              aria-label="Gửi tin nhắn"
              className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
