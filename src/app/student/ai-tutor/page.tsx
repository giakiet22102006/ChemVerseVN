"use client";

import React, { useEffect, useState } from "react";
import { Bot, Scale, GitFork } from "lucide-react";
import type { RedoxStepSolution } from "@/lib/chem-redox";
import { completeQuest, setActiveGamificationUser } from "@/lib/gamification";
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
