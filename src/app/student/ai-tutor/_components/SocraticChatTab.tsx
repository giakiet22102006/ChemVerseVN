"use client";

import React from "react";
import Link from "next/link";
import {
  Send,
  Sparkles,
  ArrowRight,
  PlusCircle,
  Database,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  SCIENTIST_PERSONAS,
  PROMPT_CATEGORIES,
  type ChatMessage,
  type ScientistPersona,
} from "../_data/tutor-config";

interface SocraticChatTabProps {
  selectedPersona: string;
  currentPersonaData: ScientistPersona;
  selectedCategory: string;
  onSelectCategory: (catId: string) => void;
  onSelectPersona: (personaId: string) => void;
  conversationId: string | null;
  onNewConversation: () => void;
  messages: ChatMessage[];
  isAiTyping: boolean;
  userInput: string;
  onUserInputChange: (val: string) => void;
  onSendMessage: (text?: string) => void;
}

export function SocraticChatTab({
  selectedPersona,
  currentPersonaData,
  selectedCategory,
  onSelectCategory,
  onSelectPersona,
  conversationId,
  onNewConversation,
  messages,
  isAiTyping,
  userInput,
  onUserInputChange,
  onSendMessage,
}: SocraticChatTabProps) {
  const activeCategoryData =
    PROMPT_CATEGORIES.find((c) => c.id === selectedCategory) || PROMPT_CATEGORIES[0];

  return (
    <section className="space-y-4">
      {/* Persona Switcher Bar */}
      <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-slate-900/90 via-purple-950/20 to-slate-900/90 border border-purple-500/30 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-purple-300 font-extrabold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00F5D4] shrink-0" />
            Chọn Nhà Khoa Học / Nhân Cách Đồng Hành:
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Chuyển đổi phong cách đàm đạo theo sở thích
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SCIENTIST_PERSONAS.map((p) => {
            const isSelected = selectedPersona === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPersona(p.id)}
                className={`p-3 rounded-2xl border text-left transition flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 cursor-pointer min-w-0 ${
                  isSelected
                    ? "bg-purple-600/20 border-purple-400 text-white shadow-lg shadow-purple-500/20 ring-1 ring-purple-400"
                    : "bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-850"
                }`}
              >
                <div className="text-xl sm:text-2xl shrink-0 p-1 rounded-xl bg-slate-800/80 border border-slate-700">
                  {p.avatar}
                </div>
                <div className="min-w-0 w-full">
                  <div className="font-bold text-xs text-white leading-snug sm:truncate">{p.name}</div>
                  <div className="text-[10px] text-slate-400 line-clamp-2 sm:truncate leading-tight mt-0.5">{p.role}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Categories Bar */}
      <div className="rounded-2xl p-4 bg-slate-950/70 border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-400 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" /> Chọn chủ đề em cần hỏi nhanh:
          </span>
          <span className="text-[11px] text-slate-500">Bao phủ toàn bộ Lớp 10, 11, 12</span>
        </div>

        {/* Quick Tier 3-4 Smart Actions */}
        <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-800/80">
          <span className="text-[11px] font-mono font-bold text-[#00F5D4] flex items-center gap-1">
            <Database className="w-3 h-3" />
            Tra cứu cá nhân:
          </span>
          {[
            "Phân tích điểm yếu của em qua các bài thi gần đây và gợi ý bài cần ôn",
            "Tìm cho em bài học về Ester - Lipid",
          ].map((smartPrompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSendMessage(smartPrompt)}
              className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-xs text-purple-200 hover:text-white transition cursor-pointer text-left flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-[#00F5D4] shrink-0" />
              <span>{smartPrompt}</span>
            </button>
          ))}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {PROMPT_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? "bg-slate-900 font-black shadow-sm"
                    : "bg-slate-950/60 text-slate-400 hover:text-white border-slate-800 hover:bg-slate-900/40"
                }`}
                style={
                  isSelected
                    ? { borderColor: `${cat.color}70`, color: cat.color }
                    : {}
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Prompt Chips in active category */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
          {activeCategoryData.prompts.map((pText, pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => onSendMessage(pText)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-xs text-slate-300 hover:text-white transition cursor-pointer text-left flex items-center gap-1.5 group"
            >
              <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition" />
              <span>{pText}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="lab-glass-card rounded-3xl p-6 border border-slate-800 flex flex-col h-[650px]">
        {/* Chat Window Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-bold min-w-0">
            <span className="text-base shrink-0">{currentPersonaData.avatar}</span>
            <span className="truncate">{currentPersonaData.name}</span>
            {conversationId && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0 whitespace-nowrap">
                Đã lưu lịch sử
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onNewConversation}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
            <span>Cuộc trò chuyện mới</span>
          </button>
        </div>

        {/* Chat Messages Log */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4 scrollbar-thin">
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
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-lg shrink-0 mt-1 shadow-inner">
                    {m.personaAvatar || currentPersonaData.avatar}
                  </div>
                )}

                <div
                  className={`max-w-2xl p-4 sm:p-5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    isAi
                      ? "bg-slate-900/90 border border-slate-800 text-slate-200 shadow-md"
                      : "bg-purple-600 text-white font-medium shadow-md shadow-purple-600/20"
                  }`}
                >
                  {isAi && (
                    <div className="text-[11px] font-bold text-purple-300 mb-1 flex flex-wrap items-center gap-1.5">
                      <span>{m.personaName || currentPersonaData.name}</span>
                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          <Database className="w-2.5 h-2.5" />
                          Đã tra cứu: {m.toolsUsed.join(", ")}
                        </span>
                      )}
                    </div>
                  )}
                  <ChemFormula content={m.text} />
                  {isAi && m.actions && m.actions.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-2">
                      {m.actions.map((a, aIdx) => (
                        <Link
                          key={aIdx}
                          href={a.href}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
                        >
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span>{a.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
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
            <div className="flex items-center gap-2 text-xs text-purple-300 font-mono italic p-2 bg-purple-500/10 rounded-xl border border-purple-500/20 w-fit">
              <span className="text-base animate-bounce">{currentPersonaData.avatar}</span>
              <span>{currentPersonaData.name} đang suy ngẫm và soạn lời phản hồi...</span>
            </div>
          )}
        </div>

        {/* Input Box */}
        <div className="pt-4 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Hỏi bất kỳ điều gì: tính pH, thủy phân ester, pin điện hóa, cấu hình electron, bẫy đề thi..."
              value={userInput}
              onChange={(e) => onUserInputChange(e.target.value)}
              disabled={isAiTyping}
              className="flex-1 h-12 min-w-0 px-4 rounded-2xl bg-slate-950 border border-slate-800 focus:border-purple-500 text-white text-xs sm:text-sm outline-none transition disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!userInput.trim() || isAiTyping}
              className="h-12 px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-purple-600/25 shrink-0 whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Gửi Câu Hỏi</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
