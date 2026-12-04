"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Bot, Send, Sparkles } from "lucide-react";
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
    <div className="rounded-3xl lab-glass-card border border-purple-500/30 p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-800/80 pb-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Bot className="w-5 h-5 text-purple-400" />
          Gia Sư Socratic AI Đồng Hành Cùng Bài Học
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Hỏi đáp thắc mắc về bài giảng này. AI sẽ gợi mở từng bước tư duy theo 4 định luật bảo
          toàn.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-slate-400 font-mono">Gợi ý câu hỏi:</span>
        {PROMPT_PRESETS.map((preset, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSendMessage(preset)}
            className="text-[11px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-purple-300 hover:text-white hover:border-purple-500 transition cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <div className="h-72 overflow-y-auto space-y-3 p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-2">
            <Sparkles className="w-6 h-6 text-purple-400/50" />
            <p>Hãy đặt bất kỳ câu hỏi nào về bài học này để AI giải đáp nhé!</p>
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
                    ? "bg-[#00F5D4]/15 border border-[#00F5D4]/30 text-white"
                    : "bg-purple-950/40 border border-purple-500/30 text-slate-200"
                }`}
              >
                <div className="font-bold text-[10px] uppercase font-mono mb-1 text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>{msg.sender === "user" ? "Bạn" : "Gia sư Socratic AI"}</span>
                  {msg.sender === "ai" && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 lowercase">
                      tra cứu: {msg.toolsUsed.join(", ")}
                    </span>
                  )}
                </div>
                <div>
                  <ChemFormula content={msg.text} />
                </div>
                {msg.sender === "ai" && msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-purple-500/20 flex flex-wrap gap-1.5">
                    {msg.actions.map((a, aIdx) => (
                      <Link
                        key={aIdx}
                        href={a.href}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-bold transition"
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
            <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-500/20 text-purple-300 text-xs flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
              <span>Gia sư AI đang tư duy và chuẩn bị câu trả lời...</span>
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
          className="flex-1 h-11 min-w-0 px-4 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 transition"
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="h-11 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-purple-600/20 shrink-0 whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>Gửi</span>
        </button>
      </form>
    </div>
  );
}
