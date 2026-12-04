import { useCallback, useEffect, useState } from "react";
import {
  TeacherAiConversationSummary,
  TeacherAiMessage,
  TeacherTab,
  getErrorMessage,
} from "../_types";

export function useHeatmapAiAssistant(
  activeTab: TeacherTab,
  filterGrade: number | undefined
) {
  const [heatmapAiOpen, setHeatmapAiOpen] = useState(true);
  const [heatmapAiConversationId, setHeatmapAiConversationId] = useState<string | null>(
    null
  );
  const [heatmapAiMessages, setHeatmapAiMessages] = useState<TeacherAiMessage[]>([]);
  const [heatmapAiInput, setHeatmapAiInput] = useState("");
  const [heatmapAiLoading, setHeatmapAiLoading] = useState(false);
  const [heatmapAiError, setHeatmapAiError] = useState<string | null>(null);
  const [heatmapAiHistoryLoaded, setHeatmapAiHistoryLoaded] = useState(false);

  useEffect(() => {
    if (activeTab !== "HEATMAP" || heatmapAiHistoryLoaded) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          "/api/teacher/ai-assistant?contextType=teacher-dashboard"
        );
        const json: {
          ok?: boolean;
          conversation?: TeacherAiConversationSummary;
          conversations?: TeacherAiConversationSummary[];
          messages?: TeacherAiMessage[];
        } = await res.json();
        if (cancelled || !json?.ok) return;

        const matched =
          json.conversation?.contextType === "teacher-dashboard"
            ? json.conversation
            : Array.isArray(json.conversations)
            ? json.conversations.find((c) => c.contextType === "teacher-dashboard")
            : null;

        if (!matched?.id) return;

        if (matched.id === json.conversation?.id && Array.isArray(json.messages)) {
          setHeatmapAiConversationId(matched.id);
          setHeatmapAiMessages(json.messages);
          return;
        }

        const detailRes = await fetch(
          `/api/teacher/ai-assistant?conversationId=${encodeURIComponent(matched.id)}`
        );
        const detailJson: { ok?: boolean; messages?: TeacherAiMessage[] } =
          await detailRes.json();
        if (!cancelled && detailJson?.ok) {
          setHeatmapAiConversationId(matched.id);
          setHeatmapAiMessages(
            Array.isArray(detailJson.messages) ? detailJson.messages : []
          );
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setHeatmapAiError(
            `Không thể tải lịch sử Trợ lý AI: ${getErrorMessage(err)}`
          );
        }
      } finally {
        if (!cancelled) setHeatmapAiHistoryLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, heatmapAiHistoryLoaded]);

  const handleSendHeatmapAi = useCallback(
    async (promptText?: string) => {
      const text = (promptText ?? heatmapAiInput).trim();
      if (!text || heatmapAiLoading) return;

      setHeatmapAiOpen(true);
      setHeatmapAiError(null);
      if (!promptText) setHeatmapAiInput("");

      const optimisticId = `tmp-user-${Date.now()}`;
      setHeatmapAiMessages((prev) => [
        ...prev,
        { id: optimisticId, sender: "user", content: text },
      ]);
      setHeatmapAiLoading(true);

      try {
        const res = await fetch("/api/teacher/ai-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId: heatmapAiConversationId,
            message: text,
            pageContext: {
              route: "/teacher/dashboard",
              entityType: "teacher-dashboard",
              clientSnapshot: {
                filterGrade: filterGrade ?? null,
                activeTab,
              },
            },
          }),
        });
        const json: {
          ok?: boolean;
          error?: string;
          conversationId?: string;
          replyText?: string;
          actions?: TeacherAiMessage["actions"];
          toolsUsed?: string[];
        } = await res.json();

        if (!res.ok || !json?.ok) {
          setHeatmapAiError(json?.error || "Không thể kết nối Trợ lý AI.");
          return;
        }

        if (json.conversationId) {
          setHeatmapAiConversationId(json.conversationId);
        }
        setHeatmapAiMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: "ai",
            content: json.replyText || "",
            actions: Array.isArray(json.actions) ? json.actions : [],
            toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
          },
        ]);
      } catch (err: unknown) {
        setHeatmapAiError(
          `Lỗi mạng khi gọi Trợ lý AI Giáo viên: ${getErrorMessage(err)}`
        );
      } finally {
        setHeatmapAiLoading(false);
      }
    },
    [activeTab, filterGrade, heatmapAiConversationId, heatmapAiInput, heatmapAiLoading]
  );

  const handleResetHeatmapAi = useCallback(() => {
    setHeatmapAiConversationId(null);
    setHeatmapAiMessages([]);
    setHeatmapAiError(null);
  }, []);

  return {
    heatmapAiOpen,
    setHeatmapAiOpen,
    heatmapAiMessages,
    heatmapAiInput,
    setHeatmapAiInput,
    heatmapAiLoading,
    heatmapAiError,
    handleSendHeatmapAi,
    handleResetHeatmapAi,
  };
}
