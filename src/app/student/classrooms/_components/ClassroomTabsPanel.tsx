"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Atom,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  Flame,
  Medal,
  Megaphone,
  Play,
  Trophy,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type {
  ClassroomAnnouncement,
  ClassroomAssignment,
  ClassroomLeaderboardRow,
  ClassroomTab,
  ClassroomXpLeaderboardRow,
} from "./types";

interface ClassroomTabsPanelProps {
  classroomId: string;
  teacherFullName?: string | null;
  myStudentId?: string | null;
  activeTab: ClassroomTab;
  onTabChange: (tab: ClassroomTab) => void;
  assignments: ClassroomAssignment[];
  announcements: ClassroomAnnouncement[];
  leaderboard: ClassroomLeaderboardRow[];
  xpLeaderboard?: ClassroomXpLeaderboardRow[];
  variant?: "overview" | "detail";
}

export function ClassroomTabsPanel({
  classroomId,
  teacherFullName,
  myStudentId,
  activeTab,
  onTabChange,
  assignments,
  announcements,
  leaderboard,
  xpLeaderboard = [],
  variant = "overview",
}: ClassroomTabsPanelProps) {
  const isDetail = variant === "detail";
  const [leaderboardMode, setLeaderboardMode] = useState<"EXAM" | "XP">("EXAM");

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Mục trong lớp học"
        className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-subtle border border-line w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ASSIGNMENTS"}
          onClick={() => onTabChange("ASSIGNMENTS")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "ASSIGNMENTS"
              ? "bg-surface text-accent-ink border border-line shadow-sm"
              : "text-ink-secondary hover:text-ink border border-transparent"
          }`}
        >
          <FileCheck2 className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {isDetail
              ? `Bài tập & Đề kiểm tra (${assignments.length})`
              : `Đề kiểm tra được giao (${assignments.length})`}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ANNOUNCEMENTS"}
          onClick={() => onTabChange("ANNOUNCEMENTS")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "ANNOUNCEMENTS"
              ? "bg-surface text-accent-ink border border-line shadow-sm"
              : "text-ink-secondary hover:text-ink border border-transparent"
          }`}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {isDetail
              ? `Thông báo & Học liệu (${announcements.length})`
              : `Bảng tin giáo viên (${announcements.length})`}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "LEADERBOARD"}
          onClick={() => onTabChange("LEADERBOARD")}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === "LEADERBOARD"
              ? "bg-surface text-accent-ink border border-line shadow-sm"
              : "text-ink-secondary hover:text-ink border border-transparent"
          }`}
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">Bảng xếp hạng ({leaderboard.length})</span>
        </button>
      </div>

      {activeTab === "ASSIGNMENTS" && (
        <div className="space-y-4 animate-panel-in">
          {assignments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-subtle border border-line text-center text-sm text-ink-secondary">
              {isDetail
                ? "Chưa có đề kiểm tra nào được giao cho lớp học này."
                : "Giáo viên chưa giao bài kiểm tra nào cho lớp học này."}
            </div>
          ) : (
            assignments.map((asg) => {
              const sub = asg.mySubmission;
              const isSubmitted = Boolean(sub?.submitted);
              const maxAttempts = asg.maxAttempts ?? 1;
              const attemptsCount = asg.myAttemptsCount ?? (isSubmitted ? 1 : 0);
              const canRetake =
                asg.canRetake ?? (maxAttempts === 0 || attemptsCount < maxAttempts);
              const remainingAttempts =
                asg.remainingAttempts ??
                (maxAttempts === 0 ? null : Math.max(0, maxAttempts - attemptsCount));

              const dueDate = new Date(asg.dueDate);
              const diffHours = (dueDate.getTime() - Date.now()) / (1000 * 3600);
              const isUrgent = isDetail && !isSubmitted && diffHours > 0 && diffHours <= 48;
              const isOverdue = isDetail && !isSubmitted && diffHours <= 0;

              return (
                <div
                  key={asg.id}
                  className="p-5 rounded-2xl bg-subtle border border-line hover:border-line-strong transition-colors space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-lg bg-surface text-ink border border-line-strong text-xs font-code font-semibold">
                          {asg.exam?.code}
                        </span>
                        <span className="text-xs text-ink-secondary tabular-nums">
                          {asg.exam?.questionCount} câu • Thời gian: {asg.exam?.durationMinutes} phút
                        </span>

                        {isSubmitted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink border border-success/25 text-xs font-semibold tabular-nums">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Điểm cao nhất:{" "}
                            {sub?.totalScore?.toFixed(2)}/10 đ
                          </span>
                        ) : isUrgent ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-phenol-soft text-phenol-ink border border-phenol/30 text-xs font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-phenol" /> Sắp hết hạn nộp
                          </span>
                        ) : isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface text-ink-muted border border-line-strong text-xs font-semibold">
                            <Clock className="w-3.5 h-3.5" /> Đã quá hạn nộp
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning-soft text-warning-ink border border-warning/25 text-xs font-semibold">
                            <Clock className="w-3.5 h-3.5" /> Chưa làm bài
                          </span>
                        )}

                        {maxAttempts === 1 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-phenol-soft text-phenol-ink border border-phenol/25 text-xs font-medium">
                            Chỉ làm 1 lần {isSubmitted ? "(Đã hoàn thành)" : ""}
                          </span>
                        ) : maxAttempts === 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent-ink border border-accent/25 text-xs font-medium tabular-nums">
                            Làm lại tự do {attemptsCount > 0 ? `(Đã làm ${attemptsCount} lần)` : ""}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-surface text-ink-secondary border border-line-strong text-xs font-medium tabular-nums">
                            Đã làm {attemptsCount}/{maxAttempts} lần{" "}
                            {canRetake ? `(Còn ${remainingAttempts} lượt)` : "(Hết lượt)"}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-base font-bold text-ink">{asg.title}</h3>
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {asg.instructions}
                      </p>
                    </div>

                    <Link
                      href={`/student/exam/${asg.examId}?classroomId=${classroomId}&assignmentId=${asg.id}`}
                      className={
                        !canRetake && isSubmitted
                          ? "btn-secondary text-sm shrink-0"
                          : "btn-primary text-sm shrink-0"
                      }
                    >
                      {!canRetake && isSubmitted ? (
                        <>
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>Xem lại bài &amp; lời giải</span>
                        </>
                      ) : isSubmitted ? (
                        <>
                          <Play className="w-4 h-4 shrink-0" />
                          <span className="tabular-nums">
                            Làm lại lần {attemptsCount + 1}{" "}
                            {remainingAttempts !== null ? `(Còn ${remainingAttempts} lượt)` : ""}
                          </span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 shrink-0" />
                          <span>Vào làm bài kiểm tra</span>
                        </>
                      )}
                    </Link>
                  </div>

                  {isSubmitted && sub && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-surface border border-line text-xs tabular-nums">
                      <div>
                        <span className="text-ink-muted block">Tổng điểm đạt được</span>
                        <strong className="font-display text-base font-bold text-accent-ink">
                          {sub.totalScore?.toFixed(2)} / 10
                        </strong>
                      </div>
                      <div>
                        <span className="text-ink-muted block">Phần I (Trắc nghiệm)</span>
                        <strong className="text-sm text-ink font-semibold">
                          {sub.part1Score?.toFixed(2)} / 4.5 đ
                        </strong>
                      </div>
                      <div>
                        <span className="text-ink-muted block">Phần II (Đúng/Sai)</span>
                        <strong className="text-sm text-ink font-semibold">
                          {sub.part2Score?.toFixed(2)} / 4.0 đ
                        </strong>
                      </div>
                      <div>
                        <span className="text-ink-muted block">Phần III (Trả lời ngắn)</span>
                        <strong className="text-sm text-ink font-semibold">
                          {sub.part3Score?.toFixed(2)} / 1.5 đ
                        </strong>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs text-ink-secondary tabular-nums">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span>
                        {isDetail ? "Hạn chót: " : "Hạn nộp bài: "}
                        <strong className="text-ink font-semibold">
                          {dueDate.toLocaleString("vi-VN")}
                        </strong>
                      </span>
                    </span>
                    <span>
                      {isDetail ? "Số bạn trong lớp đã làm: " : "Số học sinh trong lớp đã nộp: "}
                      <strong className="text-ink font-semibold">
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

      {activeTab === "ANNOUNCEMENTS" && (
        <div className="space-y-4 animate-panel-in">
          {announcements.length === 0 ? (
            <div className="p-8 rounded-2xl bg-subtle border border-line text-center text-sm text-ink-secondary">
              {isDetail
                ? "Thầy cô chưa đăng thông báo nào trên bảng tin."
                : "Chưa có thông báo nào từ giáo viên."}
            </div>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann.id}
                className="p-5 rounded-2xl bg-subtle border border-line space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-ink">
                    {ann.author?.fullName || teacherFullName}
                  </div>
                  <div className="text-xs text-ink-muted tabular-nums">
                    {new Date(ann.createdAt).toLocaleString("vi-VN")}
                  </div>
                </div>

                <div className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                  <ChemFormula content={ann.content} />
                </div>

                {ann.attachmentUrl && (
                  <div className="pt-1">
                    <Link
                      href={ann.attachmentUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink text-xs font-semibold hover:bg-accent/15 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isDetail
                          ? "Mở tài liệu / thí nghiệm đính kèm"
                          : "Xem tài liệu / công cụ học tập đính kèm"}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </Link>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "LEADERBOARD" && (
        <div className="space-y-4 animate-panel-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                {leaderboardMode === "EXAM" ? (
                  <Trophy className="w-4 h-4 text-sodium shrink-0" />
                ) : (
                  <Flame className="w-4 h-4 text-sodium shrink-0" />
                )}
                <span>
                  {leaderboardMode === "EXAM"
                    ? "Bảng xếp hạng học sinh có điểm cao nhất lớp"
                    : "Bảng xếp hạng XP & Chuỗi học bền bỉ"}
                </span>
              </h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                {leaderboardMode === "EXAM"
                  ? "Xếp hạng dựa trên điểm trung bình các bài kiểm tra đã nộp trong lớp học."
                  : "Xếp hạng dựa trên tổng điểm kinh nghiệm XP, chuỗi ngày học và số bài giảng đã hoàn thành."}
              </p>
            </div>

            <div
              role="group"
              aria-label="Chế độ bảng xếp hạng lớp"
              className="flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line w-fit"
            >
              <button
                type="button"
                aria-pressed={leaderboardMode === "EXAM"}
                onClick={() => setLeaderboardMode("EXAM")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  leaderboardMode === "EXAM"
                    ? "bg-surface text-accent-ink border border-line shadow-sm"
                    : "text-ink-secondary hover:text-ink border border-transparent"
                }`}
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>Điểm kiểm tra</span>
              </button>
              <button
                type="button"
                aria-pressed={leaderboardMode === "XP"}
                onClick={() => setLeaderboardMode("XP")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  leaderboardMode === "XP"
                    ? "bg-surface text-sodium-ink border border-line shadow-sm"
                    : "text-ink-secondary hover:text-ink border border-transparent"
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Xếp hạng XP &amp; Chuỗi học</span>
              </button>
            </div>
          </div>

          {leaderboardMode === "EXAM" ? (
            <div className="overflow-x-auto rounded-2xl border border-line-strong">
              <table className="w-full min-w-[580px] text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-subtle text-ink-secondary border-b border-line-strong text-xs">
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Thứ hạng</th>
                    <th className="py-3 px-4 font-semibold">Học sinh</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">
                      {isDetail ? "Số đề hoàn thành" : "Số bài đã hoàn thành"}
                    </th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Điểm cao nhất</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">
                      {isDetail ? "Điểm TB lớp" : "Điểm trung bình lớp"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface">
                  {leaderboard.map((row) => {
                    const isMe = myStudentId === row.studentId;
                    return (
                      <tr
                        key={row.studentId}
                        className={`transition-colors ${
                          isMe
                            ? "bg-accent-soft/60 border-l-4 border-l-accent"
                            : "hover:bg-subtle/60"
                        }`}
                      >
                        <td className="py-3.5 px-4 font-bold text-sm whitespace-nowrap tabular-nums">
                          {isDetail && row.rank === 1 ? (
                            <span className="inline-flex items-center gap-1.5 text-warning-ink">
                              <Medal className="w-4 h-4 text-warning shrink-0" />
                              #1
                            </span>
                          ) : isDetail && row.rank === 2 ? (
                            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                              <Medal className="w-4 h-4 text-ink-muted shrink-0" />
                              #2
                            </span>
                          ) : isDetail && row.rank === 3 ? (
                            <span className="inline-flex items-center gap-1.5 text-sodium-ink">
                              <Medal className="w-4 h-4 text-sodium shrink-0" />
                              #3
                            </span>
                          ) : (
                            <span className="text-ink-secondary">#{row.rank}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-ink flex items-center gap-2">
                            <span>{row.fullName}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded-md bg-accent text-white text-xs font-semibold shrink-0 whitespace-nowrap">
                                Bạn
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary font-medium whitespace-nowrap tabular-nums">
                          {row.completedAssignments}/{row.totalAssignments}{" "}
                          {isDetail ? "đề" : "bài"} ({row.completionRate}%)
                        </td>
                        <td className="py-3.5 px-4 text-ink font-semibold whitespace-nowrap tabular-nums">
                          {row.highestScore.toFixed(2)} đ
                        </td>
                        <td className="py-3.5 px-4 font-bold text-accent-ink whitespace-nowrap tabular-nums">
                          {row.averageScore.toFixed(2)} đ
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : xpLeaderboard.length === 0 ? (
            <div className="p-8 rounded-2xl bg-subtle border border-line text-center text-sm text-ink-secondary">
              Chưa có dữ liệu XP của thành viên trong lớp học này.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line-strong">
              <table className="w-full min-w-[680px] text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-subtle text-ink-secondary border-b border-line-strong text-xs">
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Thứ hạng</th>
                    <th className="py-3 px-4 font-semibold">Học sinh</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Nguyên tố / Cấp bậc</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Bài đã học</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Chuỗi ngày</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Tổng XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface">
                  {xpLeaderboard.map((row) => {
                    const isMe = Boolean(row.isCurrentUser || (myStudentId && myStudentId === row.studentId));
                    return (
                      <tr
                        key={row.studentId}
                        className={`transition-colors ${
                          isMe
                            ? "bg-accent-soft/60 border-l-4 border-l-accent"
                            : "hover:bg-subtle/60"
                        }`}
                      >
                        <td className="py-3.5 px-4 font-bold text-sm whitespace-nowrap tabular-nums">
                          {row.rank === 1 ? (
                            <span className="inline-flex items-center gap-1.5 text-warning-ink">
                              <Medal className="w-4 h-4 text-warning shrink-0" />
                              #1
                            </span>
                          ) : row.rank === 2 ? (
                            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                              <Medal className="w-4 h-4 text-ink-muted shrink-0" />
                              #2
                            </span>
                          ) : row.rank === 3 ? (
                            <span className="inline-flex items-center gap-1.5 text-sodium-ink">
                              <Medal className="w-4 h-4 text-sodium shrink-0" />
                              #3
                            </span>
                          ) : (
                            <span className="text-ink-secondary">#{row.rank}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-ink flex items-center gap-2">
                            <span>{row.fullName}</span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded-md bg-accent text-white text-xs font-semibold shrink-0 whitespace-nowrap">
                                Bạn
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-accent-soft border border-accent/20 text-accent-ink text-xs font-code font-bold">
                              <Atom className="w-3 h-3 shrink-0" />
                              {row.elementSymbol}
                            </span>
                            <div className="leading-tight">
                              <div className="text-xs font-semibold text-ink">{row.elementName}</div>
                              <div className="text-[11px] text-ink-muted">{row.rankName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary font-medium whitespace-nowrap tabular-nums">
                          {row.completedLessons} bài
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <div className="inline-flex items-center gap-1 text-sodium-ink font-semibold text-xs">
                            <Flame className="w-3.5 h-3.5 text-sodium shrink-0" />
                            <span>{row.currentStreak} ngày</span>
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            Kỷ lục {row.longestStreak} ngày
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-sodium-ink whitespace-nowrap tabular-nums">
                          {row.xp.toLocaleString("vi-VN")} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
