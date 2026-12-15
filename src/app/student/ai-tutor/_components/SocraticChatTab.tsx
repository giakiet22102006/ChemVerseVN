"use client";

import React from "react";
import Link from "next/link";
import {
  Send,
  ArrowRight,
  PlusCircle,
  Database,
  RefreshCw,
  UserRound,
  BookOpen,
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
    <section className="space-y-4 animate-panel-in">
      {/* Persona Switcher Bar */}
      <div className="surface-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-ink font-semibold flex items-center gap-2">
            <UserRound className="w-4 h-4 text-accent shrink-0" />
            <span>Chọn phong cách cố vấn</span>
          </span>
          <span className="text-xs text-ink-muted hidden sm:inline">
            Chuyển đổi cách giải thích theo sở thích học tập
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
                className={`p-3 rounded-2xl border text-left transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-2.5 cursor-pointer min-w-0 ${
                  isSelected
                    ? "bg-accent-soft border-accent ring-1 ring-accent text-ink"
                    : "bg-subtle/60 border-line text-ink-secondary hover:bg-subtle hover:border-line-strong"
                }`}
              >
                <div
                  className={`w-10 h-10 shrink-0 rounded-xl border font-display font-bold text-sm flex items-center justify-center ${p.badgeColor}`}
                >
                  {p.avatar}
                </div>
                <div className="min-w-0 w-full">
                  <div className="font-semibold text-xs sm:text-sm text-ink leading-snug sm:truncate">
                    {p.name}
                  </div>
                  <div className="text-xs text-ink-muted line-clamp-2 sm:truncate leading-tight mt-0.5">
                    {p.role}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Categories Bar */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-ink font-semibold flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-copper shrink-0" />
            <span>Chọn chủ đề hỏi nhanh</span>
          </span>
          <span className="text-xs text-ink-muted">Bao phủ chương trình Lớp 10, 11, 12</span>
        </div>

        {/* Quick Tier 3-4 Smart Actions */}
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-line">
          <span className="text-xs font-semibold text-accent-ink flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>Tra cứu cá nhân:</span>
          </span>
          {[
            "Phân tích điểm yếu của em qua các bài thi gần đây và gợi ý bài cần ôn",
            "Tìm cho em bài học về Ester - Lipid",
          ].map((smartPrompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSendMessage(smartPrompt)}
              className="px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/25 text-xs text-accent-ink font-medium transition-colors cursor-pointer text-left flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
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
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? "bg-surface shadow-sm"
                    : "bg-subtle/60 text-ink-secondary hover:text-ink border-line hover:bg-subtle"
                }`}
                style={
                  isSelected
                    ? { borderColor: cat.color, color: cat.color }
                    : undefined
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Prompt Chips in active category */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-line">
          {activeCategoryData.prompts.map((pText, pIdx) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => onSendMessage(pText)}
              className="px-3 py-1.5 rounded-xl bg-subtle/70 hover:bg-subtle border border-line hover:border-accent/40 text-xs text-ink-secondary hover:text-ink transition-colors cursor-pointer text-left flex items-center gap-1.5 group"
            >
              <ArrowRight className="w-3 h-3 text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
              <span>{pText}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col h-[650px]">
        {/* Chat Window Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-line">
          <div className="flex items-center gap-2.5 text-sm text-ink font-semibold min-w-0">
            <span
              className={`w-7 h-7 rounded-lg border font-display font-bold text-xs flex items-center justify-center shrink-0 ${currentPersonaData.badgeColor}`}
            >
              {currentPersonaData.avatar}
            </span>
            <span className="truncate">{currentPersonaData.name}</span>
            {conversationId && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/25 font-medium shrink-0 whitespace-nowrap">
                Đã lưu lịch sử
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onNewConversation}
            className="btn-secondary text-xs py-1.5 px-3 min-h-9 shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Cuộc trò chuyện mới</span>
          </button>
        </div>

        {/* Chat Messages Log */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4">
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
                  <div
                    className={`w-8 h-8 rounded-xl border font-display font-bold text-xs flex items-center justify-center shrink-0 mt-1 ${currentPersonaData.badgeColor}`}
                  >
                    {m.personaAvatar || currentPersonaData.avatar}
                  </div>
                )}

                <div
                  className={`max-w-2xl p-4 sm:p-5 rounded-2xl text-sm leading-relaxed ${
                    isAi
                      ? "bg-subtle border border-line text-ink"
                      : "bg-accent text-white font-medium"
                  }`}
                >
                  {isAi && (
                    <div className="text-xs font-semibold text-accent-ink mb-1.5 flex flex-wrap items-center gap-2">
                      <span>{m.personaName || currentPersonaData.name}</span>
                      {m.toolsUsed && m.toolsUsed.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-copper-soft text-copper-ink border border-copper/25 font-medium">
                          <Database className="w-3 h-3 shrink-0" />
                          Đã tra cứu: {m.toolsUsed.join(", ")}
                        </span>
                      )}
                    </div>
                  )}
                  <ChemFormula content={m.text} />
                  {isAi && m.actions && m.actions.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-line flex flex-wrap gap-2">
                      {m.actions.map((a, aIdx) => (
                        <Link
                          key={aIdx}
                          href={a.href}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-accent-soft border border-accent/25 text-accent-ink text-xs font-semibold transition-colors"
                        >
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          <span>{a.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  <div
                    className={`text-[11px] mt-2 text-right tabular-nums ${
                      isAi ? "text-ink-muted" : "text-white/80"
                    }`}
                  >
                    {m.time}
                  </div>
                </div>
              </div>
            );
          })}

          {isAiTyping && (
            <div className="flex items-center gap-2 text-xs text-accent-ink font-medium px-3.5 py-2.5 bg-accent-soft rounded-xl border border-accent/25 w-fit">
              <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>{currentPersonaData.name} đang suy ngẫm và soạn phản hồi...</span>
            </div>
          )}
        </div>

        {/* Input Box */}
        <div className="pt-4 border-t border-line">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Hỏi về tính pH, thủy phân ester, pin điện hóa, cấu hình electron, bẫy đề thi..."
              aria-label="Nhập câu hỏi hóa học cho Gia sư AI"
              value={userInput}
              onChange={(e) => onUserInputChange(e.target.value)}
              disabled={isAiTyping}
              className="flex-1 h-12 min-w-0 px-4 rounded-xl bg-surface border border-line-strong focus:border-accent text-ink placeholder:text-ink-muted text-sm outline-none transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!userInput.trim() || isAiTyping}
              className="btn-primary h-12 px-5 text-sm shrink-0"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Gửi câu hỏi</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
