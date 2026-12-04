"use client";

import React from "react";
import { AlertOctagon, Send } from "lucide-react";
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
    label: "👀 Thầy cô đang quan sát! Tập trung nhìn vào màn hình.",
    text: "Thầy cô đang quan sát! Đề nghị em tập trung nhìn vào màn hình và làm bài thi.",
  },
  {
    label: "⚠️ Phát hiện chuyển tab. Vi phạm lần nữa sẽ bị hủy bài!",
    text: "Hệ thống phát hiện em chuyển tab / mở ứng dụng khác. Vi phạm lần nữa sẽ bị hủy bài!",
  },
  {
    label: "📷 Webcam bị che hoặc tắt. Vui lòng bật lại ngay!",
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-amber-500/40 shadow-2xl space-y-4">
        <div className="flex items-center gap-2.5 text-amber-400">
          <AlertOctagon className="w-6 h-6" />
          <h3 className="text-base font-black text-white">
            Gửi Nhắc Nhở Đến {session.studentName}
          </h3>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Thông điệp sẽ xuất hiện tức thời dưới dạng thông báo khẩn cấp trên màn
          hình làm bài của học sinh.
        </p>

        {/* Quick Templates */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-slate-400 block">
            Gợi ý mẫu tin nhắn nhanh:
          </span>
          <div className="flex flex-col gap-1.5 text-xs">
            {WARNING_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => onMessageChange(tpl.text)}
                className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-left text-slate-300 border border-slate-800 cursor-pointer text-[11px]"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="block text-xs font-semibold text-slate-300">
            Nội dung thông điệp gửi học sinh:
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Nhập nội dung nhắc nhở..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => onSend(session.id, message)}
            disabled={sending || !message.trim()}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? "Đang gửi..." : "Gửi Cảnh Báo"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
