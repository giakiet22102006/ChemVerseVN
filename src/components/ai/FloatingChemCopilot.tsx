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
      {/* Nút toggle nổi: nền accent đặc (chữ trắng 5.2:1), không glow/scale */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở Trợ lý AI ChemVerse"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 w-11 h-11 sm:w-12 sm:h-12 rounded-full z-40 flex items-center justify-center bg-accent hover:bg-accent-hover text-white border border-accent-hover shadow-sm transition-[background-color,transform] duration-150 active:translate-y-0.5 cursor-pointer [color-scheme:light]"
        >
          <Bot className="w-5 h-5 shrink-0" aria-hidden="true" />
        </button>
      )}

      {/* Drawer / Popup Trợ lý AI Global — bề mặt sáng đặc theo Vibrant Lab Studio */}
      {isOpen && (
        <aside
          aria-label="Floating AI Copilot ChemVerse"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[9150] w-[400px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100dvh-5.5rem)] flex flex-col rounded-2xl border border-line bg-surface text-ink shadow-sm overflow-hidden [color-scheme:light]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line bg-surface">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-accent" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">
                  {isTeacherMode ? "Trợ lý giáo viên AI" : "Gia sư Hóa học AI"}
                </p>
                <p className="text-xs text-ink-muted truncate">
                  {contextLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleNewConversation}
                title="Cuộc trò chuyện mới"
                className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Cuộc trò chuyện mới</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng Trợ lý AI"
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Danh sách tin nhắn */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-canvas">
            {isFetchingHistory && messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-ink-muted gap-2 text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-accent" aria-hidden="true" />
                <span>Đang tải lịch sử hội thoại...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="rounded-xl border border-line bg-surface p-3.5 text-sm text-ink-secondary space-y-2">
                <p className="font-medium text-ink">
                  {isTeacherMode
                    ? `Xin chào thầy/cô ${user.fullName}.`
                    : `Chào ${user.fullName}, mình có thể giúp gì cho bạn?`}
                </p>
                <p className="leading-relaxed">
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
                      <div className="w-6 h-6 rounded-lg bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed break-words text-ink ${
                        isUser
                          ? "bg-accent-soft border border-accent/20"
                          : "bg-surface border border-line"
                      }`}
                    >
                      <ChemFormula content={msg.content} />

                      {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-line flex items-center gap-1 text-xs text-ink-muted">
                          <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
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
                              className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-surface px-2.5 py-1 text-xs font-medium text-accent-ink hover:bg-accent-soft transition-colors"
                            >
                              <span>{act.label}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-6 h-6 rounded-lg bg-subtle border border-line flex items-center justify-center shrink-0 mt-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-center gap-2 text-sm text-ink-muted px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" aria-hidden="true" />
                <span>Đang suy nghĩ...</span>
              </div>
            )}

            {errorText && (
              <div role="alert" className="rounded-xl border border-phenol/30 bg-phenol-soft px-3 py-2 text-sm text-phenol-ink">
                {errorText}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Form nhập liệu */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-line bg-surface flex items-end gap-2"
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
              aria-label="Câu hỏi cho trợ lý AI"
              placeholder={
                isTeacherMode
                  ? "Hỏi về lớp học, lỗ hổng kiến thức..."
                  : "Nhập câu hỏi Hóa học..."
              }
              disabled={isSending}
              className="flex-1 min-w-0 min-h-10 resize-none rounded-xl border border-line-strong bg-surface px-3 py-2 leading-5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent max-h-24"
            />
            {/* Nút gửi: nền accent đặc nên dùng chữ/icon trắng */}
            <button
              type="submit"
              disabled={isSending || !inputValue.trim()}
              aria-label="Gửi tin nhắn"
              className="h-10 w-10 shrink-0 rounded-xl bg-accent hover:bg-accent-hover text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
