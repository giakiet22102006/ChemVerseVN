"use client";

import React from "react";
import { BellRing, X } from "lucide-react";
import type { SimulatedEmailItem } from "./types";

interface SimulatedGmailToastProps {
  mail: SimulatedEmailItem;
  copiedOtp: string | null;
  onCopyOtp: (otp: string) => void;
  onOpenMail: (mail: SimulatedEmailItem) => void;
  onDismiss: () => void;
}

export function SimulatedGmailToast({
  mail,
  copiedOtp,
  onCopyOtp,
  onOpenMail,
  onDismiss,
}: SimulatedGmailToastProps) {
  const otp = mail.otpCodeDisplay;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-5 z-[9100] w-80 sm:w-96 max-w-[calc(100vw-2.5rem)] rounded-2xl bg-surface text-ink border border-line shadow-sm p-4 [color-scheme:light]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <BellRing className="w-4 h-4 text-accent" aria-hidden="true" />
          Thư mới trong hộp thư giả lập
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo thư mới"
          className="text-ink-muted hover:text-ink transition-colors cursor-pointer rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm font-medium text-ink mt-1.5 line-clamp-1">{mail.subject}</p>
      <p className="text-xs text-ink-muted mt-0.5">Tới: {mail.toEmail}</p>

      {otp && (
        <div className="mt-2.5 flex items-center justify-between bg-subtle border border-line rounded-xl px-3 py-2">
          <span className="text-sm text-ink-secondary">Mã OTP</span>
          <div className="flex items-center gap-2">
            <span className="font-code text-lg font-semibold tabular-nums tracking-wider text-ink">
              {otp}
            </span>
            <button
              type="button"
              onClick={() => onCopyOtp(otp)}
              className="px-2 py-1 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              {copiedOtp === otp ? "Đã chép" : "Sao chép"}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onOpenMail(mail)}
        className="mt-2.5 w-full py-1.5 rounded-lg text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-ink transition-colors cursor-pointer"
      >
        Xem toàn bộ nội dung email
      </button>
    </div>
  );
}
