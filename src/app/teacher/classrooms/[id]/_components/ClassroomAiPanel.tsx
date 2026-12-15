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
import type { ClassroomAiMessage } from "../_types";
import { CLASSROOM_AI_QUICK_PROMPTS } from "../_hooks/useClassroomAi";

interface ClassroomAiPanelProps {
  classroomName?: string;
  open: boolean;
  onToggleOpen: () => void;
  messages: ClassroomAiMessage[];
  input: string;
  onInputChange: (value: string) => void;
  loading: boolean;
  historyLoading: boolean;
  error: string | null;
  onSend: (promptText?: string) => void;
  onReset: () => void;
}

function AiMessageBubble({ msg }: { msg: ClassroomAiMessage }) {
  const isUser = msg.sender === "user";

  return (
    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${
          isUser
            ? "bg-accent-soft border border-accent/20 text-ink"
            : "bg-surface border border-line text-ink"
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
        ) : (
          <div className="space-y-2.5">
            <ChemFormula
              content={msg.content}
              className="text-sm text-ink leading-relaxed"
            />
            {msg.toolsUsed && msg.toolsUsed.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-ink-muted">Đã tra cứu:</span>
                {msg.toolsUsed.map((t, i) => (
                  <span
                    key={`${t}-${i}`}
                    className="px-2 py-0.5 rounded bg-subtle text-xs font-code text-ink-secondary border border-line"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
            {msg.actions && msg.actions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-line">
                {msg.actions.map((act, idx) => (
                  <Link
                    key={`${act.href}-${idx}`}
                    href={act.href}
                    className="px-3 py-1 rounded-full bg-accent-soft hover:bg-accent/15 border border-accent/20 text-accent-ink text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{act.label}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ClassroomAiPanel({
  classroomName,
  open,
  onToggleOpen,
  messages,
  input,
  onInputChange,
  loading,
  historyLoading,
  error,
  onSend,
  onReset,
}: ClassroomAiPanelProps) {
  return (
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line bg-subtle/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-ink flex items-center gap-2 flex-wrap">
              <span>AI cố vấn lớp học</span>
              {classroomName && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent-ink border border-accent/20">
                  {classroomName}
                </span>
              )}
            </h3>
            <p className="text-xs text-ink-secondary">
              Phân tích phổ điểm, lỗ hổng học sinh &amp; soạn thông báo nhắc nhở
              cho riêng lớp này
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 rounded-lg bg-surface hover:bg-subtle text-xs font-medium text-ink-secondary hover:text-ink border border-line-strong inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Cuộc trò chuyện mới</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            className="px-3 py-1.5 rounded-lg bg-surface hover:bg-subtle text-xs font-semibold text-ink border border-line-strong inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {open ? (
              <>
                <ChevronUp className="w-4 h-4 shrink-0 text-ink-muted" />
                <span>Thu gọn</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 shrink-0 text-ink-muted" />
                <span>Mở cố vấn</span>
              </>
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="p-5 space-y-4">
          {/* Quick prompts */}
          <div className="flex flex-wrap gap-2">
            {CLASSROOM_AI_QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => onSend(q)}
                className="px-3 py-1.5 rounded-xl bg-subtle hover:bg-accent-soft hover:border-accent/30 hover:text-accent-ink border border-line text-xs font-medium text-ink-secondary transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 text-left"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {historyLoading && messages.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-ink-secondary px-1">
              <Loader2 className="w-4 h-4 animate-spin text-accent" />
              <span>Đang tải lịch sử cố vấn lớp học...</span>
            </div>
          )}

          {messages.length > 0 && (
            <div className="max-h-80 overflow-y-auto space-y-3 p-4 rounded-xl bg-canvas border border-line">
              {messages.map((msg) => (
                <AiMessageBubble key={msg.id} msg={msg} />
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-ink-secondary px-2">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span>AI cố vấn đang phân tích bảng điểm lớp...</span>
                </div>
              )}
            </div>
          )}

          {loading && messages.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-ink-secondary px-1">
              <Loader2 className="w-4 h-4 animate-spin text-accent" />
              <span>AI cố vấn đang phân tích bảng điểm lớp...</span>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-phenol-soft border border-phenol/30 text-xs font-medium text-phenol-ink">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSend();
            }}
            className="flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Hỏi AI cố vấn về phổ điểm, học sinh cần kèm hoặc nháp thông báo..."
              disabled={loading}
              className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-surface border border-line-strong focus:border-accent focus:outline-none text-sm text-ink placeholder:text-ink-muted transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Hỏi AI</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
