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
    <section className="bg-surface rounded-3xl p-6 sm:p-8 border border-success/35 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-success-soft text-success-ink border border-success/25">
            <Award className="w-3.5 h-3.5 shrink-0" />
            Kết quả chấm điểm chuẩn Bộ GD&amp;ĐT
          </span>
          <h2 className="font-display text-2xl font-bold text-ink tabular-nums">
            Tổng điểm:{" "}
            <span className="text-accent-ink">{gradingResult.totalScore.toFixed(2)}</span> /{" "}
            {totalMaxScore.toFixed(2)} điểm
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
          {part1Count > 0 && (
            <div className="p-3.5 rounded-2xl bg-subtle border border-line text-center min-w-[116px]">
              <div className="text-ink-muted text-[11px] font-medium">Phần I (MCQ)</div>
              <div className="font-display text-sm font-bold text-accent-ink mt-0.5">
                {gradingResult.part1Score.toFixed(2)} / {part1MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[11px] text-ink-secondary">
                {gradingResult.correctCountPart1}/{part1Count} câu
              </div>
            </div>
          )}
          {part2Count > 0 && (
            <div className="p-3.5 rounded-2xl bg-subtle border border-line text-center min-w-[116px]">
              <div className="text-ink-muted text-[11px] font-medium">Phần II (Đúng/Sai)</div>
              <div className="font-display text-sm font-bold text-phenol-ink mt-0.5">
                {gradingResult.part2Score.toFixed(2)} / {part2MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[11px] text-ink-secondary">
                {gradingResult.correctStatementsPart2}/{part2TotalStatements} ý
              </div>
            </div>
          )}
          {part3Count > 0 && (
            <div className="p-3.5 rounded-2xl bg-subtle border border-line text-center min-w-[116px]">
              <div className="text-ink-muted text-[11px] font-medium">Phần III (Điền số)</div>
              <div className="font-display text-sm font-bold text-warning-ink mt-0.5">
                {gradingResult.part3Score.toFixed(2)} / {part3MaxScore.toFixed(2)}đ
              </div>
              <div className="text-[11px] text-ink-secondary">
                {gradingResult.correctCountPart3}/{part3Count} câu
              </div>
            </div>
          )}
        </div>
      </div>

      {!answersHidden && gradingResult.trapsDetected.length > 0 && (
        <div className="p-5 rounded-2xl bg-phenol-soft border border-phenol/30 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-phenol-ink">
            <ShieldAlert className="w-5 h-5 text-phenol shrink-0" />
            <span className="tabular-nums">
              Phát hiện {gradingResult.trapsDetected.length} bẫy mệnh đề Đúng/Sai đã mắc phải
            </span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Đề thi chuẩn 2025 thường gài bẫy ở các từ khóa tuyệt đối hóa hoặc trạng thái vật lý/môi
            trường. Dưới đây là các vị trí cần lưu ý trong bài làm của em:
          </p>

          <div className="space-y-2.5 pt-1">
            {gradingResult.trapsDetected.map((trap, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-surface border border-phenol/25 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
                  <span className="font-semibold text-phenol-ink">
                    Câu {trap.questionNumber} — Mệnh đề {trap.subKey})
                  </span>
                  <span className="text-ink-secondary">
                    Em chọn:{" "}
                    <strong
                      className={
                        trap.userChose === null || trap.userChose === undefined
                          ? "text-warning-ink"
                          : trap.userChose
                          ? "text-success-ink"
                          : "text-phenol-ink"
                      }
                    >
                      {trap.userChose === null || trap.userChose === undefined
                        ? "Chưa chọn"
                        : trap.userChose
                        ? "Đúng"
                        : "Sai"}
                    </strong>{" "}
                    • Đáp án chuẩn:{" "}
                    <strong className={trap.correctValue ? "text-success-ink" : "text-phenol-ink"}>
                      {trap.correctValue ? "Đúng" : "Sai"}
                    </strong>
                  </span>
                </div>

                <div className="text-sm text-ink italic">
                  <ChemFormula content={trap.statementText} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs text-warning-ink font-semibold">Từ khóa bẫy:</span>
                  {trap.detectedKeywords.map((kw, kIdx) => (
                    <span
                      key={kIdx}
                      className="px-2 py-0.5 rounded-full bg-phenol-soft border border-phenol/30 text-phenol-ink text-xs font-semibold"
                    >
                      {kw}
                    </span>
                  ))}
                </div>

                <div className="text-xs text-ink-secondary bg-subtle p-3 rounded-lg border border-line leading-relaxed">
                  <strong className="text-ink font-semibold mr-1">Phân tích chi tiết:</strong>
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
