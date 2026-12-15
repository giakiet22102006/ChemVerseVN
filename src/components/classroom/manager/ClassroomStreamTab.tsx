"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, Send, Trash2 } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { ClassroomAnnouncement, extractErrorMessage } from "./types";

interface ClassroomStreamTabProps {
  classroomId: string;
  announcements: ClassroomAnnouncement[];
  onRefresh: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function ClassroomStreamTab({
  classroomId,
  announcements,
  onRefresh,
  onSuccess,
  onError,
}: ClassroomStreamTabProps) {
  const [announcementContent, setAnnouncementContent] = useState("");
  const [announcementAttachment, setAnnouncementAttachment] = useState("");
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !announcementContent.trim()) return;
    setPostingAnnouncement(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: announcementContent.trim(),
          attachmentUrl: announcementAttachment.trim() || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        setAnnouncementContent("");
        setAnnouncementAttachment("");
        onSuccess("Đã đăng thông báo lên bảng tin lớp học.");
        onRefresh();
      } else {
        onError(json.error || "Không thể đăng thông báo.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi đăng thông báo."));
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!classroomId) return;
    try {
      const res = await fetch(
        `/api/classrooms/${classroomId}/announcements?announcementId=${announcementId}`,
        { method: "DELETE" }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        onSuccess("Đã xóa thông báo.");
        onRefresh();
      } else {
        onError(json.error || "Không thể xóa thông báo.");
      }
    } catch (err: unknown) {
      onError(extractErrorMessage(err, "Lỗi kết nối máy chủ khi xóa thông báo."));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handlePostAnnouncement}
        className="lg:col-span-1 p-5 rounded-2xl bg-subtle/60 border border-line space-y-4 h-fit"
      >
        <h4 className="font-display text-base font-bold text-ink flex items-center gap-2">
          <Send className="w-4 h-4 text-accent" />
          <span>Đăng thông báo &amp; học liệu mới</span>
        </h4>

        <div className="space-y-1.5 text-sm">
          <label className="block font-medium text-ink">
            Nội dung thông báo (hỗ trợ công thức Hóa học) *
          </label>
          <textarea
            rows={4}
            required
            value={announcementContent}
            onChange={(e) => setAnnouncementContent(e.target.value)}
            placeholder="Nhập dặn dò ôn tập, lịch kiểm tra hoặc công thức trọng tâm cho học sinh..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 text-sm">
          <label className="block font-medium text-ink">
            Đường dẫn tài liệu / phòng thí nghiệm đính kèm (tùy chọn)
          </label>
          <input
            type="text"
            value={announcementAttachment}
            onChange={(e) => setAnnouncementAttachment(e.target.value)}
            placeholder="VD: /student/virtual-lab hoặc link tài liệu PDF/Drive"
            className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={postingAnnouncement}
          className="btn-primary w-full !min-h-10 !py-2 !text-sm"
        >
          {postingAnnouncement ? "Đang đăng..." : "Đăng lên bảng tin lớp"}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {announcements.length === 0 ? (
          <div className="p-8 rounded-2xl bg-subtle/50 border border-line text-center text-sm text-ink-secondary">
            Chưa có thông báo nào trên bảng tin lớp học.
          </div>
        ) : (
          announcements.map((ann) => (
            <div
              key={ann.id}
              className="p-5 rounded-2xl bg-subtle/40 border border-line space-y-3"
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
                  onClick={() => handleDeleteAnnouncement(ann.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-phenol hover:bg-phenol-soft transition-colors cursor-pointer"
                  title="Xóa thông báo"
                  aria-label="Xóa thông báo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-sm text-ink leading-relaxed whitespace-pre-line">
                <ChemFormula content={ann.content} />
              </div>

              {ann.attachmentUrl && (
                <div className="pt-2">
                  <Link
                    href={ann.attachmentUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink text-xs font-semibold hover:bg-accent/15 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Mở tài liệu / học liệu đính kèm</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
