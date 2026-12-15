"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Printer,
  FileDown,
  X,
  GraduationCap,
  Sparkles,
  FileText,
  Lock,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

export interface QuestionForExport {
  id: string;
  partNumber: number;
  orderIndex: number;
  type: string;
  cognitiveLevel?: string;
  stem: string;
  options?: Record<string, string> | null;
  correctOption?: string | null;
  statements?: Array<{
    key: "a" | "b" | "c" | "d";
    text: string;
    isTrue?: boolean;
    trapExplanation?: string;
  }> | null;
  shortAnswerValue?: number | null;
  shortAnswerTolerance?: number | null;
  correctAnswer?: string | null;
  shortAnswerUnit?: string | null;
  explanation?: string;
  conservationMethod?: string | null;
  commonMisconception?: string | null;
}

export interface ExamForExport {
  id: string;
  code: string;
  title: string;
  description?: string;
  durationMinutes: number;
  totalScore: number;
  canViewAnswers?: boolean;
  questions: QuestionForExport[];
}

interface ExamExportModalProps {
  exam: ExamForExport;
  onClose: () => void;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getPart1Key(q: QuestionForExport): string | null {
  return q.correctOption ?? q.correctAnswer ?? null;
}

function getPart3Key(q: QuestionForExport): string | null {
  if (q.shortAnswerValue !== undefined && q.shortAnswerValue !== null) {
    return String(q.shortAnswerValue);
  }
  if (q.correctAnswer !== undefined && q.correctAnswer !== null && q.correctAnswer !== "") {
    return String(q.correctAnswer);
  }
  return null;
}

export function ExamExportModal({ exam, onClose }: ExamExportModalProps) {
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(false);
  const [schoolName, setSchoolName] = useState<string>("SỞ GIÁO DỤC VÀ ĐÀO TẠO");
  const [examName, setExamName] = useState<string>(
    exam.title || "KỲ THI TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG NĂM 2025"
  );

  // Group questions by part
  const part1Questions = useMemo(
    () => exam.questions.filter((q) => q.partNumber === 1),
    [exam.questions]
  );
  const part2Questions = useMemo(
    () => exam.questions.filter((q) => q.partNumber === 2),
    [exam.questions]
  );
  const part3Questions = useMemo(
    () => exam.questions.filter((q) => q.partNumber === 3),
    [exam.questions]
  );

  // Chỉ mở chế độ Bản Giáo Viên (Có Đáp Án) khi dữ liệu câu hỏi thực sự có đáp án hợp lệ
  const hasAnswerKeys = useMemo(() => {
    if (exam.canViewAnswers === false) return false;
    const hasP1Key = part1Questions.some((q) => Boolean(getPart1Key(q)));
    const hasP2Key = part2Questions.some((q) =>
      q.statements?.some((s) => typeof s.isTrue === "boolean")
    );
    const hasP3Key = part3Questions.some((q) => getPart3Key(q) !== null);
    return hasP1Key || hasP2Key || hasP3Key;
  }, [exam.canViewAnswers, part1Questions, part2Questions, part3Questions]);

  useEffect(() => {
    if (!hasAnswerKeys && includeAnswers) {
      setIncludeAnswers(false);
    }
  }, [hasAnswerKeys, includeAnswers]);

  const effectiveIncludeAnswers = includeAnswers && hasAnswerKeys;

  // Handle In A4
  const handlePrint = () => {
    window.print();
  };

  // Handle Export Word (.doc)
  const handleExportWord = () => {
    const printArea = document.getElementById("exam-printable-content");
    if (!printArea) return;

    const safeDocTitle = escapeHtmlText(`${exam.code} - ${exam.title}`);
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${safeDocTitle}</title>
        <style>
          body { font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.35; color: #000; margin: 20mm; }
          table { width: 100%; border-collapse: collapse; margin: 10pt 0; }
          th, td { border: 1px solid #000; padding: 4pt 6pt; text-align: left; }
          .header-table td { border: none; padding: 2pt; }
          .title { font-size: 12pt; font-weight: bold; text-align: center; }
          .part-title { font-weight: bold; font-size: 11pt; margin-top: 14pt; margin-bottom: 6pt; }
          .question { margin-bottom: 8pt; }
          .options { margin-left: 15pt; }
          .opt-col { display: inline-block; width: 48%; }
          .answer-box { border: 1px dashed #000; padding: 4pt 8pt; display: inline-block; font-weight: bold; }
        </style>
      </head>
      <body>
        ${printArea.innerHTML}
      </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", htmlContent], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exam.code}_De_Thi_Chuan_2025.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalCount = exam.questions.length;
  const p1Range =
    part1Questions.length > 0
      ? `từ câu ${part1Questions[0].orderIndex} đến câu ${part1Questions[part1Questions.length - 1].orderIndex}`
      : "";
  const p2Range =
    part2Questions.length > 0
      ? `từ câu ${part2Questions[0].orderIndex} đến câu ${part2Questions[part2Questions.length - 1].orderIndex}`
      : "";
  const p3Range =
    part3Questions.length > 0
      ? `từ câu ${part3Questions[0].orderIndex} đến câu ${part3Questions[part3Questions.length - 1].orderIndex}`
      : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-exam-modal-title"
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="bg-surface max-w-5xl w-full rounded-3xl p-4 sm:p-6 border border-line space-y-5 my-auto max-h-[92vh] flex flex-col text-ink shadow-sm">
        {/* Modal Top Bar (No Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 no-print">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-accent-soft text-accent border border-accent/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="export-exam-modal-title"
                className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2"
              >
                <span>Xuất &amp; in đề thi chuẩn Bộ GD&amp;ĐT 2025</span>
                <span className="px-2 py-0.5 rounded-md text-xs font-code font-semibold bg-accent-soft text-accent-ink border border-accent/20">
                  {exam.code}
                </span>
              </h2>
              <p className="text-xs text-ink-secondary tabular-nums">
                Định dạng chuẩn văn bản thi THPT của Bộ GD&amp;ĐT: {totalCount} câu,{" "}
                {exam.durationMinutes} phút.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-subtle hover:bg-line/70 text-ink-secondary hover:text-ink transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Export Configuration Controls (No Print) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end p-4 rounded-2xl bg-subtle border border-line no-print text-xs">
          <div>
            <label
              htmlFor="export-school-name"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Đơn vị phát hành / Trường
            </label>
            <input
              id="export-school-name"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-ink font-medium focus:border-accent outline-none text-xs transition-colors"
              placeholder="VD: TRƯỜNG THPT CHUYÊN LÊ HỒNG PHONG"
            />
          </div>

          <div>
            <label
              htmlFor="export-exam-name"
              className="block text-xs font-semibold text-ink mb-1.5"
            >
              Tên kỳ thi / Tiêu đề
            </label>
            <input
              id="export-exam-name"
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-ink font-medium focus:border-accent outline-none text-xs transition-colors"
            />
          </div>

          <div className="flex flex-col justify-end">
            <span className="block text-xs font-semibold text-ink mb-1.5">Chế độ bản in</span>
            <div className="h-10 flex items-center gap-1 p-1 rounded-xl bg-surface border border-line-strong">
              <button
                type="button"
                onClick={() => setIncludeAnswers(false)}
                className={`flex-1 h-8 px-2 rounded-lg font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  !effectiveIncludeAnswers
                    ? "bg-accent text-white"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span>Bản học sinh</span>
              </button>
              <button
                type="button"
                disabled={!hasAnswerKeys}
                onClick={() => {
                  if (hasAnswerKeys) setIncludeAnswers(true);
                }}
                title={
                  hasAnswerKeys
                    ? "Hiển thị đáp án & hướng dẫn giải chi tiết"
                    : "Đáp án đang được bảo mật (chưa mở khóa)"
                }
                className={`flex-1 h-8 px-2 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  !hasAnswerKeys
                    ? "text-ink-muted cursor-not-allowed opacity-60"
                    : effectiveIncludeAnswers
                    ? "bg-accent text-white cursor-pointer"
                    : "text-ink-secondary hover:text-ink cursor-pointer"
                }`}
              >
                {hasAnswerKeys ? (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Bản giáo viên</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Preview Container */}
        <div className="flex-1 overflow-y-auto rounded-2xl bg-white text-black p-6 sm:p-10 border border-line-strong selection:bg-accent-soft selection:text-black">
          <div
            id="exam-printable-content"
            className="exam-print-container font-serif text-[13px] leading-relaxed max-w-4xl mx-auto space-y-6"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
          >
            {/* 1. Header Chuẩn Bộ GD&ĐT */}
            <div className="flex items-start justify-between border-b-2 border-black pb-4 text-center">
              <div className="w-[45%] text-center">
                <div className="font-bold text-[12px] uppercase">{schoolName}</div>
                <div className="font-bold text-[12px]">ĐỀ THI CHÍNH THỨC</div>
                <div className="text-[11px] italic mt-0.5">(Đề thi có {totalCount} câu trắc nghiệm)</div>
              </div>

              <div className="w-[52%] text-center">
                <div className="font-bold text-[12px] uppercase">{examName}</div>
                <div className="font-bold text-[12px]">BÀI THI: HÓA HỌC</div>
                <div className="text-[11px] italic mt-0.5">
                  Thời gian làm bài: {exam.durationMinutes} phút, không kể thời gian phát đề
                </div>
              </div>
            </div>

            {/* Mã đề & Thông tin thí sinh */}
            <div className="flex items-center justify-between py-2 text-[12px] border-b border-gray-300">
              <div className="space-y-1">
                <div>Họ, tên thí sinh: .......................................................................................................</div>
                <div>Số báo danh: ..............................................................................................................</div>
              </div>
              <div className="border-2 border-black px-4 py-1.5 font-bold text-center">
                <div className="text-[10px] uppercase">MÃ ĐỀ THI</div>
                <div className="text-[15px] tracking-wider">{exam.code}</div>
              </div>
            </div>

            {/* Cho biết nguyên tử khối tham khảo */}
            <div className="p-2 bg-gray-50 border border-gray-300 text-[11px] italic text-center rounded">
              Cho biết nguyên tử khối: H = 1; C = 12; N = 14; O = 16; Na = 23; Mg = 24; Al = 27; P = 31; S = 32; Cl = 35.5; K = 39; Ca = 40; Fe = 56; Cu = 64; Zn = 65; Br = 80; Ag = 108; Ba = 137.
            </div>

            {/* PHẦN I: TRẮC NGHIỆM 4 PHƯƠNG ÁN */}
            {part1Questions.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="font-bold text-[13px] uppercase bg-gray-100 p-2 border-l-4 border-black">
                  PHẦN I. Thí sinh trả lời {p1Range}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.
                  <span className="font-normal text-[11px] block mt-0.5 normal-case italic">
                    (Mỗi câu trả lời đúng thí sinh được 0,25 điểm)
                  </span>
                </div>

                <div className="space-y-4">
                  {part1Questions.map((q) => {
                    const p1Key = getPart1Key(q);
                    return (
                      <div key={q.id} className="exam-question-item space-y-1.5 pl-1">
                        <div>
                          <strong className="font-bold">Câu {q.orderIndex}: </strong>
                          <ChemFormula content={q.stem} />
                        </div>

                        {q.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 pl-4 mt-1">
                            {["A", "B", "C", "D"].map((optKey) => {
                              const optText = q.options?.[optKey];
                              if (!optText) return null;
                              const isCorrect =
                                effectiveIncludeAnswers &&
                                p1Key?.toUpperCase() === optKey;

                              return (
                                <div
                                  key={optKey}
                                  className={`flex items-baseline gap-1.5 ${
                                    isCorrect ? "font-bold text-emerald-800 underline" : ""
                                  }`}
                                >
                                  <strong className="font-bold shrink-0">{optKey}.</strong>
                                  <div className="min-w-0 flex-1">
                                    <ChemFormula content={optText} />
                                    {isCorrect && (
                                      <span className="text-[10px] font-bold text-emerald-600 no-underline ml-1 whitespace-nowrap">
                                        ✓ (Đáp án)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PHẦN II: TRẮC NGHIỆM ĐÚNG SAI */}
            {part2Questions.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-gray-300">
                <div className="font-bold text-[13px] uppercase bg-gray-100 p-2 border-l-4 border-black">
                  PHẦN II. Thí sinh trả lời {p2Range}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.
                  <span className="font-normal text-[11px] block mt-0.5 normal-case italic">
                    (Điểm tối đa của 01 câu hỏi là 1 điểm: Đúng 1 ý được 0,1đ; đúng 2 ý được 0,25đ; đúng 3 ý được 0,5đ; đúng 4 ý được 1đ)
                  </span>
                </div>

                <div className="space-y-5">
                  {part2Questions.map((q) => (
                    <div key={q.id} className="exam-question-item space-y-2 pl-1">
                      <div>
                        <strong className="font-bold">Câu {q.orderIndex}: </strong>
                        <ChemFormula content={q.stem} />
                      </div>

                      {q.statements && (
                        <div className="pl-4 space-y-1.5">
                          {q.statements.map((stmt) => (
                            <div
                              key={stmt.key}
                              className={`flex items-baseline justify-between gap-3 p-1.5 rounded ${
                                effectiveIncludeAnswers && typeof stmt.isTrue === "boolean"
                                  ? stmt.isTrue
                                    ? "bg-emerald-50 text-emerald-950 font-medium"
                                    : "bg-rose-50 text-rose-950 font-medium"
                                  : ""
                              }`}
                            >
                              <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                                <strong className="font-bold shrink-0">{stmt.key})</strong>
                                <div className="min-w-0 flex-1">
                                  <ChemFormula content={stmt.text} />
                                </div>
                              </div>

                              <div className="shrink-0 text-right font-mono text-[11px]">
                                {effectiveIncludeAnswers && typeof stmt.isTrue === "boolean" ? (
                                  <span
                                    className={`font-bold px-2 py-0.5 rounded border ${
                                      stmt.isTrue
                                        ? "border-emerald-600 text-emerald-700 bg-white"
                                        : "border-rose-600 text-rose-700 bg-white"
                                    }`}
                                  >
                                    {stmt.isTrue ? "ĐÚNG" : "SAI"}
                                  </span>
                                ) : (
                                  <span className="text-gray-400 font-serif italic text-[11px]">
                                    [ ĐÚNG / SAI ]
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PHẦN III: CÂU TRẮC NGHIỆM TRẢ LỜI NGẮN */}
            {part3Questions.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-gray-300">
                <div className="font-bold text-[13px] uppercase bg-gray-100 p-2 border-l-4 border-black">
                  PHẦN III. Thí sinh trả lời {p3Range}.
                  <span className="font-normal text-[11px] block mt-0.5 normal-case italic">
                    (Mỗi câu trả lời đúng thí sinh được 0,25 điểm)
                  </span>
                </div>

                <div className="space-y-4">
                  {part3Questions.map((q) => {
                    const p3Key = getPart3Key(q);
                    return (
                      <div key={q.id} className="exam-question-item space-y-2 pl-1">
                        <div>
                          <strong className="font-bold">Câu {q.orderIndex}: </strong>
                          <ChemFormula content={q.stem} />
                        </div>

                        <div className="pl-4 flex items-center gap-3">
                          <span className="font-bold text-[12px]">Đáp số:</span>
                          {effectiveIncludeAnswers ? (
                            <div className="border-2 border-emerald-700 bg-emerald-50 px-4 py-1 font-mono font-bold text-emerald-800 rounded">
                              {p3Key ?? "-"} {q.shortAnswerUnit || ""}
                            </div>
                          ) : (
                            <div className="border border-dashed border-black px-6 py-1.5 font-mono text-gray-400 rounded">
                              Điền kết quả vào đây ...................
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* HẾT */}
            <div className="text-center font-bold text-[12px] pt-4 border-t-2 border-black tracking-widest uppercase">
              ---------- HẾT ----------
              <div className="text-[10px] font-normal italic mt-1 lowercase">
                (cán bộ coi thi không giải thích gì thêm)
              </div>
            </div>

            {/* BẢN GIÁO VIÊN: BẢNG ĐÁP ÁN & HƯỚNG DẪN GIẢI CHI TIẾT */}
            {effectiveIncludeAnswers && (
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

                  {/* P1 Key Table */}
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

                  {/* P2 Key Table */}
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

                  {/* P3 Key Table */}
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

                  {exam.questions.map((q) => {
                    if (!q.explanation && !q.conservationMethod && !q.commonMisconception) return null;

                    const isPart1 =
                      q.type === "MULTIPLE_CHOICE" ||
                      q.type === "SINGLE_CHOICE" ||
                      q.partNumber === 1;
                    const isPart2 =
                      q.type === "TRUE_FALSE_GROUP" ||
                      q.type === "TRUE_FALSE" ||
                      q.partNumber === 2;
                    const isPart3 =
                      q.type === "SHORT_ANSWER" || q.partNumber === 3;

                    const p1Key = getPart1Key(q);
                    const p3Key = getPart3Key(q);

                    const keySummary = isPart1
                      ? `Đáp án ${p1Key ?? "-"}`
                      : isPart2
                      ? `Đúng/Sai (${
                          q.statements
                            ?.map((s) => `${s.key}:${s.isTrue ? "Đ" : "S"}`)
                            .join(" ") || "a-d"
                        })`
                      : isPart3
                      ? `Đáp số ${p3Key ?? "-"}${q.shortAnswerUnit ? " " + q.shortAnswerUnit : ""}`
                      : "";

                    return (
                      <div
                        key={q.id}
                        className="exam-question-item border-l-2 border-emerald-600 pl-3 py-1 space-y-1 text-[12px]"
                      >
                        <div className="font-bold text-emerald-900">
                          Câu {q.orderIndex} ({keySummary}):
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
            )}
          </div>
        </div>

        {/* Modal Bottom Action Bar (No Print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line no-print">
          <div className="text-xs text-ink-secondary">
            Mẹo: Để lưu thành file PDF, nhấn <strong className="text-ink">In đề thi (A4)</strong>{" "}
            rồi chọn <strong className="text-ink">&quot;Save as PDF / Lưu dưới dạng PDF&quot;</strong>.
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportWord}
              className="btn-secondary !min-h-10 !py-2 !px-4 text-xs"
            >
              <FileDown className="w-4 h-4 text-accent shrink-0" />
              <span>Tải file Word (.doc)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="btn-primary !min-h-10 !py-2 !px-4 text-xs"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>In đề thi (A4) / Lưu PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
