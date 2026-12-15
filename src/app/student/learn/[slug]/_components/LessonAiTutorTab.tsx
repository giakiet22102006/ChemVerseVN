"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Bot, Loader2, MessageSquare, Send } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { type AiChatMessage } from "../_data/types";

const PROMPT_PRESETS = [
  "Giải thích rõ hơn về quy tắc gọi tên IUPAC trong bài",
  "Tại sao lại có trường hợp phản ứng đặc biệt?",
  "Làm thế nào áp dụng bảo toàn khối lượng vào dạng bài này?",
];

interface LessonAiTutorTabProps {
  messages: AiChatMessage[];
  inputText: string;
  loading: boolean;
  onInputChange: (val: string) => void;
  onSendMessage: (text?: string) => void;
}

export function LessonAiTutorTab({
  messages,
  inputText,
  loading,
  onInputChange,
  onSendMessage,
}: LessonAiTutorTabProps) {
  return (
    <div className="rounded-3xl bg-surface border border-line p-6 sm:p-8 space-y-6">
      <div className="border-b border-line pb-4">
        <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <Bot className="w-5 h-5 text-accent shrink-0" />
          Gia sư Socratic AI theo bài học
        </h3>
        <p className="text-sm text-ink-secondary mt-0.5">
          Đặt câu hỏi về bài giảng này. AI gợi mở từng bước tư duy theo 4 định luật bảo toàn.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-ink-muted">Gợi ý câu hỏi:</span>
        {PROMPT_PRESETS.map((preset, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSendMessage(preset)}
            className="text-xs px-3 py-1.5 rounded-xl bg-subtle border border-line text-ink-secondary hover:text-accent-ink hover:border-accent/40 hover:bg-accent-soft/50 transition-colors cursor-pointer font-medium"
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="h-72 overflow-y-auto space-y-3 p-4 rounded-2xl bg-subtle border border-line text-sm">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-ink-muted space-y-2">
            <MessageSquare className="w-6 h-6 text-ink-muted" />
            <p className="text-sm">Đặt câu hỏi về bài học này để gia sư AI hướng dẫn từng bước.</p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-accent-soft border border-accent/25 text-ink"
                    : "bg-surface border border-line text-ink"
                }`}
              >
                <div className="font-semibold text-xs mb-1 text-ink-muted flex flex-wrap items-center gap-1.5">
                  <span>{msg.sender === "user" ? "Bạn" : "Gia sư Socratic AI"}</span>
                  {msg.sender === "ai" && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-copper-soft text-copper-ink border border-copper/25 text-[11px] font-medium">
                      tra cứu: {msg.toolsUsed.join(", ")}
                    </span>
                  )}
                </div>
                <div>
                  <ChemFormula content={msg.text} />
                </div>
                {msg.sender === "ai" && msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-line flex flex-wrap gap-1.5">
                    {msg.actions.map((a, aIdx) => (
                      <Link
                        key={aIdx}
                        href={a.href}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft hover:bg-accent/15 border border-accent/25 text-accent-ink text-xs font-semibold transition-colors"
                      >
                        <ArrowRight className="w-3 h-3 shrink-0" />
                        <span>{a.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex justify-start">
            <div className="p-3 rounded-2xl bg-surface border border-line text-ink-secondary text-xs flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-accent animate-spin shrink-0" />
              <span>Gia sư AI đang phân tích và chuẩn bị câu trả lời...</span>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSendMessage();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Nhập thắc mắc của bạn về bài học này..."
          className="flex-1 h-11 min-w-0 px-4 rounded-xl bg-surface border border-line-strong text-ink text-sm placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="btn-primary text-sm shrink-0 whitespace-nowrap"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>Gửi</span>
        </button>
      </form>
    </div>
  );
}
