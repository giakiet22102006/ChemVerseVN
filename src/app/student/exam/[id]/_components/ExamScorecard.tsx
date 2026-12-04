"use client";

import React from "react";
import { Award, ShieldAlert } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { type FullGradingResult } from "@/lib/exam-grading";

interface ExamScorecardProps {
  gradingResult: FullGradingResult;
  answersHidden: boolean;
  totalMaxScore: number;
  part1Count: number;
  part2Count: number;
  part3Count: number;
  part1MaxScore: number;
  part2MaxScore: number;
  part3MaxScore: number;
  part2TotalStatements: number;
}

export function ExamScorecard({
  gradingResult,
  answersHidden,
  totalMaxScore,
  part1Count,
  part2Count,
  part3Count,
  part1MaxScore,
  part2MaxScore,
  part3MaxScore,
  part2TotalStatements,
}: ExamScorecardProps) {
  return (
    <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-emerald-500/40 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
            <Award className="w-3.5 h-3.5" />
            KẾT QUẢ CHẤM ĐIỂM CHUẨN BỘ GIÁO DỤC &amp; ĐÀO TẠO
          </span>
          <h2 className="text-2xl font-black text-white">
            Tổng điểm: <span className="text-[#00F5D4]">{gradingResult.totalScore.toFixed(2)}</span>{" "}
            / {totalMaxScore.toFixed(2)} điểm
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {part1Count > 0 && (
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
              <div className="text-slate-400 text-[10px]">Phần I (MCQ)</div>
              <div className="text-sm font-bold text-[#00F5D4]">
                {gradingResult.part1Score.toFixed(2)} / {part1MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[10px] text-slate-500">
                {gradingResult.correctCountPart1}/{part1Count} câu
              </div>
            </div>
          )}
          {part2Count > 0 && (
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
              <div className="text-slate-400 text-[10px]">Phần II (Đúng/Sai)</div>
              <div className="text-sm font-bold text-[#FF2A85]">
                {gradingResult.part2Score.toFixed(2)} / {part2MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[10px] text-slate-500">
                {gradingResult.correctStatementsPart2}/{part2TotalStatements} ý
              </div>
            </div>
          )}
          {part3Count > 0 && (
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center min-w-[100px]">
              <div className="text-slate-400 text-[10px]">Phần III (Điền số)</div>
              <div className="text-sm font-bold text-[#F59E0B]">
                {gradingResult.part3Score.toFixed(2)} / {part3MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[10px] text-slate-500">
                {gradingResult.correctCountPart3}/{part3Count} câu
              </div>
            </div>
          )}
        </div>
      </div>

      {!answersHidden && gradingResult.trapsDetected.length > 0 && (
        <div className="p-5 rounded-2xl bg-rose-950/30 border border-[#FF2A85]/50 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#FF2A85]">
            <ShieldAlert className="w-5 h-5 text-[#FF2A85]" />
            <span>
              AI Trap Detector — Cảnh Báo {gradingResult.trapsDetected.length} Bẫy Mệnh Đề Đúng/Sai
              Vừa Mắc Phải:
            </span>
          </div>
          <p className="text-xs text-rose-200/90 leading-relaxed">
            Đề thi chuẩn 2025 thường gài bẫy ở các từ khóa tuyệt đối hóa hoặc trạng thái vật lý/môi
            trường. Dưới đây là các vị trí bẫy tinh vi trong bài làm của em:
          </p>

          <div className="space-y-2.5 pt-1">
            {gradingResult.trapsDetected.map((trap, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/80 border border-rose-900/50 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono">
                  <span className="font-bold text-[#FF2A85]">
                    [Câu {trap.questionNumber} — Mệnh đề {trap.subKey})]
                  </span>
                  <span className="text-slate-400">
                    Em chọn:{" "}
                    <strong
                      className={
                        trap.userChose === null || trap.userChose === undefined
                          ? "text-amber-400"
                          : trap.userChose
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }
                    >
                      {trap.userChose === null || trap.userChose === undefined
                        ? "CHƯA CHỌN"
                        : trap.userChose
                        ? "ĐÚNG"
                        : "SAI"}
                    </strong>{" "}
                    • Đáp án chuẩn:{" "}
                    <strong className={trap.correctValue ? "text-emerald-400" : "text-rose-400"}>
                      {trap.correctValue ? "ĐÚNG" : "SAI"}
                    </strong>
                  </span>
                </div>

                <div className="text-slate-200 italic">
                  <ChemFormula content={trap.statementText} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-amber-400 font-mono font-bold">
                    Từ khóa bẫy:
                  </span>
                  {trap.detectedKeywords.map((kw, kIdx) => (
                    <span
                      key={kIdx}
                      className="px-2 py-0.5 rounded-full bg-[#FF2A85]/20 border border-[#FF2A85]/40 text-[#FF2A85] text-[10px] font-mono font-bold"
                    >
                      {kw}
                    </span>
                  ))}
                </div>

                <div className="text-[11px] text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <strong className="mr-1">AI Socratic phân tích:</strong>
                  <ChemFormula content={trap.trapExplanation || ""} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
