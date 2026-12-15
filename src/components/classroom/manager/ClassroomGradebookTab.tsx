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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-subtle/70 border border-line">
          <div className="text-xs font-medium text-ink-secondary">Sĩ số lớp học</div>
          <div className="font-display text-xl font-bold text-ink mt-1 tabular-nums">
            {gradebook.approvedMembersCount} chính thức
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-subtle/70 border border-line">
          <div className="text-xs font-medium text-ink-secondary">Điểm trung bình lớp</div>
          <div className="font-display text-xl font-bold text-accent-ink mt-1 tabular-nums">
            {gradebook.classAverageScore.toFixed(2)}{" "}
            <span className="text-sm font-sans font-medium text-ink-muted">/ 10</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-subtle/70 border border-line">
          <div className="text-xs font-medium text-ink-secondary">Điểm TB cao nhất</div>
          <div className="font-display text-xl font-bold text-success-ink mt-1 tabular-nums">
            {gradebook.highestStudentAverage.toFixed(2)}{" "}
            <span className="text-sm font-sans font-medium text-ink-muted">/ 10</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-subtle/70 border border-line">
          <div className="text-xs font-medium text-ink-secondary">Tỷ lệ hoàn thành bài giao</div>
          <div className="font-display text-xl font-bold text-ink mt-1 tabular-nums">
            {gradebook.overallCompletionRate}%
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-left border-collapse text-sm">
          <thead>
            <tr className="bg-subtle text-ink-secondary border-b border-line text-xs font-semibold">
              <th className="py-3 px-4 whitespace-nowrap sticky left-0 bg-subtle z-10">Hạng</th>
              <th className="py-3 px-4 whitespace-nowrap">Học sinh</th>
              {gradebook.assignments.map((a, idx) => (
                <th key={a.id} className="py-3 px-4 whitespace-nowrap">
                  <div className="font-semibold text-ink tabular-nums">
                    Đề {idx + 1}: <span className="font-code text-accent-ink">{a.examCode}</span>
                  </div>
                  <div className="text-[11px] font-normal text-ink-muted truncate max-w-[160px]">
                    {a.title}
                  </div>
                </th>
              ))}
              <th className="py-3 px-4 whitespace-nowrap text-right">Hoàn thành</th>
              <th className="py-3 px-4 whitespace-nowrap text-right">Điểm TB</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {students.length === 0 ? (
              <tr>
                <td
                  colSpan={4 + (gradebook.assignments?.length || 0)}
                  className="py-10 px-4 text-center text-ink-secondary text-sm"
                >
                  Chưa có dữ liệu điểm số của học sinh trong lớp này.
                </td>
              </tr>
            ) : (
              students.map((st) => (
                <tr key={st.studentId} className="hover:bg-subtle/60 transition-colors">
                  <td className="py-3 px-4 font-display font-bold text-warning-ink whitespace-nowrap tabular-nums sticky left-0 bg-surface">
                    #{st.rank}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-ink">{st.fullName}</div>
                    <div className="text-xs text-ink-muted">{st.email}</div>
                  </td>
                  {st.assignmentGrades.map((ag) => (
                    <td key={ag.assignmentId} className="py-3 px-4 whitespace-nowrap tabular-nums">
                      {ag.submitted ? (
                        <div>
                          <span className="font-semibold text-accent-ink text-sm whitespace-nowrap">
                            {ag.totalScore?.toFixed(2)} đ
                          </span>
                          <span className="block text-[11px] text-ink-muted whitespace-nowrap">
                            P1: {ag.part1Score} | P2: {ag.part2Score} | P3: {ag.part3Score}
                          </span>
                          {ag.isLate && (
                            <span className="text-[11px] text-warning-ink font-medium whitespace-nowrap">
                              (Nộp muộn)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-ink-muted text-xs italic whitespace-nowrap">
                          Chưa nộp
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="py-3 px-4 text-right text-ink-secondary text-xs font-medium whitespace-nowrap tabular-nums">
                    {st.completedAssignments}/{st.totalAssignments} ({st.completionRate}%)
                  </td>
                  <td className="py-3 px-4 text-right font-display font-bold text-base text-ink whitespace-nowrap tabular-nums">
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
