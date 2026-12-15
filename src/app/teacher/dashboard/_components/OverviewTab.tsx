"use client";

import React from "react";
import { Award, Users } from "lucide-react";
import { TeacherOverviewResponse } from "../_types";

interface OverviewTabProps {
  data: TeacherOverviewResponse | null;
}

export function OverviewTab({ data }: OverviewTabProps) {
  return (
    <section className="surface-card rounded-3xl p-6 space-y-4 animate-panel-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <Award className="w-5 h-5 text-accent shrink-0" />
          <span>Kết quả bài làm mới nhất của học sinh (Chấm lũy tiến Đúng/Sai)</span>
        </h2>
        <span className="text-sm text-ink-muted tabular-nums">
          Hiển thị {data?.recentSubmissions.length || 0} bài nộp gần đây
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-subtle text-ink-secondary border-b border-line text-xs font-semibold">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Học sinh</th>
              <th className="px-4 py-3 whitespace-nowrap">Mã đề</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Phần I (4.5đ)</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Phần II (4.0đ)</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Phần III (1.5đ)</th>
              <th className="px-4 py-3 whitespace-nowrap text-right">Tổng điểm</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface">
            {!data?.recentSubmissions || data.recentSubmissions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-ink-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="w-8 h-8 text-ink-muted opacity-70" />
                    <span className="font-semibold text-ink text-sm">
                      Chưa có bài thi nào được nộp
                    </span>
                    <span className="text-ink-secondary text-xs max-w-md">
                      Khi học sinh trong lớp học của bạn làm đề thi hoặc bài tập trực tuyến,
                      bảng kết quả điểm số và phân tích sẽ xuất hiện tại đây.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              data.recentSubmissions.map((sub) => {
                const scoreBadge =
                  sub.totalScore >= 8
                    ? "bg-success-soft text-success-ink border-success/25"
                    : sub.totalScore >= 6.5
                    ? "bg-accent-soft text-accent-ink border-accent/25"
                    : sub.totalScore >= 5
                    ? "bg-warning-soft text-warning-ink border-warning/25"
                    : "bg-phenol-soft text-phenol-ink border-phenol/25";

                return (
                  <tr
                    key={sub.id}
                    className="text-ink hover:bg-subtle/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{sub.user.fullName}</div>
                      <div className="text-xs text-ink-muted">{sub.user.email}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-code text-xs font-medium px-2 py-0.5 rounded-md bg-subtle border border-line text-accent-ink">
                        {sub.exam.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink-secondary whitespace-nowrap">
                      {sub.part1Score.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink-secondary whitespace-nowrap">
                      {sub.part2Score.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink-secondary whitespace-nowrap">
                      {sub.part3Score.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-sm font-semibold tabular-nums ${scoreBadge}`}
                      >
                        {sub.totalScore.toFixed(2)} / 10
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
