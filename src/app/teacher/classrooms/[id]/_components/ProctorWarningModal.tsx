"use client";

import React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CameraOff,
  Eye,
  Send,
  X,
} from "lucide-react";
import type { ProctorSession } from "../_types";

interface ProctorWarningModalProps {
  session: ProctorSession;
  message: string;
  onMessageChange: (value: string) => void;
  sending: boolean;
  onClose: () => void;
  onSend: (sessionId: string, message: string) => void;
}

const WARNING_TEMPLATES = [
  {
    id: "focus",
    icon: Eye,
    label: "Thầy cô đang quan sát. Tập trung nhìn vào màn hình.",
    text: "Thầy cô đang quan sát! Đề nghị em tập trung nhìn vào màn hình và làm bài thi.",
  },
  {
    id: "tab-switch",
    icon: AlertTriangle,
    label: "Phát hiện chuyển tab. Vi phạm lần nữa sẽ bị hủy bài.",
    text: "Hệ thống phát hiện em chuyển tab / mở ứng dụng khác. Vi phạm lần nữa sẽ bị hủy bài!",
  },
  {
    id: "camera-off",
    icon: CameraOff,
    label: "Webcam bị che hoặc tắt. Vui lòng bật lại ngay.",
    text: "Webcam của em đang bị che khuất hoặc tắt. Vui lòng bật lại camera ngay lập tức!",
  },
];

export function ProctorWarningModal({
  session,
  message,
  onMessageChange,
  sending,
  onClose,
  onSend,
}: ProctorWarningModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-panel-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proctor-warning-modal-title"
        className="max-w-md w-full p-6 rounded-2xl bg-surface border border-line shadow-lg space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-2.5 text-warning-ink">
            <AlertOctagon className="w-5 h-5 text-warning shrink-0" />
            <h3
              id="proctor-warning-modal-title"
              className="font-display text-lg font-bold text-ink"
            >
              Gửi nhắc nhở đến {session.studentName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-ink-secondary leading-relaxed">
          Thông điệp sẽ xuất hiện tức thời dưới dạng thông báo khẩn cấp trên màn
          hình làm bài của học sinh.
        </p>

        {/* Quick Templates */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-ink-secondary block">
            Gợi ý mẫu tin nhắn nhanh
          </span>
          <div className="flex flex-col gap-1.5">
            {WARNING_TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onMessageChange(tpl.text)}
                  className="p-2.5 rounded-xl bg-subtle hover:bg-warning-soft text-left text-ink-secondary hover:text-warning-ink border border-line hover:border-warning/30 cursor-pointer text-xs font-medium flex items-center gap-2 transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 text-warning" />
                  <span>{tpl.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="block text-sm font-medium text-ink">
            Nội dung thông điệp gửi học sinh
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Nhập nội dung nhắc nhở..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary text-sm"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => onSend(session.id, message)}
            disabled={sending || !message.trim()}
            className="h-11 px-5 rounded-xl bg-warning-ink hover:opacity-90 text-white font-semibold text-sm transition-opacity cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>{sending ? "Đang gửi..." : "Gửi cảnh báo"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
