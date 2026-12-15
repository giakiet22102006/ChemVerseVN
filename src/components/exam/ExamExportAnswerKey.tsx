"use client";

import React from "react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  getPart1Key,
  getPart3Key,
  type QuestionForExport,
} from "./exam-export-utils";

interface ExamExportAnswerKeyProps {
  questions: QuestionForExport[];
  part1Questions: QuestionForExport[];
  part2Questions: QuestionForExport[];
  part3Questions: QuestionForExport[];
  p1Range: string;
  p2Range: string;
  p3Range: string;
}

function formatKeySummary(q: QuestionForExport): string {
  const isPart1 =
    q.type === "MULTIPLE_CHOICE" || q.type === "SINGLE_CHOICE" || q.partNumber === 1;
  if (isPart1) {
    return `Đáp án ${getPart1Key(q) ?? "-"}`;
  }

  const isPart2 =
    q.type === "TRUE_FALSE_GROUP" || q.type === "TRUE_FALSE" || q.partNumber === 2;
  if (isPart2) {
    const summary =
      q.statements?.map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`).join(" ") || "a-d";
    return `Đúng/Sai (${summary})`;
  }

  const isPart3 = q.type === "SHORT_ANSWER" || q.partNumber === 3;
  if (isPart3) {
    const p3Key = getPart3Key(q);
    return `Đáp số ${p3Key ?? "-"}${q.shortAnswerUnit ? " " + q.shortAnswerUnit : ""}`;
  }

  return "";
}

export function ExamExportAnswerKey({
  questions,
  part1Questions,
  part2Questions,
  part3Questions,
  p1Range,
  p2Range,
  p3Range,
}: ExamExportAnswerKeyProps) {
  return (
    <div className="exam-page-break pt-8 space-y-6">
      <div className="text-center border-b-2 border-black pb-3">
        <h3 className="font-bold text-[14px] uppercase text-emerald-900">
          BẢNG ĐÁP ÁN &amp; HƯỚNG DẪN GIẢI CHI TIẾT
        </h3>
        <div className="text-[11px] italic font-medium">
          (Dành cho Giáo viên &amp; Hội đồng Chấm thi chuẩn Bộ GD&amp;ĐT 2025)
        </div>
      </div>

      {/* Bảng Đáp Án Ma Trận */}
      <div className="space-y-2">
        <h4 className="font-bold text-[12px] uppercase">1. Bảng Đáp Án Trắc Nghiệm:</h4>

        {part1Questions.length > 0 && (
          <div className="text-[11px]">
            <strong>Phần I ({p1Range}):</strong>
            <div className="grid grid-cols-6 sm:grid-cols-9 gap-1 mt-1 text-center font-mono">
              {part1Questions.map((q) => (
                <div key={q.id} className="border border-black p-1">
                  <div className="font-bold bg-gray-100 border-b border-black text-[10px]">
                    {q.orderIndex}
                  </div>
                  <div className="font-bold text-emerald-800 text-[12px]">
                    {getPart1Key(q) || "-"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {part2Questions.length > 0 && (
          <div className="text-[11px] pt-2">
            <strong>Phần II ({p2Range}):</strong>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1 font-mono text-[11px]">
              {part2Questions.map((q) => (
                <div key={q.id} className="border border-black p-1.5">
                  <div className="font-bold text-center border-b border-black pb-0.5">
                    Câu {q.orderIndex}
                  </div>
                  <div className="space-y-0.5 pt-1">
                    {q.statements?.map((s) => (
                      <div key={s.key} className="flex justify-between px-1">
                        <span>{s.key}:</span>
                        <strong className={s.isTrue ? "text-emerald-700" : "text-rose-700"}>
                          {typeof s.isTrue === "boolean" ? (s.isTrue ? "Đ" : "S") : "-"}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {part3Questions.length > 0 && (
          <div className="text-[11px] pt-2">
            <strong>Phần III ({p3Range}):</strong>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 mt-1 text-center font-mono">
              {part3Questions.map((q) => {
                const p3Key = getPart3Key(q);
                return (
                  <div key={q.id} className="border border-black p-1">
                    <div className="font-bold bg-gray-100 border-b border-black text-[10px]">
                      {q.orderIndex}
                    </div>
                    <div className="font-bold text-amber-800 text-[12px]">
                      {p3Key !== null ? p3Key : "-"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Lời Giải Chi Tiết Từng Câu */}
      <div className="space-y-4 pt-4 border-t border-gray-300">
        <h4 className="font-bold text-[12px] uppercase">
          2. Lời Giải Chi Tiết &amp; Phân Tích Phương Pháp Bảo Toàn:
        </h4>

        {questions.map((q) => {
          if (!q.explanation && !q.conservationMethod && !q.commonMisconception) return null;

          return (
            <div
              key={q.id}
              className="exam-question-item border-l-2 border-emerald-600 pl-3 py-1 space-y-1 text-[12px]"
            >
              <div className="font-bold text-emerald-900">
                Câu {q.orderIndex} ({formatKeySummary(q)}):
              </div>

              {q.conservationMethod && (
                <div className="text-[11px] text-purple-900 font-medium">
                  <span className="font-bold">Phương pháp:</span> {q.conservationMethod}
                </div>
              )}

              {q.explanation && (
                <div className="text-gray-800">
                  <ChemFormula content={q.explanation} />
                </div>
              )}

              {q.commonMisconception && (
                <div className="text-[11px] text-amber-900 italic bg-amber-50 p-1.5 rounded">
                  <strong className="not-italic">Bẫy đề thi cần lưu ý:</strong>{" "}
                  {q.commonMisconception}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
