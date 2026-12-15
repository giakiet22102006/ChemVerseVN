"use client";

import React, { type RefObject } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  User as UserIcon,
  Wrench,
  X,
} from "lucide-react";
import type { CopilotMessage } from "./copilot-utils";

// Code-split KaTeX + mhchem để không kéo ~100KB JS/CSS xuống trang chủ khi chưa mở Copilot
const ChemFormula = dynamic(
  () => import("@/components/chem/ChemFormula").then((m) => m.ChemFormula),
  { ssr: false }
);

interface CopilotDrawerProps {
  userFullName: string;
  isTeacherMode: boolean;
  contextLabel: string;
  messages: CopilotMessage[];
  inputValue: string;
  isFetchingHistory: boolean;
  isSending: boolean;
  errorText: string | null;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  onInputChange: (val: string) => void;
  onSendMessage: (e?: React.FormEvent) => void;
  onNewConversation: () => void;
  onClose: () => void;
}

export function CopilotDrawer({
  userFullName,
  isTeacherMode,
  contextLabel,
  messages,
  inputValue,
  isFetchingHistory,
  isSending,
  errorText,
  messagesEndRef,
  onInputChange,
  onSendMessage,
  onNewConversation,
  onClose,
}: CopilotDrawerProps) {
  return (
    <aside
      aria-label="Floating AI Copilot ChemVerse"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[9150] w-[400px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100dvh-5.5rem)] flex flex-col rounded-2xl border border-line bg-surface text-ink shadow-sm overflow-hidden [color-scheme:light]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line bg-surface">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-accent" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">
              {isTeacherMode ? "Trợ lý giáo viên AI" : "Gia sư Hóa học AI"}
            </p>
            <p className="text-xs text-ink-muted truncate">{contextLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onNewConversation}
            title="Cuộc trò chuyện mới"
            className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-surface px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Cuộc trò chuyện mới</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Trợ lý AI"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Danh sách tin nhắn */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-canvas">
        {isFetchingHistory && messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-ink-muted gap-2 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-accent" aria-hidden="true" />
            <span>Đang tải lịch sử hội thoại...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="rounded-xl border border-line bg-surface p-3.5 text-sm text-ink-secondary space-y-2">
            <p className="font-medium text-ink">
              {isTeacherMode
                ? `Xin chào thầy/cô ${userFullName}.`
                : `Chào ${userFullName}, mình có thể giúp gì cho bạn?`}
            </p>
            <p className="leading-relaxed">
              {isTeacherMode
                ? "Hỏi mình về số liệu lớp học, phân tích lỗ hổng kiến thức hoặc gợi ý kế hoạch ôn tập GDPT 2018."
                : "Hỏi bất kỳ phương trình, cơ chế phản ứng, cân bằng oxi hóa - khử hoặc bài học Hóa học nào."}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="w-6 h-6 rounded-lg bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed break-words text-ink ${
                    isUser
                      ? "bg-accent-soft border border-accent/20"
                      : "bg-surface border border-line"
                  }`}
                >
                  <ChemFormula content={msg.content} />

                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <div className="mt-2 pt-1.5 border-t border-line flex items-center gap-1 text-xs text-ink-muted">
                      <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">Đã tra cứu: {msg.toolsUsed.join(", ")}</span>
                    </div>
                  )}

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, idx) => (
                        <Link
                          key={`${act.href}-${idx}`}
                          href={act.href}
                          className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-surface px-2.5 py-1 text-xs font-medium text-accent-ink hover:bg-accent-soft transition-colors"
                        >
                          <span>{act.label}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-6 h-6 rounded-lg bg-subtle border border-line flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex items-center gap-2 text-sm text-ink-muted px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" aria-hidden="true" />
            <span>Đang suy nghĩ...</span>
          </div>
        )}

        {errorText && (
          <div
            role="alert"
            className="rounded-xl border border-phenol/30 bg-phenol-soft px-3 py-2 text-sm text-phenol-ink"
          >
            {errorText}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Form nhập liệu */}
      <form
        onSubmit={onSendMessage}
        className="p-3 border-t border-line bg-surface flex items-end gap-2"
      >
        <textarea
          rows={1}
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSendMessage();
            }
          }}
          aria-label="Câu hỏi cho trợ lý AI"
          placeholder={
            isTeacherMode ? "Hỏi về lớp học, lỗ hổng kiến thức..." : "Nhập câu hỏi Hóa học..."
          }
          disabled={isSending}
          className="flex-1 min-w-0 min-h-10 resize-none rounded-xl border border-line-strong bg-surface px-3 py-2 leading-5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent max-h-24"
        />
        <button
          type="submit"
          disabled={isSending || !inputValue.trim()}
          aria-label="Gửi tin nhắn"
          className="h-10 w-10 shrink-0 rounded-xl bg-accent hover:bg-accent-hover text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isSending ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>
    </aside>
  );
}
