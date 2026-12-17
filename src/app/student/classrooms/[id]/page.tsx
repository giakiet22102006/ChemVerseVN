"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Trophy } from "lucide-react";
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-ink-secondary text-sm">
        <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
        Đang tải thông tin lớp học trực tuyến...
      </main>
    );
  }

  const cls = detailData?.classroom;
  const myRanking = detailData?.myRanking;
  const assignments = detailData?.assignments || [];
  const announcements = detailData?.announcements || [];
  const leaderboard = detailData?.leaderboard || [];
  const xpLeaderboard = detailData?.xpLeaderboard || [];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
      <div>
        <Link
          href="/student/classrooms"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-accent-hover hover:underline transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại danh sách lớp học</span>
        </Link>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium">
          {errorMessage}
        </div>
      )}

      {cls && (
        <section className="bg-surface rounded-3xl p-6 sm:p-8 border border-line space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-2 max-w-2xl min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-lg bg-accent-soft text-accent-ink border border-accent/25 text-xs font-code font-semibold whitespace-nowrap shrink-0">
                  Mã lớp: {cls.classCode}
                </span>
                <span className="text-xs text-ink-secondary font-medium">
                  Khối {cls.grade} • Bộ sách {cls.textbookSeries}
                </span>
                <span className="text-xs text-ink-muted">
                  GV: {cls.teacher?.fullName} ({cls.teacher?.email})
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                {cls.name}
              </h1>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {cls.description ||
                  "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
              </p>
            </div>

            {myRanking && (
              <div className="p-5 rounded-2xl bg-subtle border border-line flex items-center gap-4 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-sodium-soft border border-sodium/25 flex items-center justify-center text-sodium-ink shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-ink-muted font-medium">Thứ hạng của bạn</div>
                  <div className="font-display text-xl font-bold text-sodium-ink tabular-nums">
                    Hạng #{myRanking.rank} / {leaderboard.length || 1}
                  </div>
                  <div className="text-xs text-accent-ink font-semibold mt-0.5 tabular-nums">
                    Điểm TB: {myRanking.averageScore.toFixed(2)} đ (
                    {myRanking.completedAssignments}/{myRanking.totalAssignments} đề)
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="bg-surface rounded-3xl p-6 border border-line">
        <ClassroomTabsPanel
          classroomId={cls?.id || id}
          teacherFullName={cls?.teacher?.fullName}
          myStudentId={myRanking?.studentId}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          assignments={assignments}
          announcements={announcements}
          leaderboard={leaderboard}
          xpLeaderboard={xpLeaderboard}
          variant="detail"
        />
      </section>
    </main>
  );
}
