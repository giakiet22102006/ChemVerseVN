"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Megaphone,
  Play,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

export default function StudentClassroomsPage() {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<any | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [activeTab, setActiveTab] = useState<"ASSIGNMENTS" | "ANNOUNCEMENTS" | "LEADERBOARD">(
    "ASSIGNMENTS"
  );

  // Join classroom form state
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchMyClassrooms = async (keepSelection = true) => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/classrooms", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        const list = json.classrooms || [];
        setClassrooms(list);
        if (list.length > 0 && (!keepSelection || !selectedClassroomId)) {
          setSelectedClassroomId(list[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchClassroomDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/classrooms/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setDetailData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    fetchMyClassrooms(false);
  }, []);

  useEffect(() => {
    if (selectedClassroomId) {
      fetchClassroomDetail(selectedClassroomId);
    }
  }, [selectedClassroomId]);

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
      const json = await res.json();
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
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: "Lỗi kết nối máy chủ: " + err.message,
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
      {/* HEADER & FORM NHẬP MÃ LỚP 6 KÝ TỰ */}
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

          {/* Form nhập mã lớp (classCode) */}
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

      {/* DANH SÁCH LỚP ĐANG THEO HỌC */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00F5D4]" />
            Danh Sách Lớp Đang Theo Học ({classrooms.length} lớp)
          </h2>
          <button
            type="button"
            onClick={() => {
              fetchMyClassrooms(true);
              if (selectedClassroomId) fetchClassroomDetail(selectedClassroomId);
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
                        <div className="text-[10px] text-amber-300 font-semibold whitespace-nowrap">Thứ hạng lớp</div>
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

      {/* CHI TIẾT LỚP HỌC ĐANG CHỌN */}
      {selectedClassroomId && detailData?.classroom && (
        <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-6">
          {/* Header chi tiết lớp + Thẻ thứ hạng cá nhân */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold">
                  {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-slate-400">
                  Giáo viên: <strong className="text-purple-300">{detailData.classroom.teacher?.fullName}</strong> ({detailData.classroom.teacher?.email})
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

          {/* TABS TRONG LỚP HỌC CỦA HỌC SINH */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("ASSIGNMENTS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "ASSIGNMENTS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Bài Tập &amp; Đề Kiểm Tra Được Giao ({detailData.assignments?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("ANNOUNCEMENTS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "ANNOUNCEMENTS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Bảng Tin &amp; Thông Báo Giáo Viên ({detailData.announcements?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("LEADERBOARD")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === "LEADERBOARD"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Bảng Xếp Hạng Lớp Học ({detailData.leaderboard?.length || 0})</span>
            </button>
          </div>

          {/* 1. TAB BÀI TẬP / ĐỀ KIỂM TRA ĐƯỢC GIAO */}
          {activeTab === "ASSIGNMENTS" && (
            <div className="space-y-4">
              {detailData.assignments?.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                  Giáo viên chưa giao bài kiểm tra nào cho lớp học này.
                </div>
              ) : (
                detailData.assignments?.map((asg: any) => {
                  const sub = asg.mySubmission;
                  const isSubmitted = sub?.submitted;
                  const maxAttempts = asg.maxAttempts ?? 1;
                  const attemptsCount = asg.myAttemptsCount ?? (isSubmitted ? 1 : 0);
                  const canRetake = asg.canRetake ?? (maxAttempts === 0 || attemptsCount < maxAttempts);
                  const remainingAttempts = asg.remainingAttempts ?? (maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount));

                  return (
                    <div
                      key={asg.id}
                      className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                              {asg.exam?.code}
                            </span>
                            <span className="text-xs text-slate-400">
                              {asg.exam?.questionCount} câu • Thời gian: {asg.exam?.durationMinutes} phút
                            </span>
                            {isSubmitted ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
                                <CheckCircle2 className="w-3 h-3" /> Điểm cao nhất: {sub.totalScore?.toFixed(2)}/10 đ
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold">
                                <Clock className="w-3 h-3" /> Chưa làm bài
                              </span>
                            )}

                            {maxAttempts === 1 ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                                Chỉ làm 1 lần {isSubmitted ? "(Đã hoàn thành)" : ""}
                              </span>
                            ) : maxAttempts === 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                                Làm lại tự do {attemptsCount > 0 ? `(Đã làm ${attemptsCount} lần)` : ""}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[10px] font-bold">
                                Đã làm {attemptsCount}/{maxAttempts} lần {canRetake ? `(Còn ${remainingAttempts} lượt)` : "(Hết lượt)"}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-white">{asg.title}</h3>
                          <p className="text-xs text-slate-300">{asg.instructions}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={`/student/exam/${asg.examId}?classroomId=${detailData?.classroom?.id || selectedClassroomId}`}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                              !canRetake && isSubmitted
                                ? "bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
                                : "bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 shadow-md shadow-[#00F5D4]/15 hover:brightness-110"
                            }`}
                          >
                            {!canRetake && isSubmitted ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem Lại Bài &amp; Lời Giải</span>
                              </>
                            ) : isSubmitted ? (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Làm Lại Lần {attemptsCount + 1} {remainingAttempts !== null ? `(Còn ${remainingAttempts} lượt)` : ""}</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Vào Làm Bài Kiểm Tra</span>
                              </>
                            )}
                          </Link>
                        </div>
                      </div>

                      {isSubmitted && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-xs">
                          <div>
                            <span className="text-slate-400 block">Tổng điểm đạt được:</span>
                            <strong className="text-base font-black text-[#00F5D4]">
                              {sub.totalScore?.toFixed(2)} / 10
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Phần I (Trắc nghiệm):</span>
                            <strong className="text-white">{sub.part1Score?.toFixed(2)} / 4.5 đ</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Phần II (Đúng/Sai):</span>
                            <strong className="text-white">{sub.part2Score?.toFixed(2)} / 4.0 đ</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Phần III (Trả lời ngắn):</span>
                            <strong className="text-white">{sub.part3Score?.toFixed(2)} / 1.5 đ</strong>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                          <span>
                            Hạn nộp bài:{" "}
                            <strong className="text-slate-200">
                              {new Date(asg.dueDate).toLocaleString("vi-VN")}
                            </strong>
                          </span>
                        </span>
                        <span>
                          Số học sinh trong lớp đã nộp:{" "}
                          <strong className="text-white">
                            {asg.submittedStudentsCount}/{asg.totalStudentsCount}
                          </strong>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 2. TAB BẢNG TIN & THÔNG BÁO CỦA GIÁO VIÊN */}
          {activeTab === "ANNOUNCEMENTS" && (
            <div className="space-y-4">
              {detailData.announcements?.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                  Chưa có thông báo nào từ giáo viên.
                </div>
              ) : (
                detailData.announcements?.map((ann: any) => (
                  <div
                    key={ann.id}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-purple-300">
                        {ann.author?.fullName || detailData.classroom.teacher?.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(ann.createdAt).toLocaleString("vi-VN")}
                      </div>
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
                          <span>Xem Tài Liệu / Công Cụ Học Tập Đính Kèm</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 3. TAB BẢNG XẾP HẠNG LỚP HỌC */}
          {activeTab === "LEADERBOARD" && (
            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[580px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                    <th className="py-3 px-4 whitespace-nowrap">Thứ Hạng</th>
                    <th className="py-3 px-4">Học Sinh</th>
                    <th className="py-3 px-4 whitespace-nowrap">Số Bài Đã Hoàn Thành</th>
                    <th className="py-3 px-4 whitespace-nowrap">Điểm Cao Nhất</th>
                    <th className="py-3 px-4 whitespace-nowrap">Điểm Trung Bình Lớp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                  {detailData.leaderboard?.map((row: any) => {
                    const isMe = detailData.myRanking?.studentId === row.studentId;
                    return (
                      <tr
                        key={row.studentId}
                        className={`transition ${
                          isMe ? "bg-[#00F5D4]/10 border-l-2 border-l-[#00F5D4]" : "hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="py-3 px-4 font-black text-amber-400 text-sm whitespace-nowrap">
                          #{row.rank}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white flex items-center gap-2">
                            <span>{row.fullName}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded bg-[#00F5D4] text-slate-950 text-[10px] font-black shrink-0 whitespace-nowrap">
                                Bạn
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-300 font-semibold whitespace-nowrap">
                          {row.completedAssignments}/{row.totalAssignments} bài ({row.completionRate}%)
                        </td>
                        <td className="py-3 px-4 text-slate-200 font-bold whitespace-nowrap">
                          {row.highestScore.toFixed(2)} đ
                        </td>
                        <td className="py-3 px-4 font-black text-base text-[#00F5D4] whitespace-nowrap">
                          {row.averageScore.toFixed(2)} đ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
