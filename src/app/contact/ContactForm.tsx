"use client";

import React, { useState } from "react";
import { Send, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

const CONTACT_SUBJECT_OPTIONS = [
  "Đóng góp ý kiến về Đề thi THPT 2025",
  "Hỏi đáp về Danh pháp IUPAC & Bảng tuần hoàn",
  "Hợp tác giảng dạy & Cổng trường học",
  "Báo cáo lỗi kỹ thuật hoặc bảo mật",
] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState<string>(CONTACT_SUBJECT_OPTIONS[0]);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const validateClient = (): string | null => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      return "Họ và tên phải có độ dài từ 2 đến 120 ký tự.";
    }
    if (!trimmedEmail || trimmedEmail.length > 254 || !EMAIL_REGEX.test(trimmedEmail)) {
      return "Địa chỉ email không đúng định dạng. Vui lòng kiểm tra lại.";
    }
    if (!trimmedSubject || trimmedSubject.length > 200) {
      return "Vui lòng chọn chủ đề liên hệ hợp lệ (tối đa 200 ký tự).";
    }
    if (trimmedMessage.length < 10 || trimmedMessage.length > 3000) {
      return "Nội dung tin nhắn phải có độ dài từ 10 đến 3000 ký tự.";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validationError = validateClient();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        setErrorMessage(
          data?.error || "Không thể gửi tin nhắn vào lúc này. Vui lòng thử lại sau."
        );
        return;
      }

      setSuccessMessage(
        data.message ||
          "Cảm ơn bạn đã liên hệ! Ban quản trị ChemVerse VN đã tiếp nhận tin nhắn và sẽ phản hồi qua email trong thời gian sớm nhất."
      );
      setFullName("");
      setEmail("");
      setSubject(CONTACT_SUBJECT_OPTIONS[0]);
      setMessage("");
    } catch {
      setErrorMessage("Lỗi kết nối mạng. Vui lòng kiểm tra đường truyền và thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="h-full flex-1 flex flex-col justify-between gap-4" onSubmit={handleSubmit} noValidate>
      <div className="space-y-4 flex-1 flex flex-col">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200 flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="contact-full-name" className="block text-xs font-semibold text-slate-300">
              Họ và tên của bạn
            </label>
            <input
              id="contact-full-name"
              name="fullName"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Nhập họ và tên..."
              maxLength={120}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/10 text-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-[#00F5D4]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-300">
              Địa chỉ Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="tenban@gmail.com"
              maxLength={254}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/10 text-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-[#00F5D4]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-300">
            Chủ đề liên hệ
          </label>
          <select
            id="contact-subject"
            name="subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/10 text-white text-sm focus:outline-none focus:border-[#00F5D4]"
          >
            {CONTACT_SUBJECT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 flex-1 flex flex-col">
          <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-300">
            Nội dung chi tiết
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={4}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="Nhập nội dung bạn cần hỗ trợ (tối thiểu 10 ký tự)..."
            maxLength={3000}
            required
            className="w-full flex-1 min-h-[120px] px-4 py-2.5 rounded-xl bg-slate-800/80 border border-white/10 text-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-[#00F5D4]"
          />
        </div>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#00F5D4] shrink-0" />
          <span>Bảo mật dữ liệu 100% theo tiêu chuẩn GDPT</span>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-sm shadow-md shadow-[#00F5D4]/20 hover:brightness-110 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Đang gửi...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 shrink-0" />
              <span>Gửi Tin Nhắn</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
