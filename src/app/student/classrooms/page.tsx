"use client";

import React, { useCallback, useEffect, useState } from "react";
import { GraduationCap, KeyRound, RefreshCw, Trophy, Users } from "lucide-react";
import { ClassroomTabsPanel } from "./_components/ClassroomTabsPanel";
import type {
  ClassroomDetailResponse,
  ClassroomSummary,
  ClassroomTab,
} from "./_components/types";

export default function StudentClassroomsPage() {
  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<ClassroomDetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  const [activeTab, setActiveTab] = useState<ClassroomTab>("ASSIGNMENTS");
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchMyClassrooms = useCallback(async (keepSelection = true) => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/classrooms", { cache: "no-store" });
      const json: { ok?: boolean; classrooms?: ClassroomSummary[] } = await res.json();
      if (json.ok) {
        const list = json.classrooms || [];
        setClassrooms(list);
        setSelectedClassroomId((prev) => {
          if (list.length === 0) return null;
          if (keepSelection && prev) return prev;
          return list[0].id;
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Không thể đồng bộ danh sách lớp học lúc này." });
    } finally {
      setLoadingList(false);
    }
  }, []);

  const fetchClassroomDetail = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/classrooms/${id}`, { cache: "no-store" });
      const json: ClassroomDetailResponse = await res.json();
      if (json.ok) {
        setDetailData(json);
      }
    } catch {
      setFeedback({ type: "error", text: "Không thể tải chi tiết lớp học đã chọn." });
    }
  }, []);

  useEffect(() => {
    void fetchMyClassrooms(false);
  }, [fetchMyClassrooms]);

  useEffect(() => {
    if (selectedClassroomId) {
      void fetchClassroomDetail(selectedClassroomId);
    }
  }, [selectedClassroomId, fetchClassroomDetail]);

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 6) {
      setFeedback({
        type: "error",
        text: "Mã lớp học phải gồm đúng 6 ký tự (ví dụ: CHEM12).",
      });
      return;
    }

    setJoining(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/classrooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classCode: cleaned }),
      });
      const json: {
        ok?: boolean;
        message?: string;
        error?: string;
        classroom?: { id?: string };
      } = await res.json();
      if (json.ok) {
        setFeedback({
          type: "success",
          text: json.message || `Đã tham gia lớp học mã ${cleaned} thành công.`,
        });
        setJoinCode("");
        await fetchMyClassrooms(true);
        if (json.classroom?.id) {
          setSelectedClassroomId(json.classroom.id);
        }
      } else {
        setFeedback({
          type: "error",
          text: json.error || "Không thể tham gia lớp học.",
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lỗi không xác định";
      setFeedback({
        type: "error",
        text: "Lỗi kết nối máy chủ: " + message,
      });
    } finally {
      setJoining(false);
    }
  };

  const textbookLabel = (series: string) =>
    series === "KNTT"
      ? "Kết nối tri thức"
      : series === "CTST"
      ? "Chân trời sáng tạo"
      : "Cánh diều";

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      <section className="bg-surface rounded-3xl p-6 sm:p-8 border border-line space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              Lớp học trực tuyến • Kết nối giáo viên và học sinh
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Lớp học trực tuyến của bạn
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Nhập mã lớp 6 ký tự do giáo viên cung cấp để tham gia lớp học, theo dõi bảng tin học
              tập, hoàn thành đề kiểm tra được giao và xem bảng xếp hạng trong lớp.
            </p>
          </div>

          <form
            onSubmit={handleJoinClassroom}
            className="w-full sm:w-auto sm:min-w-[340px] p-4 rounded-2xl bg-subtle border border-line space-y-3"
          >
            <label
              htmlFor="classroom-join-code"
              className="text-sm font-semibold text-ink flex items-center gap-2"
            >
              <KeyRound className="w-4 h-4 text-accent shrink-0" />
              <span>Tham gia lớp học bằng mã lớp (6 ký tự)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="classroom-join-code"
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="VD: CHEM12"
                className="h-11 w-full min-w-0 px-3.5 rounded-xl bg-surface border border-line-strong text-sm font-code font-semibold tracking-widest uppercase text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={joining}
                className="btn-primary text-sm whitespace-nowrap shrink-0"
              >
                {joining ? "Đang xử lý..." : "Tham gia"}
              </button>
            </div>
            {feedback && (
              <div
                className={`text-xs font-medium p-3 rounded-xl border ${
                  feedback.type === "success"
                    ? "bg-success-soft text-success-ink border-success/30"
                    : "bg-phenol-soft text-phenol-ink border-phenol/30"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </form>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink flex items-center gap-2">
            <Users className="w-5 h-5 text-accent shrink-0" />
            Danh sách lớp đang theo học{" "}
            <span className="tabular-nums">({classrooms.length} lớp)</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              void fetchMyClassrooms(true);
              if (selectedClassroomId) void fetchClassroomDetail(selectedClassroomId);
            }}
            className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-accent ${loadingList ? "animate-spin" : ""}`} />
            <span>Đồng bộ dữ liệu</span>
          </button>
        </div>

        {classrooms.length === 0 && !loadingList ? (
          <div className="p-10 rounded-2xl bg-surface border border-line text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-ink-muted mx-auto" />
            <div className="text-base font-semibold text-ink">Bạn chưa tham gia lớp học nào</div>
            <p className="text-sm text-ink-secondary">
              Hãy nhập mã lớp 6 ký tự (ví dụ:{" "}
              <strong className="font-code text-accent-ink">CHEM12</strong> hoặc{" "}
              <strong className="font-code text-accent-ink">CHEM11</strong>) ở ô phía trên để kết
              nối với lớp học của giáo viên.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classrooms.map((cls) => {
              const isSelected = cls.id === selectedClassroomId;
              return (
                <div
                  key={cls.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedClassroomId(cls.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedClassroomId(cls.id);
                    }
                  }}
                  className={`p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col h-full gap-3 ${
                    isSelected
                      ? "bg-accent-soft/40 border-accent"
                      : "bg-surface border-line hover:border-line-strong"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-accent-soft text-accent-ink border border-accent/25 text-xs font-code font-semibold whitespace-nowrap shrink-0">
                          {cls.classCode}
                        </span>
                        <span className="text-xs text-ink-muted">
                          Lớp {cls.grade} • {textbookLabel(cls.textbookSeries)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-ink">{cls.name}</h3>
                      <p className="text-xs text-ink-secondary mt-0.5">
                        GV phụ trách:{" "}
                        <strong className="text-ink font-semibold">{cls.teacher?.fullName}</strong>
                      </p>
                    </div>

                    {cls.myProgress && (
                      <div className="px-3 py-1.5 rounded-xl bg-sodium-soft border border-sodium/25 text-right shrink-0">
                        <div className="text-[11px] text-sodium-ink font-medium whitespace-nowrap">
                          Thứ hạng lớp
                        </div>
                        <div className="text-sm font-bold text-sodium-ink whitespace-nowrap tabular-nums">
                          Hạng #{cls.myProgress.rank}/{cls.myProgress.totalStudents}
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-ink-secondary line-clamp-2">{cls.description}</p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs">
                    <div className="flex items-center gap-4 text-ink-secondary tabular-nums">
                      <span>
                        Bài kiểm tra:{" "}
                        <strong className="text-ink font-semibold">
                          {cls.myProgress
                            ? `${cls.myProgress.completedAssignments}/${cls.myProgress.totalAssignments}`
                            : cls.stats?.assignmentCount || 0}
                        </strong>
                      </span>
                      <span>
                        Điểm TB:{" "}
                        <strong className="text-ink font-semibold">
                          {cls.myProgress ? `${cls.myProgress.averageScore.toFixed(2)} đ` : "—"}
                        </strong>
                      </span>
                    </div>

                    <span className="text-xs font-semibold text-accent-ink">
                      {isSelected ? "Đang mở chi tiết" : "Xem chi tiết →"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedClassroomId && detailData?.classroom && (
        <section className="bg-surface rounded-3xl p-6 border border-line space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-accent-soft text-accent-ink border border-accent/25 text-xs font-code font-semibold">
                  {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-ink-secondary">
                  Giáo viên:{" "}
                  <strong className="text-ink font-semibold">
                    {detailData.classroom.teacher?.fullName}
                  </strong>{" "}
                  ({detailData.classroom.teacher?.email})
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-ink">
                {detailData.classroom.name}
              </h2>
              <p className="text-sm text-ink-secondary">{detailData.classroom.description}</p>
            </div>

            {detailData.myRanking && (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-subtle border border-line">
                <div className="w-11 h-11 rounded-xl bg-sodium-soft border border-sodium/25 flex items-center justify-center text-sodium-ink shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-ink-muted">Thứ hạng của bạn trong lớp</div>
                  <div className="font-display text-lg font-bold text-ink flex items-center gap-2 tabular-nums">
                    <span className="text-sodium-ink">
                      Hạng #{detailData.myRanking.rank} / {detailData.leaderboard?.length || 1}
                    </span>
                    <span className="text-sm font-semibold text-accent-ink">
                      • TB: {detailData.myRanking.averageScore.toFixed(2)} đ
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <ClassroomTabsPanel
            classroomId={detailData.classroom.id || selectedClassroomId}
            teacherFullName={detailData.classroom.teacher?.fullName}
            myStudentId={detailData.myRanking?.studentId}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            assignments={detailData.assignments || []}
            announcements={detailData.announcements || []}
            leaderboard={detailData.leaderboard || []}
            xpLeaderboard={detailData.xpLeaderboard || []}
            variant="overview"
          />
        </section>
      )}
    </main>
  );
}
