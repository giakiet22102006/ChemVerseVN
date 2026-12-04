"use client";

import React from "react";
import { Download, FileSpreadsheet, Flame } from "lucide-react";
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
    <div className="space-y-6 animate-in fade-in duration-150 min-w-0">
      {/* Top Gradebook Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Sĩ số hoàn thành</div>
          <div className="text-xl font-black text-white mt-1">
            {gradebook.approvedMembersCount} học sinh
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Điểm trung bình lớp</div>
          <div className="text-xl font-black text-[#00F5D4] mt-1">
            {gradebook.classAverageScore.toFixed(2)} / 10
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Điểm cao nhất lớp</div>
          <div className="text-xl font-black text-amber-400 mt-1">
            {gradebook.highestStudentAverage.toFixed(2)} / 10
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="text-xs text-slate-400">Tỷ lệ nộp đề giao</div>
          <div className="text-xl font-black text-purple-300 mt-1">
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
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 shrink-0 text-[#00F5D4]" />
            Bảng Điểm Tổng Hợp Toàn Bộ Đề Kiểm Tra Trong Lớp
          </h3>
          <button
            type="button"
            onClick={onDownloadCsv}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Xuất File CSV (Excel)</span>
          </button>
        </div>

        <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-slate-800">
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
                    <div className="text-[10px] text-slate-400 truncate max-w-[150px]">
                      {a.title}
                    </div>
                  </th>
                ))}
                <th className="py-3 px-4 whitespace-nowrap">Đã Nộp</th>
                <th className="py-3 px-4 whitespace-nowrap">Điểm TB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
              {!gradebook.students || gradebook.students.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + (gradebook.assignments?.length || 0)}
                    className="py-8 px-4 text-center text-slate-400"
                  >
                    Chưa có dữ liệu điểm số của học sinh trong lớp này.
                  </td>
                </tr>
              ) : (
                gradebook.students.map((st) => (
                  <tr
                    key={st.studentId}
                    className="hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3.5 px-4 font-black text-amber-400 whitespace-nowrap">
                      #{st.rank}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-white">{st.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {st.email}
                      </div>
                    </td>
                    {st.assignmentGrades.map((ag) => (
                      <td
                        key={ag.assignmentId}
                        className="py-3.5 px-4 whitespace-nowrap"
                      >
                        {ag.submitted ? (
                          <div>
                            <span className="font-black text-[#00F5D4] text-sm whitespace-nowrap">
                              {ag.totalScore?.toFixed(2)} đ
                            </span>
                            <span className="block text-[10px] text-slate-400 whitespace-nowrap">
                              P1: {ag.part1Score} | P2: {ag.part2Score} | P3:{" "}
                              {ag.part3Score}
                            </span>
                            {ag.isLate && (
                              <span className="text-[10px] text-amber-400 font-semibold whitespace-nowrap">
                                (Nộp muộn)
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500 italic whitespace-nowrap">
                            Chưa nộp
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="py-3.5 px-4 text-slate-300 font-semibold whitespace-nowrap">
                      {st.completedAssignments}/{st.totalAssignments} (
                      {st.completionRate}%)
                    </td>
                    <td className="py-3.5 px-4 font-black text-sm text-white whitespace-nowrap">
                      {st.averageScore.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PHÂN TÍCH LỖ HỔNG KIẾN THỨC CỦA LỚP */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-[#FF2A85]/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#FF2A85]" />
              Phân Tích Lỗ Hổng Kiến Thức &amp; Bẫy Lý Thuyết Của Lớp Này
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Thống kê tự động các câu hỏi và mệnh đề Đúng/Sai mà học sinh trong lớp làm sai nhiều nhất
            </p>
          </div>
          <span className="text-xs font-mono text-purple-300">
            {misconceptions.length} bẫy lý thuyết trọng tâm
          </span>
        </div>

        {misconceptions.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có đủ dữ liệu bài nộp để tổng hợp bẫy sai của lớp.
          </div>
        ) : (
          <div className="space-y-3">
            {misconceptions.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2 hover:border-[#FF2A85]/50 transition"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#FF2A85]/20 text-[#FF2A85] text-[10px] font-bold">
                      TỶ LỆ SAI: {item.errorRate}% ({item.wrongCount}/
                      {item.totalAttempts} học sinh)
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      [{item.examCode}] Câu {item.questionNumber}
                      {item.subKey ? ` (Mệnh đề ${item.subKey})` : ""}
                    </span>
                  </div>

                  <span className="text-[11px] font-semibold text-purple-300">
                    {item.misconceptionCategory}
                  </span>
                </div>

                {item.statementText ? (
                  <div className="text-xs text-slate-200">
                    <strong className="text-slate-400">Mệnh đề: </strong>
                    <ChemFormula content={item.statementText} />
                    <span className="ml-2 font-bold text-xs">
                      (Đáp án chuẩn: {item.isTrue ? "ĐÚNG" : "SAI"})
                    </span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-200 line-clamp-2">
                    <ChemFormula content={item.stem || ""} />
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-300/90 leading-relaxed">
                  ⚠️ <strong>Phân tích bẫy sai &amp; Hướng dẫn sư phạm: </strong>
                  {item.trapExplanation}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
