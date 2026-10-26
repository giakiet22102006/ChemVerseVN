"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { RedoxStepSolution } from "@/lib/chem-redox";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  time: string;
}

const QUICK_PROMPTS = [
  "Làm sao áp dụng bảo toàn electron cho bài toán sắt và oxit sắt tác dụng với HNO3?",
  "Phương pháp giải nhanh thủy phân ester của phenol bằng bảo toàn khối lượng?",
  "Bảo toàn nguyên tố Oxygen trong phản ứng khử oxit kim loại bằng CO?",
  "Cách nhận diện sản phẩm khử NH4NO3 khi kim loại kiềm/kiềm thổ tác dụng với HNO3?",
];

const REDOX_PRESETS = [
  { label: "Fe3O4 + HNO3", value: "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O" },
  { label: "KMnO4 + HCl", value: "KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O" },
  { label: "Cu + HNO3 loãng", value: "Cu + HNO3 -> Cu(NO3)2 + NO + H2O" },
  { label: "Al + HNO3 tạo NH4NO3", value: "Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O" },
  { label: "FeSO4 + KMnO4 + H2SO4", value: "FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O" },
];

export default function StudentAiTutorPage() {
  const [activeTab, setActiveTab] = useState<"chat" | "redox">("chat");

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ai",
      text: `Xin chào em! Thầy là **Giáo sư Socratic ChemVerse VN** 🧪.
Thầy sẽ hướng dẫn em tiếp cận các bài toán Hóa học THPT bằng **4 Định luật Bảo toàn**:
- **Bảo toàn electron** ($\\sum n_{e\\text{ nhường}} = \\sum n_{e\\text{ nhận}}$)
- **Bảo toàn khối lượng** ($m_{\\text{chất đầu}} = m_{\\text{sản phẩm}}$)
- **Bảo toàn mol nguyên tố** (Carbon, Nitrogen, Oxygen, kim loại)
- **Bảo toàn điện tích** trong dung dịch điện li

Em đang gặp khó khăn ở bài toán hay chuyên đề Hóa học nào? Hãy hỏi thầy nhé!`,
      time: "Vừa xong",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Redox Balancer state
  const [equationInput, setEquationInput] = useState(
    "Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O"
  );
  const [redoxSolution, setRedoxSolution] = useState<RedoxStepSolution | null>(
    null
  );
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

    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "chat", message: text }),
      });
      const json = await res.json();

      const aiReply = json.replyText || "Thầy đã ghi nhận câu hỏi của em.";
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

  // Run Redox Balance
  const handleBalanceRedox = async (customEq?: string) => {
    const eq = (customEq || equationInput).trim();
    if (!eq) return;

    setIsBalancing(true);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "redox", equation: eq }),
      });
      const json = await res.json();
      if (json.ok && json.solution) {
        setRedoxSolution(json.solution);
      }
    } catch {
      alert("Lỗi khi cân bằng phản ứng.");
    } finally {
      setIsBalancing(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-purple-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/40">
              <Bot className="w-3.5 h-3.5 text-[#8B5CF6]" />
              SOCRATIC CHEMISTRY AI TUTOR &amp; REDOX BALANCER
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Gia Sư Hóa Học Socratic &amp; Cân Bằng Oxi Hóa - Khử
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Định hướng tư duy giải toán bằng 4 Định luật Bảo toàn (Bảo toàn mol nguyên tố,
              khối lượng, electron, điện tích) và công cụ tự động thăng bằng electron cho mọi phản ứng
              oxi hóa - khử phức tạp.
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === "chat"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Gia Sư Socratic (4 Định Luật Bảo Toàn)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("redox");
              if (!redoxSolution) handleBalanceRedox();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === "redox"
                ? "bg-[#00F5D4] text-slate-950 shadow-lg shadow-[#00F5D4]/25"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Cân Bằng Oxi Hóa - Khử Tự Động</span>
          </button>
        </div>
      </section>

      {/* ======================================================== */}
      {/* TAB 1: SOCRATIC CHAT WORKSPACE                          */}
      {/* ======================================================== */}
      {activeTab === "chat" && (
        <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 flex flex-col h-[700px]">
          {/* Quick Prompts Chips */}
          <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-800">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-bold">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> Gợi ý câu hỏi:
            </span>
            {QUICK_PROMPTS.map((prompt, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-[11px] text-slate-300 hover:text-white transition cursor-pointer truncate max-w-xs"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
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
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0 mt-1">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      isAi
                        ? "bg-slate-900/90 border border-slate-800 text-slate-200"
                        : "bg-purple-600 text-white font-medium shadow-md shadow-purple-600/20"
                    }`}
                  >
                    <ChemFormula content={m.text} />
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
              <div className="flex items-center gap-2 text-xs text-purple-300 font-mono italic">
                <Bot className="w-4 h-4 animate-spin text-purple-400" />
                <span>Giáo sư Socratic đang phân tích phương pháp bảo toàn...</span>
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
                placeholder="Nhập câu hỏi hoặc bài toán Hóa học THPT (ví dụ: giải bài toán sắt tác dụng HNO3)..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                disabled={isAiTyping}
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 focus:border-purple-500 text-white text-xs sm:text-sm outline-none transition disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!userInput.trim() || isAiTyping}
                className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-purple-600/25"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gửi Câu Hỏi</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* TAB 2: AUTOMATED REDOX BALANCER                         */}
      {/* ======================================================== */}
      {activeTab === "redox" && (
        <section className="space-y-6">
          {/* Preset Buttons & Input */}
          <div className="lab-glass-card rounded-3xl p-6 border border-cyan-500/35 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-bold flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" /> Phản ứng oxi hóa - khử kinh điển:
              </span>
              {REDOX_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setEquationInput(preset.value);
                    handleBalanceRedox(preset.value);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300 hover:text-white transition cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                placeholder="Nhập phương trình chưa cân bằng (VD: Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O)..."
                value={equationInput}
                onChange={(e) => setEquationInput(e.target.value)}
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 focus:border-[#00F5D4] text-white font-mono text-xs sm:text-sm outline-none transition"
              />
              <button
                type="button"
                onClick={() => handleBalanceRedox()}
                disabled={isBalancing}
                className="px-6 py-3 rounded-2xl bg-[#00F5D4] hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-[#00F5D4]/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>Cân Bằng Ngay</span>
              </button>
            </div>
          </div>

          {/* Detailed 5-Step Solution */}
          {redoxSolution && (
            <div className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider block">
                    KẾT QUẢ CÂN BẰNG THĂNG BẰNG ELECTRON:
                  </span>
                  <div className="text-base sm:text-xl font-bold text-white font-mono mt-2 overflow-x-auto">
                    <ChemFormula content={redoxSolution.balancedEquation} block />
                  </div>
                </div>
              </div>

              {/* 5 STEPS BREAKDOWN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Bước 1: Chất khử & Chất Oxi hóa */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5 font-mono">
                    <span className="w-5 h-5 rounded-md bg-amber-500/20 flex items-center justify-center">1</span>
                    XÁC ĐỊNH SỐ OXI HÓA THAY ĐỔI:
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1 pl-2">
                    <li>• Chất khử: <strong className="text-white">{redoxSolution.reducingAgent}</strong></li>
                    <li>• Chất oxi hóa: <strong className="text-white">{redoxSolution.oxidizingAgent}</strong></li>
                  </ul>
                </div>

                {/* Bước 2: Quá trình nhường / nhận e */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-[#00F5D4] flex items-center gap-1.5 font-mono">
                    <span className="w-5 h-5 rounded-md bg-cyan-500/20 flex items-center justify-center">2</span>
                    QUÁ TRÌNH OXI HÓA &amp; KHỬ:
                  </div>
                  <div className="text-xs text-slate-200 space-y-1.5 font-mono pl-2">
                    <div>Quá trình oxi hóa: <ChemFormula content={redoxSolution.halfReactions.oxidation} /></div>
                    <div>Quá trình khử: <ChemFormula content={redoxSolution.halfReactions.reduction} /></div>
                  </div>
                </div>

                {/* Bước 3: BCNN & Hệ số */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-purple-400 flex items-center gap-1.5 font-mono">
                    <span className="w-5 h-5 rounded-md bg-purple-500/20 flex items-center justify-center">3</span>
                    THĂNG BẰNG ELECTRON (BCNN):
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed pl-2 font-mono">
                    Bội chung nhỏ nhất của số electron trao đổi là:{" "}
                    <strong className="text-[#00F5D4]">{redoxSolution.halfReactions.lcmElectrons}e</strong>.
                    Nhân hệ số <strong className="text-white">{redoxSolution.halfReactions.multiplierOx}</strong> vào quá trình oxi hóa và hệ số{" "}
                    <strong className="text-white">{redoxSolution.halfReactions.multiplierRed}</strong> vào quá trình khử.
                  </p>
                </div>

                {/* Bước 4: Phương trình ion thu gọn */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
                    <span className="w-5 h-5 rounded-md bg-emerald-500/20 flex items-center justify-center">4</span>
                    PHƯƠNG TRÌNH ION THU GỌN:
                  </div>
                  <div className="text-xs text-white font-mono pl-2 overflow-x-auto">
                    <ChemFormula content={redoxSolution.netIonicEquation} />
                  </div>
                </div>
              </div>

              {/* Ghi chú bảo toàn nguyên tố & kiểm tra */}
              <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Quy trình kiểm tra Bảo toàn Nguyên tố &amp; Oxygen:
                </div>
                <div className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  {redoxSolution.conservationNotes.map((note, nIdx) => (
                    <div key={nIdx} className="flex items-start gap-2">
                      <span className="text-slate-500 font-mono">✓</span>
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
