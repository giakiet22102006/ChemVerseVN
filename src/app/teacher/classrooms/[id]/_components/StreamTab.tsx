"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Send, Trash2 } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { ClassroomAnnouncement, ToastState } from "../_types";
import { getErrorMessage } from "../_utils";

interface StreamTabProps {
  classroomId: string;
  announcements: ClassroomAnnouncement[];
  onRefresh: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

export function StreamTab({
  classroomId,
  announcements,
  onRefresh,
  showToast,
}: StreamTabProps) {
  const [content, setContent] = useState("");
  const [attachment, setAttachment] = useState("");
  const [posting, setPosting] = useState(false);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          attachmentUrl: attachment.trim() || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        setContent("");
        setAttachment("");
        showToast("Đã đăng thông báo thành công lên bảng tin lớp.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể đăng thông báo.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi đăng thông báo."),
        "error"
      );
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    if (!confirm("Xóa thông báo này khỏi bảng tin?")) return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/announcements?announcementId=${annId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        showToast("Đã xóa thông báo.");
        await onRefresh();
      } else {
        showToast(json.error || "Không thể xóa thông báo.", "error");
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Lỗi kết nối khi xóa thông báo."),
        "error"
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-panel-in min-w-0">
      {/* Form đăng tin */}
      <form
        onSubmit={handlePostAnnouncement}
        className="lg:col-span-1 min-w-0 surface-card p-5 space-y-4 h-fit"
      >
        <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
          <Send className="w-4 h-4 text-accent shrink-0" />
          <span>Đăng thông báo &amp; học liệu mới</span>
        </h3>

        <div className="space-y-1.5">
          <label className="block text-sm text-ink font-medium">
            Nội dung thông báo (hỗ trợ công thức Hóa học KaTeX) *
          </label>
          <textarea
            rows={4}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ví dụ: Ôn kỹ phản ứng xà phòng hóa Tristearin: $\ce{(C17H35COO)3C3H5 + 3NaOH -> 3C17H35COONa + C3H5(OH)3}$"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm text-ink font-medium">
            Đính kèm liên kết học liệu / thí nghiệm ảo
          </label>
          <input
            type="text"
            value={attachment}
            onChange={(e) => setAttachment(e.target.value)}
            placeholder="VD: /student/virtual-lab hoặc /student/reaction-chains"
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={posting}
          className="w-full btn-primary text-sm"
        >
          {posting ? "Đang gửi..." : "Đăng lên bảng tin lớp"}
        </button>
      </form>

      {/* Danh sách thông báo */}
      <div className="lg:col-span-2 min-w-0 space-y-4">
        {announcements.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm text-ink-muted">
            Chưa có thông báo nào trên bảng tin lớp học này.
          </div>
        ) : (
          announcements.map((ann) => (
            <article
              key={ann.id}
              className="surface-card p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ink">
                    {ann.author?.fullName || "Giáo viên bộ môn"}
                  </div>
                  <div className="text-xs text-ink-muted tabular-nums">
                    {new Date(ann.createdAt).toLocaleString("vi-VN")}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteAnnouncement(ann.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-phenol-ink hover:bg-phenol-soft transition-colors cursor-pointer"
                  title="Xóa thông báo này"
                  aria-label="Xóa thông báo này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                <ChemFormula content={ann.content} />
              </div>

              {ann.attachmentUrl && (
                <div className="pt-1">
                  <Link
                    href={ann.attachmentUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-soft border border-accent/20 text-accent-ink text-xs font-semibold hover:bg-accent/15 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Mở tài liệu / thí nghiệm đính kèm</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
