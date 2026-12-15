"use client";

import React from "react";
import Link from "next/link";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { HEATMAP_AI_QUICK_PROMPTS, TeacherAiMessage } from "../_types";

interface HeatmapAiAssistantProps {
  filterGrade: number | undefined;
  isOpen: boolean;
  onToggleOpen: () => void;
  messages: TeacherAiMessage[];
  input: string;
  onChangeInput: (val: string) => void;
  loading: boolean;
  error: string | null;
  onSend: (promptText?: string) => void;
  onReset: () => void;
}

export function HeatmapAiAssistant({
  filterGrade,
  isOpen,
  onToggleOpen,
  messages,
  input,
  onChangeInput,
  loading,
  error,
  onSend,
  onReset,
}: HeatmapAiAssistantProps) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-line bg-subtle/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/25 flex items-center justify-center text-accent shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink flex flex-wrap items-center gap-2">
              <span>Trợ lý AI cố vấn sư phạm &amp; phân tích lớp</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent-ink border border-accent/20">
                {filterGrade ? `Khối ${filterGrade}` : "Tất cả khối"}
              </span>
            </h2>
            <p className="text-xs text-ink-secondary">
              Truy vấn trực tiếp dữ liệu lớp học, phổ điểm và lỗ hổng kiến thức thực tế
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-xs font-medium text-ink-secondary hover:text-ink border border-line-strong flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Bắt đầu cuộc trò chuyện mới"
            >
              <RotateCcw className="w-3.5 h-3.5 text-ink-muted" />
              <span>Cuộc trò chuyện mới</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            className="px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-xs font-semibold text-ink border border-line-strong flex items-center gap-1 transition-colors cursor-pointer"
          >
            {isOpen ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-ink-muted" />
                <span>Thu gọn</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-ink-muted" />
                <span>Mở trợ lý</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="p-5 space-y-4">
          {/* 3 nút gợi ý 1-click */}
          <div className="flex flex-wrap gap-2">
            {HEATMAP_AI_QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => onSend(q)}
                className="px-3 py-1.5 rounded-xl bg-subtle hover:bg-accent-soft hover:border-accent/30 hover:text-accent-ink border border-line text-xs font-medium text-ink-secondary transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 text-left"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {/* Khung hội thoại */}
          {messages.length > 0 && (
            <div className="max-h-80 overflow-y-auto space-y-3 p-4 rounded-xl bg-subtle/60 border border-line">
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${
                        isUser
                          ? "bg-accent-soft border border-accent/25 text-ink"
                          : "bg-surface border border-line text-ink"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <ChemFormula
                            content={msg.content}
                            className="text-sm text-ink leading-relaxed"
                          />
                          {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-xs text-ink-muted">
                                Đã tra cứu:
                              </span>
                              {msg.toolsUsed.map((t, i) => (
                                <span
                                  key={`${t}-${i}`}
                                  className="px-2 py-0.5 rounded-md bg-subtle text-xs font-code text-ink-secondary border border-line"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                          {msg.actions && msg.actions.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                              {msg.actions.map((act, idx) => (
                                <Link
                                  key={`${act.href}-${idx}`}
                                  href={act.href}
                                  className="px-3 py-1 rounded-full bg-accent-soft hover:bg-accent/15 border border-accent/25 text-accent-ink text-xs font-semibold flex items-center gap-1 transition-colors"
                                >
                                  <span>{act.label}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-ink-secondary px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                  <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
                </div>
              )}
            </div>
          )}

          {loading && messages.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-ink-secondary px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
              <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-phenol-soft border border-phenol/30 text-xs text-phenol-ink">
              {error}
            </div>
          )}

          {/* Ô chat input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => onChangeInput(e.target.value)}
              placeholder="Hỏi trợ lý AI về lỗ hổng kiến thức, học sinh yếu hoặc kế hoạch ôn tập..."
              disabled={loading}
              className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-surface border border-line-strong focus:border-accent focus:outline-none text-sm text-ink placeholder:text-ink-muted"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-primary !min-h-10 !py-2 !px-4 !text-sm shrink-0"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Hỏi AI</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
