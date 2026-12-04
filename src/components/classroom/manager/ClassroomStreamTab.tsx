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
        className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
      >
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <Send className="w-4 h-4 text-[#00F5D4]" />
          Đăng Thông Báo / Học Liệu Mới
        </h4>

        <div className="space-y-1.5">
          <label className="block text-xs text-slate-300 font-semibold">
            Nội dung thông báo (hỗ trợ công thức Hóa học) *
          </label>
          <textarea
            rows={4}
            required
            value={announcementContent}
            onChange={(e) => setAnnouncementContent(e.target.value)}
            placeholder="Nhập dặn dò ôn tập, lịch kiểm tra hoặc công thức trọng tâm cho học sinh..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs text-slate-300 font-semibold">
            Đường dẫn tài liệu / Phòng thí nghiệm đính kèm (tùy chọn)
          </label>
          <input
            type="text"
            value={announcementAttachment}
            onChange={(e) => setAnnouncementAttachment(e.target.value)}
            placeholder="VD: /student/virtual-lab hoặc link tài liệu PDF/Drive"
            className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={postingAnnouncement}
          className="w-full h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
        >
          {postingAnnouncement ? "Đang đăng..." : "Đăng Lên Bảng Tin Lớp"}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {announcements.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có thông báo nào trên bảng tin lớp học.
          </div>
        ) : (
          announcements.map((ann) => (
            <div
              key={ann.id}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-purple-300">
                    {ann.author?.fullName || "Giáo viên bộ môn"}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {new Date(ann.createdAt).toLocaleString("vi-VN")}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteAnnouncement(ann.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  title="Xóa thông báo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                <ChemFormula content={ann.content} />
              </div>

              {ann.attachmentUrl && (
                <div className="pt-2">
                  <Link
                    href={ann.attachmentUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00F5D4]/10 border border-[#00F5D4]/30 text-[#00F5D4] text-xs font-semibold hover:bg-[#00F5D4]/20 transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Mở Tài Liệu / Học Liệu Đính Kèm</span>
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
