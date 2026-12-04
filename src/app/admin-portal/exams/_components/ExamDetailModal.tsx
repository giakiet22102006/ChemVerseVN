"use client";

import React from "react";
import Link from "next/link";
import { Edit, X } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { COGNITIVE_LEVEL_LABELS, ExamDetailData } from "./types";

interface ExamDetailModalProps {
  examDetail: ExamDetailData | null;
  detailLoading: boolean;
  detailSubTab: "QUESTIONS" | "SUBMISSIONS";
  setDetailSubTab: (tab: "QUESTIONS" | "SUBMISSIONS") => void;
  onTogglePublish: (examId: string, currentStatus: boolean, questionCount?: number) => void;
  onClose: () => void;
}

export function ExamDetailModal({
  examDetail,
  detailLoading,
  detailSubTab,
  setDetailSubTab,
  onTogglePublish,
  onClose,
}: ExamDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-4xl w-full max-h-[90dvh] bg-[#0D1322] border border-slate-700 rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40 whitespace-nowrap">
                {examDetail?.exam.code}
              </span>
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                Khối {examDetail?.exam.grade} • {examDetail?.exam.durationMinutes} phút
              </span>
            </div>
            <h3 className="text-lg font-black text-white mt-1">
              {examDetail?.exam.title || "Chi tiết đề thi"}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {examDetail && (
              <Link
                href={`/teacher/questions?examId=${examDetail.exam.id}`}
                className="px-3 py-1.5 rounded-xl bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/40 text-purple-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Edit className="w-3.5 h-3.5 shrink-0" />
                <span>Biên tập câu hỏi</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() =>
                examDetail &&
                onTogglePublish(
                  examDetail.exam.id,
                  examDetail.exam.isPublished,
                  examDetail.exam.questions.length
                )
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono shrink-0 whitespace-nowrap cursor-pointer transition ${
                examDetail?.exam.isPublished
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
              }`}
            >
              {examDetail?.exam.isPublished ? "ĐÃ PHÊ DUYỆT" : "CHỜ KIỂM DUYỆT"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-6 py-2.5 border-b border-slate-800 bg-[#090E1A] text-xs font-bold">
          <button
            type="button"
            onClick={() => setDetailSubTab("QUESTIONS")}
            className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${
              detailSubTab === "QUESTIONS"
                ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Cấu Trúc 3 Phần Đề Thi ({examDetail?.exam.questions.length || 0} câu)
          </button>

          <button
            type="button"
            onClick={() => setDetailSubTab("SUBMISSIONS")}
            className={`px-3.5 py-1.5 rounded-xl transition whitespace-nowrap ${
              detailSubTab === "SUBMISSIONS"
                ? "bg-slate-800 text-[#00F5D4] border border-slate-700"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Danh Sách Bài Nộp Của Học Sinh ({examDetail?.exam.submissions.length || 0})
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {detailLoading ? (
            <div className="py-16 text-center text-slate-400 font-mono text-xs">
              Đang tải dữ liệu câu hỏi và bài làm...
            </div>
          ) : detailSubTab === "QUESTIONS" ? (
            <div className="space-y-6">
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>
                  🎯 Cấu trúc đề chuẩn 2025: Phần I (18 câu trắc nghiệm), Phần II (4 câu Đúng/Sai lũy tiến), Phần III (6 câu trả lời ngắn).
                </span>
                <span className="text-[#00F5D4] font-bold shrink-0 whitespace-nowrap">
                  Thang điểm 10.0
                </span>
              </div>

              {examDetail?.exam.questions.map((q) => {
                const options: Record<string, string> | null = q.optionsJson
                  ? JSON.parse(q.optionsJson)
                  : null;
                const statements: Array<{ key: string; text: string; isTrue: boolean }> | null =
                  q.statementsJson ? JSON.parse(q.statementsJson) : null;

                return (
                  <div
                    key={q.id}
                    className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold text-[#00F5D4]">
                        CÂU {q.orderIndex} — PHẦN {q.partNumber} ({q.type})
                      </span>
                      <span className="text-slate-400 whitespace-nowrap">
                        {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                      </span>
                    </div>

                    <div className="text-slate-200 text-sm leading-relaxed font-sans">
                      <ChemFormula content={q.stem} />
                    </div>

                    {options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono">
                        {Object.entries(options).map(([optKey, optText]) => (
                          <div
                            key={optKey}
                            className={`p-2.5 rounded-xl border flex items-baseline gap-2 ${
                              q.correctOption === optKey
                                ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold"
                                : "bg-slate-900 border-slate-800 text-slate-300"
                            }`}
                          >
                            <span className="font-bold shrink-0">{optKey}.</span>
                            <div className="min-w-0 flex-1">
                              <ChemFormula content={String(optText)} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {statements && (
                      <div className="space-y-1.5 pt-1 font-mono">
                        {statements.map((st) => (
                          <div
                            key={st.key}
                            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <strong className="text-slate-400 mr-2">{st.key})</strong>
                              <ChemFormula content={st.text} />
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 whitespace-nowrap ${
                                st.isTrue
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {st.isTrue ? "ĐÚNG" : "SAI"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {q.shortAnswerValue !== null && (
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs flex flex-wrap items-center gap-3">
                        <span className="text-slate-400">Đáp án chuẩn:</span>
                        <span className="font-bold text-[#F59E0B] text-sm whitespace-nowrap">
                          {q.shortAnswerValue} {q.shortAnswerUnit || ""}
                        </span>
                        <span className="text-slate-500 text-[11px] whitespace-nowrap">
                          (Dung sai: ±{q.shortAnswerTolerance})
                        </span>
                      </div>
                    )}

                    {q.explanation && (
                      <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                        <strong className="text-slate-300">Lời giải chi tiết: </strong>
                        <ChemFormula content={q.explanation} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {examDetail?.exam.submissions.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-12 font-mono">
                  Chưa có học sinh nào nộp bài cho đề thi này.
                </p>
              ) : (
                <div className="rounded-2xl border border-slate-800 overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs font-mono">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 whitespace-nowrap">Học sinh</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Khối</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần I</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần II</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Điểm Phần III</th>
                        <th className="py-2.5 px-3 font-bold text-white whitespace-nowrap">
                          Tổng Điểm
                        </th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Thời gian nộp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-sans">
                      {examDetail?.exam.submissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-900/40">
                          <td className="py-3 px-3">
                            <div className="font-bold text-white text-[12px]">
                              {sub.user.fullName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {sub.user.email}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">
                            Khối {sub.user.grade}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                            {sub.part1Score} / 4.5
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                            {sub.part2Score} / 4.0
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                            {sub.part3Score} / 1.5
                          </td>
                          <td className="py-3 px-3 font-mono text-sm font-black text-[#00F5D4] whitespace-nowrap">
                            {sub.totalScore} đ
                          </td>
                          <td className="py-3 px-3 text-right text-[11px] text-slate-400 font-mono whitespace-nowrap">
                            {new Date(sub.submittedAt).toLocaleString("vi-VN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
