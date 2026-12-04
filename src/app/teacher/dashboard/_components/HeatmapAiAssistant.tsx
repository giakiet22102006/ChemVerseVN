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
    <section className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/40 border border-[#00F5D4]/30 overflow-hidden shadow-lg shadow-cyan-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              Trợ Lý AI Cố Vấn Sư Phạm &amp; Phân Tích Lớp
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                {filterGrade ? `Khối ${filterGrade}` : "Tất cả khối"}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Truy vấn trực tiếp dữ liệu lớp học, phổ điểm và lỗ hổng kiến thức thực tế
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700 flex items-center gap-1 cursor-pointer"
              title="Bắt đầu cuộc trò chuyện mới"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Cuộc trò chuyện mới</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer"
          >
            {isOpen ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Mở trợ lý</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="p-4 space-y-3">
          {/* 3 nút gợi ý 1-click */}
          <div className="flex flex-wrap gap-2">
            {HEATMAP_AI_QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => onSend(q)}
                className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-[#00F5D4]/15 hover:border-[#00F5D4]/50 hover:text-[#00F5D4] border border-slate-700 text-xs text-slate-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 text-left"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {/* Khung hội thoại */}
          {messages.length > 0 && (
            <div className="max-h-80 overflow-y-auto space-y-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                        isUser
                          ? "bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-cyan-100"
                          : "bg-slate-900/95 border border-slate-800 text-slate-200"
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
                            className="text-xs text-slate-200 leading-relaxed"
                          />
                          {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-1">
                              <span className="text-[10px] text-slate-500">
                                Đã tra cứu:
                              </span>
                              {msg.toolsUsed.map((t, i) => (
                                <span
                                  key={`${t}-${i}`}
                                  className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 border border-slate-700"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                          {msg.actions && msg.actions.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-800/80">
                              {msg.actions.map((act, idx) => (
                                <Link
                                  key={`${act.href}-${idx}`}
                                  href={act.href}
                                  className="px-2.5 py-1 rounded-full bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-semibold flex items-center gap-1 transition"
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
                <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                  <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
                </div>
              )}
            </div>
          )}

          {loading && messages.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
              <span>Trợ lý AI đang tổng hợp số liệu lớp học...</span>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Ô chat input ngắn */}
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
              className="flex-1 min-w-0 h-9 px-3.5 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-[#00F5D4] focus:outline-none text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-9 px-4 rounded-xl bg-[#00F5D4] hover:bg-[#00e0c2] disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition shrink-0 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Hỏi AI</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
