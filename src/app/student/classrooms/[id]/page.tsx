"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  GraduationCap,
  Megaphone,
  Play,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

export default function StudentClassroomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [detailData, setDetailData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "ASSIGNMENTS" | "ANNOUNCEMENTS" | "LEADERBOARD"
  >("ASSIGNMENTS");

  const fetchClassroom = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/classrooms/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setDetailData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClassroom();
  }, [id]);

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
      {/* Back Button */}
      <div>
        <Link
          href="/student/classrooms"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Danh Sách Lớp Học Của Tôi</span>
        </Link>
      </div>

      {/* HERO BANNER & RANKING CARD */}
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

            {/* My Rank Badge */}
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
                    Điểm TB: {myRanking.averageScore.toFixed(2)} đ ({myRanking.completedAssignments}/{myRanking.totalAssignments} đề)
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3 TABS ĐIỀU HƯỚNG */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/90 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("ASSIGNMENTS")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "ASSIGNMENTS"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>1. Bài Tập &amp; Đề Kiểm Tra Cần Làm ({assignments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ANNOUNCEMENTS")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "ANNOUNCEMENTS"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>2. Thông Báo &amp; Học Liệu Thầy Cô ({announcements.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("LEADERBOARD")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "LEADERBOARD"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>3. Bảng Vinh Danh Lớp Học ({leaderboard.length})</span>
          </button>
        </div>

        {/* TAB 1: BÀI TẬP & ĐỀ KIỂM TRA CẦN LÀM */}
        {activeTab === "ASSIGNMENTS" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {assignments.length === 0 ? (
              <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                Chưa có đề kiểm tra nào được giao cho lớp học này.
              </div>
            ) : (
              assignments.map((asg: any) => {
                const sub = asg.mySubmission;
                const isSubmitted = sub?.submitted;
                const maxAttempts = asg.maxAttempts ?? 1;
                const attemptsCount = asg.myAttemptsCount ?? (isSubmitted ? 1 : 0);
                const canRetake = asg.canRetake ?? (maxAttempts === 0 || attemptsCount < maxAttempts);
                const remainingAttempts = asg.remainingAttempts ?? (maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount));

                const dueDate = new Date(asg.dueDate);
                const now = new Date();
                const diffHours = (dueDate.getTime() - now.getTime()) / (1000 * 3600);
                const isUrgent = !isSubmitted && diffHours > 0 && diffHours <= 48;
                const isOverdue = !isSubmitted && diffHours <= 0;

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

                          {/* Trạng thái bài tập */}
                          {isSubmitted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Điểm cao nhất: {sub.totalScore?.toFixed(2)}/10 đ
                            </span>
                          ) : isUrgent ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/40 text-[11px] font-bold animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-[#FF2A85]" /> Sắp hết hạn nộp
                            </span>
                          ) : isOverdue ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[11px] font-bold">
                              <Clock className="w-3 h-3" /> Đã quá hạn nộp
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
                        <p className="text-xs text-slate-300 leading-relaxed">{asg.instructions}</p>
                      </div>

                      {/* Direct button into 2025 Exam room */}
                      <Link
                        href={`/student/exam/${asg.examId}?classroomId=${cls.id}`}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shrink-0 ${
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

                    {/* Breakdown điểm số nếu đã nộp */}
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
                          Hạn chót:{" "}
                          <strong className="text-slate-200">
                            {dueDate.toLocaleString("vi-VN")}
                          </strong>
                        </span>
                      </span>
                      <span>
                        Số bạn trong lớp đã làm:{" "}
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

        {/* TAB 2: THÔNG BÁO & HỌC LIỆU THẦY CÔ */}
        {activeTab === "ANNOUNCEMENTS" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {announcements.length === 0 ? (
              <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                Thầy cô chưa đăng thông báo nào trên bảng tin.
              </div>
            ) : (
              announcements.map((ann: any) => (
                <div
                  key={ann.id}
                  className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-purple-300">
                      {ann.author?.fullName || cls.teacher?.fullName}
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
                        <span>Mở Tài Liệu / Thí Nghiệm Đính Kèm</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: BẢNG VINH DANH (LEADERBOARD) */}
        {activeTab === "LEADERBOARD" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Bảng Vinh Danh Top Học Sinh Có Điểm Cao Nhất Lớp
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Xếp hạng dựa trên điểm trung bình các bài kiểm tra đã nộp trong lớp học
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[580px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                    <th className="py-3 px-4 whitespace-nowrap">Thứ Hạng</th>
                    <th className="py-3 px-4">Học Sinh</th>
                    <th className="py-3 px-4 whitespace-nowrap">Số Đề Hoàn Thành</th>
                    <th className="py-3 px-4 whitespace-nowrap">Điểm Cao Nhất</th>
                    <th className="py-3 px-4 whitespace-nowrap">Điểm TB Lớp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                  {leaderboard.map((row: any) => {
                    const isMe = myRanking?.studentId === row.studentId;
                    const isTop1 = row.rank === 1;
                    const isTop2 = row.rank === 2;
                    const isTop3 = row.rank === 3;

                    return (
                      <tr
                        key={row.studentId}
                        className={`transition ${
                          isMe
                            ? "bg-[#00F5D4]/15 border-l-4 border-l-[#00F5D4]"
                            : "hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="py-3.5 px-4 font-black whitespace-nowrap">
                          {isTop1 ? (
                            <span className="text-amber-300 flex items-center gap-1 font-black text-sm whitespace-nowrap">
                              🥇 #1
                            </span>
                          ) : isTop2 ? (
                            <span className="text-slate-300 flex items-center gap-1 font-bold text-sm whitespace-nowrap">
                              🥈 #2
                            </span>
                          ) : isTop3 ? (
                            <span className="text-amber-600 flex items-center gap-1 font-bold text-sm whitespace-nowrap">
                              🥉 #3
                            </span>
                          ) : (
                            <span className="text-slate-400 whitespace-nowrap">#{row.rank}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white flex items-center gap-2">
                            <span>{row.fullName}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded bg-[#00F5D4] text-slate-950 text-[10px] font-black shrink-0 whitespace-nowrap">
                                Bạn
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 font-semibold whitespace-nowrap">
                          {row.completedAssignments}/{row.totalAssignments} đề ({row.completionRate}%)
                        </td>
                        <td className="py-3.5 px-4 text-slate-200 font-bold whitespace-nowrap">
                          {row.highestScore.toFixed(2)} đ
                        </td>
                        <td className="py-3.5 px-4 font-black text-sm text-[#00F5D4] whitespace-nowrap">
                          {row.averageScore.toFixed(2)} đ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
