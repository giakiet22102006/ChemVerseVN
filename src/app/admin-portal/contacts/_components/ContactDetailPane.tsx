"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Save,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  formatContactDateTime,
  STATUS_BADGE_MAP,
  type ContactInquiryItem,
  type ContactStatus,
} from "./types";

interface ContactDetailPaneProps {
  inquiry: ContactInquiryItem | null;
  onUpdated: (updated: ContactInquiryItem, message: string) => void;
  onDeleted: (deletedId: string, message: string) => void;
}

export function ContactDetailPane({
  inquiry,
  onUpdated,
  onDeleted,
}: ContactDetailPaneProps) {
  const [status, setStatus] = useState<ContactStatus>("NEW");
  const [adminNote, setAdminNote] = useState("");
  const [replyText, setReplyText] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!inquiry) return;
    setStatus(inquiry.status);
    setAdminNote(inquiry.adminNote ?? "");
    setReplyText("");
    setConfirmDelete(false);
    setFeedback(null);
  }, [inquiry]);

  if (!inquiry) {
    return (
      <div className="surface-card p-12 text-center text-sm text-ink-secondary">
        Chọn một yêu cầu liên hệ bên trái để xem chi tiết, ghi chú và gửi phản hồi SMTP.
      </div>
    );
  }

  const badge = STATUS_BADGE_MAP[inquiry.status];

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/contacts/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({ kind: "err", text: json.error || "Không thể cập nhật trạng thái." });
        return;
      }
      setFeedback({ kind: "ok", text: "Đã lưu trạng thái và ghi chú nội bộ." });
      onUpdated(json.inquiry, "Đã cập nhật ticket liên hệ.");
    } catch {
      setFeedback({ kind: "err", text: "Lỗi kết nối khi lưu cập nhật." });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (replyText.trim().length < 5) {
      setFeedback({ kind: "err", text: "Nội dung phản hồi cần tối thiểu 5 ký tự." });
      return;
    }
    setSendingReply(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/contacts/${inquiry.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyMessage: replyText.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({ kind: "err", text: json.error || "Không thể gửi phản hồi." });
        return;
      }
      const deliveryNote = json.smtpDelivered
        ? `Đã gửi email phản hồi SMTP thành công tới ${inquiry.email} và chuyển trạng thái Đã giải quyết.`
        : `Đã lưu phản hồi và đánh dấu Đã giải quyết (SMTP chưa cấu hình nên chưa gửi mail thật).`;
      setFeedback({ kind: json.smtpDelivered ? "ok" : "warn", text: deliveryNote });
      setReplyText("");
      onUpdated(json.inquiry, deliveryNote);
    } catch {
      setFeedback({ kind: "err", text: "Lỗi kết nối máy chủ khi gửi phản hồi." });
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/contacts/${inquiry.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({ kind: "err", text: json.error || "Không thể xóa ticket này." });
        return;
      }
      onDeleted(inquiry.id, json.message || "Đã xóa yêu cầu liên hệ.");
    } catch {
      setFeedback({ kind: "err", text: "Lỗi kết nối khi xóa yêu cầu liên hệ." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="surface-card p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
            >
              {badge.label}
            </span>
            <span className="text-xs text-ink-muted inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {formatContactDateTime(inquiry.createdAt)}
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-ink break-words">
            {inquiry.subject}
          </h2>
          <div className="text-xs text-ink-secondary flex flex-wrap items-center gap-2">
            <strong className="text-ink">{inquiry.fullName}</strong>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-code text-accent-ink">
              <Mail className="w-3.5 h-3.5" />
              {inquiry.email}
            </span>
          </div>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="p-2 rounded-xl bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink cursor-pointer transition-colors shrink-0"
            title="Xóa yêu cầu liên hệ"
            aria-label="Xóa yêu cầu liên hệ"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center gap-1.5 bg-phenol-soft border border-phenol/30 rounded-xl px-2.5 py-1.5 text-xs">
            <span className="text-phenol-ink font-medium">Xóa?</span>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-2 py-1 rounded-lg bg-phenol text-white font-semibold cursor-pointer"
            >
              {deleting ? "..." : "Xác nhận"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-2 py-1 rounded-lg bg-surface text-ink-secondary cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.kind === "ok"
              ? "bg-success-soft border-success/30 text-success-ink"
              : feedback.kind === "warn"
                ? "bg-warning-soft border-warning/30 text-warning-ink"
                : "bg-phenol-soft border-phenol/30 text-phenol-ink"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Original Message */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-ink-muted">Nội dung người dùng gửi</div>
        <div className="p-4 rounded-2xl bg-canvas border border-line text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
          {inquiry.message}
        </div>
      </div>

      {/* Previous Reply Info */}
      {inquiry.replyMessage && (
        <div className="p-4 rounded-2xl bg-success-soft/60 border border-success/30 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-success-ink inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Đã phản hồi qua hệ thống
            </span>
            <span className="text-ink-secondary inline-flex items-center gap-1.5 tabular-nums">
              <UserCheck className="w-3.5 h-3.5 text-success" />
              {inquiry.repliedBy?.fullName || "Quản trị viên"} ·{" "}
              {formatContactDateTime(inquiry.repliedAt)}
            </span>
          </div>
          <div className="text-sm text-ink whitespace-pre-wrap break-words leading-relaxed">
            {inquiry.replyMessage}
          </div>
        </div>
      )}

      {/* Status & Internal Note */}
      <div className="p-4 rounded-2xl bg-subtle border border-line space-y-3 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink block">Trạng thái xử lý</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="NEW">Mới tiếp nhận (NEW)</option>
              <option value="IN_PROGRESS">Đang xử lý (IN_PROGRESS)</option>
              <option value="RESOLVED">Đã giải quyết (RESOLVED)</option>
            </select>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingMeta}
              onClick={handleSaveMeta}
              className="btn-secondary text-xs !py-2.5 !px-3.5"
            >
              {savingMeta ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5 text-accent" />
              )}
              <span>Lưu trạng thái &amp; ghi chú</span>
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-ink block">
            Ghi chú nội bộ quản trị viên (adminNote)
          </label>
          <textarea
            rows={2}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Ghi chú phân công hoặc tình trạng xử lý nội bộ..."
            className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* SMTP Reply Composer */}
      <form onSubmit={handleSendReply} className="space-y-2.5 pt-2 border-t border-line">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-ink">
            Soạn &amp; gửi email phản hồi SMTP tới{" "}
            <span className="font-code text-accent-ink">{inquiry.email}</span>
          </label>
          <span className="text-xs text-ink-muted tabular-nums">{replyText.length}/4000</span>
        </div>
        <textarea
          rows={4}
          required
          minLength={5}
          maxLength={4000}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Nhập nội dung phản hồi chi tiết gửi trực tiếp tới email người dùng..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">
            Tiêu đề mail: <code className="font-code">Re: [ChemVerse VN] {inquiry.subject}</code>
          </span>
          <button type="submit" disabled={sendingReply} className="btn-primary text-sm">
            {sendingReply ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Gửi phản hồi SMTP</span>
          </button>
        </div>
      </form>
    </div>
  );
}
