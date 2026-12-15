"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ClassroomAiActionChip,
  ClassroomAiConversationSummary,
  ClassroomAiMessage,
} from "../_types";

export const CLASSROOM_AI_QUICK_PROMPTS = [
  "Phân tích phổ điểm & lỗ hổng của lớp này",
  "Nháp thông báo nhắc nhở học sinh chưa làm bài / điểm thấp",
];

interface AiHistoryResponse {
  ok?: boolean;
  conversation?: ClassroomAiConversationSummary;
  conversations?: ClassroomAiConversationSummary[];
  messages?: ClassroomAiMessage[];
}

interface AiPostResponse {
  ok?: boolean;
  error?: string;
  conversationId?: string;
  replyText?: string;
  actions?: ClassroomAiActionChip[];
  toolsUsed?: string[];
}

function findMatchedConversation(
  json: AiHistoryResponse,
  classroomId: string
): ClassroomAiConversationSummary | null {
  if (
    json.conversation?.contextType === "classroom" &&
    json.conversation?.contextId === classroomId
  ) {
    return json.conversation;
  }
  if (Array.isArray(json.conversations)) {
    return (
      json.conversations.find(
        (c) => c.contextType === "classroom" && c.contextId === classroomId
      ) ?? null
    );
  }
  return null;
}

export function useClassroomAi(classroomId: string, classroomName?: string) {
  const [open, setOpen] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ClassroomAiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!classroomId) return;
    const controller = new AbortController();
    setHistoryLoading(true);

    const loadHistory = async () => {
      try {
        const res = await fetch(
          `/api/teacher/ai-assistant?contextType=classroom&contextId=${encodeURIComponent(classroomId)}`,
          { signal: controller.signal }
        );
        const json = (await res.json()) as AiHistoryResponse;
        if (controller.signal.aborted || !json?.ok) return;

        const matched = findMatchedConversation(json, classroomId);
        if (!matched?.id) return;

        if (matched.id === json.conversation?.id && Array.isArray(json.messages)) {
          setConversationId(matched.id);
          setMessages(json.messages);
          return;
        }

        const detailRes = await fetch(
          `/api/teacher/ai-assistant?conversationId=${encodeURIComponent(matched.id)}`,
          { signal: controller.signal }
        );
        const detailJson = (await detailRes.json()) as AiHistoryResponse;
        if (!controller.signal.aborted && detailJson?.ok) {
          setConversationId(matched.id);
          setMessages(Array.isArray(detailJson.messages) ? detailJson.messages : []);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Không thể tải lịch sử AI Cố Vấn Lớp Học.");
        }
      } finally {
        if (!controller.signal.aborted) setHistoryLoading(false);
      }
    };

    void loadHistory();

    return () => {
      controller.abort();
    };
  }, [classroomId]);

  const handleSend = useCallback(
    async (promptText?: string) => {
      const text = (promptText ?? input).trim();
      if (!text || loading) return;

      setOpen(true);
      setError(null);
      if (!promptText) setInput("");

      const optimisticId = `tmp-cls-user-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: optimisticId, sender: "user", content: text },
      ]);
      setLoading(true);

      try {
        const res = await fetch("/api/teacher/ai-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId,
            message: text,
            pageContext: {
              route: `/teacher/classrooms/${classroomId}`,
              entityType: "classroom",
              entityId: classroomId,
              title: classroomName,
            },
          }),
        });
        const json = (await res.json()) as AiPostResponse;
        if (!res.ok || !json?.ok) {
          setError(json?.error || "Không thể kết nối AI Cố Vấn Lớp Học.");
          return;
        }

        if (json.conversationId) {
          setConversationId(json.conversationId);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `cls-ai-${Date.now()}`,
            sender: "ai",
            content: json.replyText || "",
            actions: Array.isArray(json.actions) ? json.actions : [],
            toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
          },
        ]);
      } catch {
        setError("Lỗi mạng khi gọi AI Cố Vấn Lớp Học.");
      } finally {
        setLoading(false);
      }
    },
    [classroomId, classroomName, conversationId, input, loading]
  );

  const handleReset = useCallback(() => {
    setConversationId(null);
    setMessages([]);
    setError(null);
  }, []);

  return {
    open,
    setOpen,
    messages,
    input,
    setInput,
    loading,
    historyLoading,
    error,
    handleSend,
    handleReset,
  };
}
