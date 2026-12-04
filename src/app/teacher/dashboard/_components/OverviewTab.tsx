"use client";

import React from "react";
import { Award, Users } from "lucide-react";
import { TeacherOverviewResponse } from "../_types";

interface OverviewTabProps {
  data: TeacherOverviewResponse | null;
}

export function OverviewTab({ data }: OverviewTabProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-[#F59E0B] shrink-0" />
          Kết Quả Bài Làm Mới Nhất Của Học Sinh (Chấm Lũy Tiến Đúng/Sai)
        </h2>
        <span className="text-xs text-slate-400">
          Hiển thị {data?.recentSubmissions.length || 0} bài nộp gần đây
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-3 py-2.5 whitespace-nowrap">Học sinh</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Mã đề</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Phần I (4.5đ)</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Phần II (4.0đ)</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Phần III (1.5đ)</th>
              <th className="px-3 py-2.5 whitespace-nowrap">Tổng điểm</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {!data?.recentSubmissions || data.recentSubmissions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="w-8 h-8 text-slate-500 opacity-60" />
                    <span className="font-bold text-slate-300 text-sm">
                      Chưa có bài thi nào được nộp
                    </span>
                    <span className="text-slate-400 text-xs max-w-md">
                      Khi học sinh trong lớp học của bạn làm đề thi hoặc bài tập trực tuyến,
                      bảng kết quả điểm số và phân tích sẽ xuất hiện tại đây.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              data.recentSubmissions.map((sub) => (
                <tr key={sub.id} className="text-slate-200">
                  <td className="px-3 py-3">
                    <div className="font-bold">{sub.user.fullName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {sub.user.email}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[#00F5D4] whitespace-nowrap">
                    {sub.exam.code}
                  </td>
                  <td className="px-3 py-3 font-mono whitespace-nowrap">
                    {sub.part1Score.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 font-mono whitespace-nowrap">
                    {sub.part2Score.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 font-mono whitespace-nowrap">
                    {sub.part3Score.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 font-mono font-black text-emerald-400 text-sm whitespace-nowrap">
                    {sub.totalScore.toFixed(2)} / 10
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
