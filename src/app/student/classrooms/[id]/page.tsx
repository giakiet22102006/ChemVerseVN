"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";
import { ClassroomTabsPanel } from "../_components/ClassroomTabsPanel";
import type { ClassroomDetailResponse, ClassroomTab } from "../_components/types";

export default function StudentClassroomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [detailData, setDetailData] = useState<ClassroomDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ClassroomTab>("ASSIGNMENTS");

  const fetchClassroom = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/classrooms/${id}`, { cache: "no-store" });
      const json: ClassroomDetailResponse = await res.json();
      if (json.ok) {
        setDetailData(json);
      } else {
        setErrorMessage("Không thể tải thông tin lớp học này.");
      }
    } catch {
      setErrorMessage("Lỗi kết nối máy chủ khi tải lớp học.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchClassroom();
  }, [fetchClassroom]);

  if (loading && !detailData) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-400 text-sm">
        <div className="w-10 h-10 border-2 border-[#00F5D4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang tải thông tin lớp học trực tuyến...
      </main>
    );
  }

  const cls = detailData?.classroom;
  const myRanking = detailData?.myRanking;
  const assignments = detailData?.assignments || [];
  const announcements = detailData?.announcements || [];
  const leaderboard = detailData?.leaderboard || [];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div>
        <Link
          href="/student/classrooms"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Danh Sách Lớp Học Của Tôi</span>
        </Link>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {cls && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-2 max-w-2xl min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold whitespace-nowrap shrink-0">
                  MÃ LỚP: {cls.classCode}
                </span>
                <span className="text-xs text-purple-300 font-semibold">
                  Khối {cls.grade} • Bộ sách {cls.textbookSeries}
                </span>
                <span className="text-xs text-slate-400">
                  GV: {cls.teacher?.fullName} ({cls.teacher?.email})
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{cls.name}</h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {cls.description || "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
              </p>
            </div>

            {myRanking && (
              <div className="p-5 rounded-2xl bg-slate-950/90 border border-amber-500/40 flex items-center gap-4 shrink-0 shadow-xl shadow-amber-500/5">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">Thứ hạng của bạn</div>
                  <div className="text-xl font-black text-amber-400">
                    Hạng #{myRanking.rank} / {leaderboard.length || 1}
                  </div>
                  <div className="text-xs text-[#00F5D4] font-bold mt-0.5">
                    Điểm TB: {myRanking.averageScore.toFixed(2)} đ (
                    {myRanking.completedAssignments}/{myRanking.totalAssignments} đề)
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section>
        <ClassroomTabsPanel
          classroomId={cls?.id || id}
          teacherFullName={cls?.teacher?.fullName}
          myStudentId={myRanking?.studentId}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          assignments={assignments}
          announcements={announcements}
          leaderboard={leaderboard}
          variant="detail"
        />
      </section>
    </main>
  );
}
