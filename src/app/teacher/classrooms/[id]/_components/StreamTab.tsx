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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150 min-w-0">
      {/* Form đăng tin */}
      <form
        onSubmit={handlePostAnnouncement}
        className="lg:col-span-1 min-w-0 p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
      >
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Send className="w-4 h-4 text-[#00F5D4]" />
          Đăng Thông Báo / Tài Liệu Mới
        </h3>

        <div className="space-y-1.5">
          <label className="block text-xs text-slate-300 font-semibold">
            Nội dung thông báo (hỗ trợ công thức Hóa học KaTeX) *
          </label>
          <textarea
            rows={4}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Ví dụ: Ôn kỹ phản ứng xà phòng hóa Tristearin: $\ce{(C17H35COO)3C3H5 + 3NaOH -> 3C17H35COONa + C3H5(OH)3}$"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs text-slate-300 font-semibold">
            Đính kèm liên kết học liệu / Thí nghiệm ảo
          </label>
          <input
            type="text"
            value={attachment}
            onChange={(e) => setAttachment(e.target.value)}
            placeholder="VD: /student/virtual-lab hoặc /student/reaction-chains"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={posting}
          className="w-full h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
        >
          {posting ? "Đang gửi..." : "Đăng Lên Bảng Tin Lớp"}
        </button>
      </form>

      {/* Danh sách thông báo */}
      <div className="lg:col-span-2 min-w-0 space-y-4">
        {announcements.length === 0 ? (
          <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có thông báo nào trên bảng tin lớp học này.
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
                  onClick={() => void handleDeleteAnnouncement(ann.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  title="Xóa thông báo này"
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
                    <span>Mở Tài Liệu / Thí Nghiệm Đính Kèm</span>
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
