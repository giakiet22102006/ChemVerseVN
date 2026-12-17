"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, Scale, GitFork } from "lucide-react";
import type { RedoxStepSolution } from "@/lib/chem-redox";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import {
  SCIENTIST_PERSONAS,
  type AiActionChip,
  type ChatMessage,
} from "./_data/tutor-config";
import { SocraticChatTab } from "./_components/SocraticChatTab";
import { ReactionChainTab } from "./_components/ReactionChainTab";
import { RedoxBalancerTab } from "./_components/RedoxBalancerTab";

export default function StudentAiTutorPage() {
  const { user } = useSessionGuard();
  const [activeTab, setActiveTab] = useState<"chat" | "chains" | "redox">("chat");
  const aiQuestClaimedRef = useRef(false);

  useEffect(() => {
    aiQuestClaimedRef.current = false;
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
        if (!cancelled) {
          setConversationId(null);
        }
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

    // Kích hoạt thưởng quest AI đồng bộ CSDL (fire-and-forget an toàn)
    if (user?.id && !aiQuestClaimedRef.current) {
      aiQuestClaimedRef.current = true;
      void fetch("/api/student/gamification/quest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questId: "quest-ai" }),
      }).catch(() => {
        aiQuestClaimedRef.current = false;
      });
    }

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

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6 text-ink">
      {/* 1. Header Banner */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Gia sư hóa học ChemVerse AI
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20">
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>GDPT 2018 · Đề thi 2025</span>
              </span>
            </div>
            <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
              Giải đáp câu hỏi chương trình Hóa học Lớp 10, 11, 12: Hóa hữu cơ, Hóa vô cơ, Điện hóa,
              cân bằng Le Chatelier, pH, năng lượng Enthalpy, phát hiện bẫy trắc nghiệm Đúng/Sai và
              hướng dẫn giải bằng 4 định luật bảo toàn.
            </p>
          </div>
        </div>

        {/* 2. Workspace Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Công cụ Gia sư AI"
          className="flex flex-wrap items-center gap-2 pt-4 border-t border-line"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer border ${
              activeTab === "chat"
                ? "bg-accent text-white border-accent"
                : "bg-subtle text-ink-secondary hover:text-ink border-line"
            }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            <span>Trò chuyện &amp; hỏi đáp</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chains"}
            onClick={() => setActiveTab("chains")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer border ${
              activeTab === "chains"
                ? "bg-accent text-white border-accent"
                : "bg-subtle text-ink-secondary hover:text-ink border-line"
            }`}
          >
            <GitFork className="w-4 h-4 shrink-0" />
            <span>Thiết kế chuỗi chuyển hóa</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "redox"}
            onClick={() => {
              setActiveTab("redox");
              if (!redoxSolution) handleBalanceRedox();
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer border ${
              activeTab === "redox"
                ? "bg-accent text-white border-accent"
                : "bg-subtle text-ink-secondary hover:text-ink border-line"
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>Cân bằng oxi hóa - khử</span>
          </button>
        </div>
      </section>

      {activeTab === "chat" && (
        <SocraticChatTab
          selectedPersona={selectedPersona}
          currentPersonaData={currentPersonaData}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectPersona={handleSelectPersona}
          conversationId={conversationId}
          onNewConversation={handleNewConversation}
          messages={messages}
          isAiTyping={isAiTyping}
          userInput={userInput}
          onUserInputChange={setUserInput}
          onSendMessage={handleSendMessage}
        />
      )}

      {activeTab === "chains" && (
        <ReactionChainTab
          startCompound={startCompound}
          targetCompound={targetCompound}
          onStartCompoundChange={setStartCompound}
          onTargetCompoundChange={setTargetCompound}
          isDesigningChain={isDesigningChain}
          chainResult={chainResult}
          onDesignChain={handleDesignChain}
        />
      )}

      {activeTab === "redox" && (
        <RedoxBalancerTab
          equationInput={equationInput}
          onEquationInputChange={setEquationInput}
          isBalancing={isBalancing}
          redoxError={redoxError}
          redoxSolution={redoxSolution}
          onBalanceRedox={handleBalanceRedox}
        />
      )}
    </main>
  );
}
