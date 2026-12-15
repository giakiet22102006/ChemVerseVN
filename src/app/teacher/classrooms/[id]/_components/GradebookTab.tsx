"use client";

import React from "react";
import { AlertTriangle, Download, FileSpreadsheet, Flame } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type {
  ClassroomAiMessage,
  ClassroomMisconception,
  GradebookData,
} from "../_types";
import { ClassroomAiPanel } from "./ClassroomAiPanel";

interface GradebookTabProps {
  classroomName?: string;
  gradebook: GradebookData;
  misconceptions: ClassroomMisconception[];
  onDownloadCsv: () => void;
  aiOpen: boolean;
  onToggleAiOpen: () => void;
  aiMessages: ClassroomAiMessage[];
  aiInput: string;
  onAiInputChange: (value: string) => void;
  aiLoading: boolean;
  aiHistoryLoading: boolean;
  aiError: string | null;
  onSendAi: (promptText?: string) => void;
  onResetAi: () => void;
}

export function GradebookTab({
  classroomName,
  gradebook,
  misconceptions,
  onDownloadCsv,
  aiOpen,
  onToggleAiOpen,
  aiMessages,
  aiInput,
  onAiInputChange,
  aiLoading,
  aiHistoryLoading,
  aiError,
  onSendAi,
  onResetAi,
}: GradebookTabProps) {
  return (
    <div className="space-y-6 animate-panel-in min-w-0">
      {/* Top Gradebook Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="surface-card p-4">
          <div className="text-xs text-ink-secondary">Sĩ số hoàn thành</div>
          <div className="font-display text-xl font-bold text-ink tabular-nums mt-1">
            {gradebook.approvedMembersCount} học sinh
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-ink-secondary">Điểm trung bình lớp</div>
          <div className="font-display text-xl font-bold text-accent-ink tabular-nums mt-1">
            {gradebook.classAverageScore.toFixed(2)} / 10
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-ink-secondary">Điểm cao nhất lớp</div>
          <div className="font-display text-xl font-bold text-sodium-ink tabular-nums mt-1">
            {gradebook.highestStudentAverage.toFixed(2)} / 10
          </div>
        </div>
        <div className="surface-card p-4">
          <div className="text-xs text-ink-secondary">Tỷ lệ nộp đề giao</div>
          <div className="font-display text-xl font-bold text-copper-ink tabular-nums mt-1">
            {gradebook.overallCompletionRate}%
          </div>
        </div>
      </div>

      {/* AI CỐ VẤN LỚP HỌC PANEL */}
      <ClassroomAiPanel
        classroomName={classroomName}
        open={aiOpen}
        onToggleOpen={onToggleAiOpen}
        messages={aiMessages}
        input={aiInput}
        onInputChange={onAiInputChange}
        loading={aiLoading}
        historyLoading={aiHistoryLoading}
        error={aiError}
        onSend={onSendAi}
        onReset={onResetAi}
      />

      {/* BẢNG ĐIỂM CHI TIẾT TỪNG HỌC SINH */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 shrink-0 text-accent" />
            <span>Bảng điểm tổng hợp đề kiểm tra trong lớp</span>
          </h3>
          <button
            type="button"
            onClick={onDownloadCsv}
            className="btn-secondary text-sm shrink-0"
          >
            <Download className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Xuất file CSV (Excel)</span>
          </button>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse text-sm">
              <thead>
                <tr className="bg-subtle text-ink-secondary border-b border-line text-xs">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Hạng
                  </th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Học sinh
                  </th>
                  {gradebook.assignments.map((a, idx) => (
                    <th key={a.id} className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-ink tabular-nums">
                        Đề {idx + 1}:{" "}
                        <span className="font-code">{a.examCode}</span>
                      </div>
                      <div className="text-xs font-normal text-ink-muted truncate max-w-[160px]">
                        {a.title}
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Đã nộp
                  </th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">
                    Điểm TB
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-surface">
                {!gradebook.students || gradebook.students.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4 + (gradebook.assignments?.length || 0)}
                      className="py-10 px-4 text-center text-ink-muted"
                    >
                      Chưa có dữ liệu điểm số của học sinh trong lớp này.
                    </td>
                  </tr>
                ) : (
                  gradebook.students.map((st) => (
                    <tr
                      key={st.studentId}
                      className="hover:bg-subtle/60 transition-colors"
                    >
                      <td
                        className={`py-3.5 px-4 font-bold tabular-nums whitespace-nowrap ${
                          st.rank <= 3 ? "text-sodium-ink" : "text-ink-muted"
                        }`}
                      >
                        #{st.rank}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-ink">
                          {st.fullName}
                        </div>
                        <div className="text-xs text-ink-muted">{st.email}</div>
                      </td>
                      {st.assignmentGrades.map((ag) => (
                        <td
                          key={ag.assignmentId}
                          className="py-3.5 px-4 whitespace-nowrap"
                        >
                          {ag.submitted ? (
                            <div>
                              <span className="font-bold text-accent-ink text-sm tabular-nums whitespace-nowrap">
                                {ag.totalScore?.toFixed(2)} đ
                              </span>
                              <span className="block text-xs text-ink-muted tabular-nums whitespace-nowrap">
                                P1: {ag.part1Score} · P2: {ag.part2Score} · P3:{" "}
                                {ag.part3Score}
                              </span>
                              {ag.isLate && (
                                <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-warning-soft text-warning-ink border border-warning/30 text-xs font-medium whitespace-nowrap">
                                  Nộp muộn
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-ink-muted italic whitespace-nowrap">
                              Chưa nộp
                            </span>
                          )}
                        </td>
                      ))}
                      <td className="py-3.5 px-4 text-ink-secondary font-medium tabular-nums whitespace-nowrap">
                        {st.completedAssignments}/{st.totalAssignments} (
                        {st.completionRate}%)
                      </td>
                      <td className="py-3.5 px-4 font-display font-bold text-base text-ink tabular-nums whitespace-nowrap">
                        {st.averageScore.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* PHÂN TÍCH LỖ HỔNG KIẾN THỨC CỦA LỚP */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <Flame className="w-5 h-5 text-phenol shrink-0" />
              <span>Phân tích lỗ hổng kiến thức &amp; bẫy lý thuyết</span>
            </h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              Thống kê tự động các câu hỏi và mệnh đề Đúng/Sai mà học sinh trong
              lớp làm sai nhiều nhất
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-subtle text-ink-secondary text-xs font-medium tabular-nums">
            {misconceptions.length} bẫy lý thuyết trọng tâm
          </span>
        </div>

        {misconceptions.length === 0 ? (
          <div className="p-8 rounded-xl bg-subtle text-center text-sm text-ink-muted">
            Chưa có đủ dữ liệu bài nộp để tổng hợp bẫy sai của lớp.
          </div>
        ) : (
          <div className="space-y-3">
            {misconceptions.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-canvas border border-line space-y-2.5 hover:border-phenol/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-phenol-soft text-phenol-ink border border-phenol/30 text-xs font-semibold tabular-nums">
                      Tỷ lệ sai: {item.errorRate}% ({item.wrongCount}/
                      {item.totalAttempts} học sinh)
                    </span>
                    <span className="text-xs text-ink-secondary tabular-nums">
                      <span className="font-code font-medium">
                        [{item.examCode}]
                      </span>{" "}
                      Câu {item.questionNumber}
                      {item.subKey ? ` (Mệnh đề ${item.subKey})` : ""}
                    </span>
                  </div>

                  <span className="px-2 py-0.5 rounded-md bg-subtle text-ink-secondary text-xs font-medium">
                    {item.misconceptionCategory}
                  </span>
                </div>

                {item.statementText ? (
                  <div className="text-sm text-ink leading-relaxed">
                    <strong className="font-semibold text-ink-secondary">
                      Mệnh đề:{" "}
                    </strong>
                    <ChemFormula content={item.statementText} />
                    <span
                      className={`ml-2 font-semibold text-xs ${
                        item.isTrue ? "text-success-ink" : "text-phenol-ink"
                      }`}
                    >
                      (Đáp án chuẩn: {item.isTrue ? "Đúng" : "Sai"})
                    </span>
                  </div>
                ) : (
                  <div className="text-sm text-ink leading-relaxed line-clamp-2">
                    <ChemFormula content={item.stem || ""} />
                  </div>
                )}

                <div className="p-3 rounded-xl bg-warning-soft border border-warning/30 text-xs text-warning-ink leading-relaxed flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold">
                      Phân tích bẫy sai &amp; hướng dẫn sư phạm:{" "}
                    </strong>
                    {item.trapExplanation}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
