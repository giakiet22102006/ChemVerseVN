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
          text: json.message || `Đã tham gia lớp học mã ${cleaned} thành công!`,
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
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              LỚP HỌC TRỰC TUYẾN • KẾT NỐI GIÁO VIÊN &amp; HỌC SINH
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Không Gian Lớp Học Trực Tuyến Của Bạn
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Nhập mã lớp 6 ký tự do Giáo viên cung cấp để tham gia lớp học, theo dõi bảng tin học tập, hoàn thành đề kiểm tra được giao và xem bảng xếp hạng trong lớp.
            </p>
          </div>

          <form
            onSubmit={handleJoinClassroom}
            className="w-full sm:w-auto sm:min-w-[320px] p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3"
          >
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#00F5D4] shrink-0" />
              <span>Tham Gia Lớp Học Bằng Mã Lớp (6 Ký Tự)</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="VD: CHEM12"
                className="h-11 w-full min-w-0 px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono font-black tracking-widest uppercase text-[#00F5D4] placeholder:text-slate-600 focus:border-[#00F5D4] focus:outline-none"
              />
              <button
                type="submit"
                disabled={joining}
                className="h-11 px-4 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                {joining ? "Đang xử lý..." : "Tham Gia"}
              </button>
            </div>
            {feedback && (
              <div
                className={`text-xs font-medium p-2.5 rounded-xl border ${
                  feedback.type === "success"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </form>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00F5D4]" />
            Danh Sách Lớp Đang Theo Học ({classrooms.length} lớp)
          </h2>
          <button
            type="button"
            onClick={() => {
              void fetchMyClassrooms(true);
              if (selectedClassroomId) void fetchClassroomDetail(selectedClassroomId);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingList ? "animate-spin" : ""}`} />
            <span>Đồng bộ dữ liệu</span>
          </button>
        </div>

        {classrooms.length === 0 && !loadingList ? (
          <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
            <GraduationCap className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-bold text-white">Bạn chưa tham gia lớp học nào</div>
            <p className="text-xs text-slate-400">
              Hãy nhập mã lớp 6 ký tự (ví dụ: <strong className="text-[#00F5D4]">CHEM12</strong> hoặc{" "}
              <strong className="text-[#00F5D4]">CHEM11</strong>) ở ô phía trên để kết nối với lớp học của giáo viên.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classrooms.map((cls) => {
              const isSelected = cls.id === selectedClassroomId;
              return (
                <div
                  key={cls.id}
                  onClick={() => setSelectedClassroomId(cls.id)}
                  className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col h-full gap-3 ${
                    isSelected
                      ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/10"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 text-[10px] font-mono font-bold whitespace-nowrap shrink-0">
                          Mã lớp: {cls.classCode}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Lớp {cls.grade} • {textbookLabel(cls.textbookSeries)}
                        </span>
                      </div>
                      <h3 className="text-base font-black text-white">{cls.name}</h3>
                      <p className="text-xs text-purple-300 mt-0.5">
                        GV phụ trách: <strong>{cls.teacher?.fullName}</strong>
                      </p>
                    </div>

                    {cls.myProgress && (
                      <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-right shrink-0">
                        <div className="text-[10px] text-amber-300 font-semibold whitespace-nowrap">
                          Thứ hạng lớp
                        </div>
                        <div className="text-sm font-black text-amber-400 whitespace-nowrap">
                          Hạng #{cls.myProgress.rank}/{cls.myProgress.totalStudents}
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2">{cls.description}</p>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="flex items-center gap-4 text-slate-300">
                      <span>
                        Bài kiểm tra:{" "}
                        <strong className="text-[#00F5D4]">
                          {cls.myProgress
                            ? `${cls.myProgress.completedAssignments}/${cls.myProgress.totalAssignments}`
                            : cls.stats?.assignmentCount || 0}
                        </strong>
                      </span>
                      <span>
                        Điểm TB:{" "}
                        <strong className="text-white">
                          {cls.myProgress ? `${cls.myProgress.averageScore.toFixed(2)} đ` : "—"}
                        </strong>
                      </span>
                    </div>

                    <span className="text-[11px] font-semibold text-[#00F5D4]">
                      {isSelected ? "Đang mở chi tiết" : "Nhấn để xem lớp →"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedClassroomId && detailData?.classroom && (
        <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold">
                  {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-slate-400">
                  Giáo viên:{" "}
                  <strong className="text-purple-300">
                    {detailData.classroom.teacher?.fullName}
                  </strong>{" "}
                  ({detailData.classroom.teacher?.email})
                </span>
              </div>
              <h2 className="text-xl font-black text-white">{detailData.classroom.name}</h2>
              <p className="text-xs text-slate-300">{detailData.classroom.description}</p>
            </div>

            {detailData.myRanking && (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-950/90 border border-amber-500/40">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Thứ hạng của bạn trong lớp</div>
                  <div className="text-lg font-black text-white flex items-center gap-2">
                    <span className="text-amber-400">
                      Hạng #{detailData.myRanking.rank} / {detailData.leaderboard?.length || 1}
                    </span>
                    <span className="text-xs font-bold text-[#00F5D4]">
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
            variant="overview"
          />
        </section>
      )}
    </main>
  );
}
