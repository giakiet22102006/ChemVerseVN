"use client";

import React from "react";
import { ClassroomGradebook } from "./types";

interface ClassroomGradebookTabProps {
  gradebook: ClassroomGradebook;
}

export function ClassroomGradebookTab({ gradebook }: ClassroomGradebookTabProps) {
  const students = gradebook.students || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Sĩ số lớp học</div>
          <div className="text-xl font-black text-white mt-1">
            {gradebook.approvedMembersCount} chính thức
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Điểm trung bình lớp</div>
          <div className="text-xl font-black text-[#00F5D4] mt-1">
            {gradebook.classAverageScore.toFixed(2)} / 10
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Điểm TB cao nhất</div>
          <div className="text-xl font-black text-amber-400 mt-1">
            {gradebook.highestStudentAverage.toFixed(2)} / 10
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Tỷ lệ hoàn thành bài giao</div>
          <div className="text-xl font-black text-purple-300 mt-1">
            {gradebook.overallCompletionRate}%
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[640px] text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
              <th className="py-3 px-4 whitespace-nowrap">Hạng</th>
              <th className="py-3 px-4 whitespace-nowrap">Học Sinh</th>
              {gradebook.assignments.map((a, idx) => (
                <th key={a.id} className="py-3 px-4 whitespace-nowrap">
                  <div className="font-bold text-slate-200">
                    Đề {idx + 1}: {a.examCode}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[160px]">{a.title}</div>
                </th>
              ))}
              <th className="py-3 px-4 whitespace-nowrap">Hoàn Thành</th>
              <th className="py-3 px-4 whitespace-nowrap">Điểm TB</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
            {students.length === 0 ? (
              <tr>
                <td
                  colSpan={4 + (gradebook.assignments?.length || 0)}
                  className="py-8 px-4 text-center text-slate-400"
                >
                  Chưa có dữ liệu điểm số của học sinh trong lớp này.
                </td>
              </tr>
            ) : (
              students.map((st) => (
                <tr key={st.studentId} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-black text-amber-400 whitespace-nowrap">#{st.rank}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-bold text-white">{st.fullName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                  </td>
                  {st.assignmentGrades.map((ag) => (
                    <td key={ag.assignmentId} className="py-3 px-4 whitespace-nowrap">
                      {ag.submitted ? (
                        <div>
                          <span className="font-black text-[#00F5D4] text-sm whitespace-nowrap">
                            {ag.totalScore?.toFixed(2)} đ
                          </span>
                          <span className="block text-[10px] text-slate-400 whitespace-nowrap">
                            P1: {ag.part1Score} | P2: {ag.part2Score} | P3: {ag.part3Score}
                          </span>
                          {ag.isLate && (
                            <span className="text-[10px] text-amber-400 font-semibold whitespace-nowrap">
                              (Nộp muộn)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 italic whitespace-nowrap">Chưa nộp</span>
                      )}
                    </td>
                  ))}
                  <td className="py-3 px-4 text-slate-300 font-semibold whitespace-nowrap">
                    {st.completedAssignments}/{st.totalAssignments} ({st.completionRate}%)
                  </td>
                  <td className="py-3 px-4 font-black text-base text-white whitespace-nowrap">
                    {st.averageScore.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
