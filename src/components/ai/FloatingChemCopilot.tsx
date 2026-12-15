"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { useActiveExamState } from "@/hooks/useActiveExamState";
import { apiFetch } from "@/lib/api-client";
import type { AiActionChip } from "@/lib/ai-tools";
import {
  CONTEXT_LABELS,
  derivePageContext,
  mapHistoryMessages,
  type CopilotMessage,
} from "./copilot-utils";
import { CopilotDrawer } from "./CopilotDrawer";

interface HistoryApiResponse {
  ok?: boolean;
  error?: string;
  conversation?: { id?: string } | null;
  messages?: unknown[];
}

interface SendApiResponse {
  ok?: boolean;
  error?: string;
  conversationId?: string;
  replyText?: string;
  actions?: AiActionChip[];
  toolsUsed?: string[];
}

export function FloatingChemCopilot() {
  const { user, isLoading } = useSessionGuard();
  const pathname = usePathname() ?? "";
  const { inActiveExam, hasExamSignal } = useActiveExamState(pathname);

  const [isOpen, setIsOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const loadedContextKeyRef = useRef<string | null>(null);
  const historyAbortRef = useRef<AbortController | null>(null);
  const sendAbortRef = useRef<AbortController | null>(null);

  const isAuthPage = pathname === "/auth" || pathname.startsWith("/auth/");
  const isAdminPortal = pathname.startsWith("/admin-portal");
  const isDedicatedAiTutorPage = pathname.startsWith("/student/ai-tutor");
  const isExamRoute =
    pathname.startsWith("/student/exam/") || pathname.startsWith("/student/exams/");
  const isExamBlocked = inActiveExam || (isExamRoute && !hasExamSignal);
  const isRouteHidden = isExamBlocked || isAuthPage || isAdminPortal;

  const pageContext = useMemo(() => derivePageContext(pathname), [pathname]);

  const endpoint = useMemo(() => {
    if (!user || user.role === "STUDENT") return "/api/student/ai-tutor";
    if (pathname.startsWith("/student/") || pathname.startsWith("/tools/")) {
      return "/api/student/ai-tutor";
    }
    return "/api/teacher/ai-assistant";
  }, [user, pathname]);

  const isTeacherMode = endpoint === "/api/teacher/ai-assistant";

  const contextKey = useMemo(
    () => `${endpoint}::${pageContext.entityType ?? "global"}::${pageContext.entityId ?? ""}`,
    [endpoint, pageContext.entityType, pageContext.entityId]
  );

  // Tự động đóng drawer nếu bước vào phòng thi hoặc trang bị chặn
  useEffect(() => {
    if (isRouteHidden) {
      setIsOpen(false);
    }
  }, [isRouteHidden]);

  // Hủy request đang chạy khi unmount
  useEffect(() => {
    return () => {
      historyAbortRef.current?.abort();
      sendAbortRef.current?.abort();
    };
  }, []);

  // Cuộn xuống cuối khi có tin nhắn mới
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSending, isOpen]);

  // Nạp lại lịch sử hội thoại khi mở drawer hoặc chuyển pathname sang ngữ cảnh khác
  const loadConversationHistory = useCallback(async () => {
    if (!user || isRouteHidden) return;

    historyAbortRef.current?.abort();
    const controller = new AbortController();
    historyAbortRef.current = controller;

    setIsFetchingHistory(true);
    setErrorText(null);

    const params = new URLSearchParams();
    params.set("contextType", pageContext.entityType || "global");
    if (pageContext.entityId) {
      params.set("contextId", pageContext.entityId);
    }

    const res = await apiFetch<HistoryApiResponse>(`${endpoint}?${params.toString()}`, {
      method: "GET",
      signal: controller.signal,
    });

    if (res.aborted) return;

    if (!res.ok || !res.data?.ok) {
      setErrorText(res.error || res.data?.error || "Không thể tải lịch sử hội thoại.");
      setIsFetchingHistory(false);
      return;
    }

    setConversationId(res.data.conversation?.id ?? null);
    setMessages(mapHistoryMessages(res.data.messages));
    loadedContextKeyRef.current = contextKey;
    setIsFetchingHistory(false);
  }, [user, isRouteHidden, endpoint, pageContext.entityType, pageContext.entityId, contextKey]);

  useEffect(() => {
    if (!isOpen || !user || isRouteHidden) return;
    if (loadedContextKeyRef.current === contextKey) return;
    void loadConversationHistory();
  }, [isOpen, user, isRouteHidden, contextKey, loadConversationHistory]);

  const handleNewConversation = () => {
    historyAbortRef.current?.abort();
    sendAbortRef.current?.abort();
    setConversationId(null);
    setMessages([]);
    setErrorText(null);
    loadedContextKeyRef.current = contextKey;
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSending || isExamBlocked || !user) return;

    sendAbortRef.current?.abort();
    const controller = new AbortController();
    sendAbortRef.current = controller;

    const tempUserMsg: CopilotMessage = {
      id: `local-${Date.now()}`,
      sender: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setInputValue("");
    setErrorText(null);
    setIsSending(true);

    const payload: Record<string, unknown> = {
      message: trimmed,
      conversationId,
      pageContext,
    };
    if (!isTeacherMode) {
      payload.mode = "chat";
      payload.persona = "socratic";
    }

    const res = await apiFetch<SendApiResponse>(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.aborted) return;

    if (!res.ok || !res.data?.ok) {
      setErrorText(res.error || res.data?.error || "Trợ lý AI chưa thể phản hồi lúc này.");
      setIsSending(false);
      return;
    }

    if (res.data.conversationId) {
      setConversationId(String(res.data.conversationId));
    }

    const aiMsg: CopilotMessage = {
      id: `ai-${Date.now()}`,
      sender: "ai",
      content: String(res.data.replyText ?? ""),
      actions: Array.isArray(res.data.actions) ? res.data.actions : [],
      toolsUsed: Array.isArray(res.data.toolsUsed) ? res.data.toolsUsed : [],
    };

    setMessages((prev) => [...prev, aiMsg]);
    setIsSending(false);
  };

  if (isLoading || !user || isRouteHidden || isDedicatedAiTutorPage) {
    return null;
  }

  const contextLabel =
    CONTEXT_LABELS[pageContext.entityType ?? "global"] ?? "Trợ lý ChemVerse toàn cục";

  return (
    <>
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

      {isOpen && (
        <CopilotDrawer
          userFullName={user.fullName}
          isTeacherMode={isTeacherMode}
          contextLabel={contextLabel}
          messages={messages}
          inputValue={inputValue}
          isFetchingHistory={isFetchingHistory}
          isSending={isSending}
          errorText={errorText}
          messagesEndRef={messagesEndRef}
          onInputChange={setInputValue}
          onSendMessage={(e) => void handleSendMessage(e)}
          onNewConversation={handleNewConversation}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
