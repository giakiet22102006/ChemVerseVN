"use client";

import React from "react";
import Link from "next/link";
import { Pencil, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  AI_TOPICS_BY_GRADE,
  COGNITIVE_LEVEL_LABELS,
  EditingExamState,
  GeneratedExamState,
} from "../_types";

interface AiGeneratorTabProps {
  genGrade: number;
  genTopic: string;
  onChangeGenGrade: (grade: number) => void;
  onChangeGenTopic: (topic: string) => void;
  genCustomTitle: string;
  onChangeGenCustomTitle: (title: string) => void;
  autoSaveToDb: boolean;
  onChangeAutoSaveToDb: (checked: boolean) => void;
  genP1Count: number;
  onChangeGenP1Count: (val: number) => void;
  genP2Count: number;
  onChangeGenP2Count: (val: number) => void;
  genP3Count: number;
  onChangeGenP3Count: (val: number) => void;
  ratioNhanBiet: number;
  ratioThongHieu: number;
  ratioVanDung: number;
  onChangeCognitiveRatio: (
    field: "nhanBiet" | "thongHieu" | "vanDung",
    val: number
  ) => void;
  isGenerating: boolean;
  onGenerateExam: () => void;
  generatedExam: GeneratedExamState | null;
  examPartFilter: number;
  onChangeExamPartFilter: (part: number) => void;
  onEditExam: (exam: EditingExamState) => void;
}

export function AiGeneratorTab({
  genGrade,
  genTopic,
  onChangeGenGrade,
  onChangeGenTopic,
  genCustomTitle,
  onChangeGenCustomTitle,
  autoSaveToDb,
  onChangeAutoSaveToDb,
  genP1Count,
  onChangeGenP1Count,
  genP2Count,
  onChangeGenP2Count,
  genP3Count,
  onChangeGenP3Count,
  ratioNhanBiet,
  ratioThongHieu,
  ratioVanDung,
  onChangeCognitiveRatio,
  isGenerating,
  onGenerateExam,
  generatedExam,
  examPartFilter,
  onChangeExamPartFilter,
  onEditExam,
}: AiGeneratorTabProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      {/* CONFIGURATION STUDIO */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/40 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-[#00F5D4] shrink-0" />
              AI Exam Generator Studio (Chuẩn Ma Trận 2025)
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Khởi tạo bộ câu hỏi khảo thí 3 phần: Trắc nghiệm 4 lựa chọn, Đúng/Sai chùm
              4 mệnh đề cài cắm bẫy, và Trả lời ngắn điền số.
            </p>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30 shrink-0 whitespace-nowrap">
            100% IUPAC GDPT 2018
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* CỘT 1: KHỐI LỚP & CHUYÊN ĐỀ */}
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                1. Khối Lớp:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[12, 11, 10].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeGenGrade(g)}
                    className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      genGrade === g
                        ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                        : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
                    }`}
                  >
                    Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-2">
                2. Chuyên Đề Trọng Tâm:
              </label>
              <select
                value={genTopic}
                onChange={(e) => onChangeGenTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#00F5D4]"
              >
                {(AI_TOPICS_BY_GRADE[genGrade] || []).map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span>3. Tên Đề Thi Tùy Chọn:</span>
                <span className="text-[10px] text-[#00F5D4] font-normal">
                  Dễ nhận biết khi giao bài
                </span>
              </label>
              <input
                type="text"
                value={genCustomTitle}
                onChange={(e) => onChangeGenCustomTitle(e.target.value)}
                placeholder={`VD: Kiểm tra 15 phút Ester - Lớp ${genGrade}A1`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="autoSave"
                checked={autoSaveToDb}
                onChange={(e) => onChangeAutoSaveToDb(e.target.checked)}
                className="rounded border-slate-700 text-[#00F5D4] focus:ring-0"
              />
              <label htmlFor="autoSave" className="text-xs text-slate-300 cursor-pointer">
                Lưu trực tiếp vào CSDL đề thi sau khi sinh
              </label>
            </div>
          </div>

          {/* CỘT 2: SỐ LƯỢNG CÂU HỎI 3 PHẦN */}
          <div className="space-y-4">
            <label className="text-xs font-bold text-slate-300 block">
              4. Số Lượng Câu Hỏi Từng Phần:
            </label>

            <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">
                  Phần I (Trắc nghiệm 4 lựa chọn):
                </span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={genP1Count}
                  onChange={(e) => onChangeGenP1Count(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#00F5D4]"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">Phần II (Đúng/Sai chùm 4 ý):</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={genP2Count}
                  onChange={(e) => onChangeGenP2Count(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-[#FF2A85]"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">
                  Phần III (Trả lời ngắn điền số):
                </span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={genP3Count}
                  onChange={(e) => onChangeGenP3Count(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-right font-mono font-bold text-amber-400"
                />
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-white">
                <span>Tổng số câu hỏi:</span>
                <span className="text-[#00F5D4]">
                  {genP1Count + genP2Count + genP3Count} câu
                </span>
              </div>
            </div>
          </div>

          {/* CỘT 3: TỶ LỆ MỨC ĐỘ NHẬN THỨC */}
          <div className="space-y-4">
            <label className="text-xs font-bold text-slate-300 block">
              5. Tỷ Lệ Mức Độ Nhận Thức (%):
            </label>

            <div className="space-y-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Nhận biết:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {ratioNhanBiet}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ratioNhanBiet}
                  onChange={(e) =>
                    onChangeCognitiveRatio("nhanBiet", Number(e.target.value))
                  }
                  className="w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Thông hiểu:</span>
                  <span className="font-mono font-bold text-[#00F5D4]">
                    {ratioThongHieu}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ratioThongHieu}
                  onChange={(e) =>
                    onChangeCognitiveRatio("thongHieu", Number(e.target.value))
                  }
                  className="w-full accent-[#00F5D4]"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Vận dụng &amp; Vận dụng cao:</span>
                  <span className="font-mono font-bold text-[#FF2A85]">
                    {ratioVanDung}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ratioVanDung}
                  onChange={(e) =>
                    onChangeCognitiveRatio("vanDung", Number(e.target.value))
                  }
                  className="w-full accent-[#FF2A85]"
                />
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center font-bold text-white">
                <span className="text-slate-300">Phân bổ ma trận</span>
                <span className="text-[#00F5D4] font-mono">
                  Tổng tỷ lệ: {ratioNhanBiet + ratioThongHieu + ratioVanDung}% / 100%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ACTION BUTTON */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#00F5D4]" />
            <span>
              Cơ chế Smart Fallback Bank đảm bảo 100% hoạt động mượt mà không bao giờ
              gián đoạn.
            </span>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateExam}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 hover:brightness-110 text-slate-950 text-sm font-black shadow-lg shadow-[#00F5D4]/20 transition cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang Tạo Đề Thi Bằng AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Khởi Tạo Đề Thi Chuẩn Ma Trận 2025</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* KẾT QUẢ ĐỀ THI VỪA SINH */}
      {generatedExam && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                  {generatedExam.isAiGenerated
                    ? `AI Model: ${generatedExam.aiModel}`
                    : "SMART FALLBACK BANK"}
                </span>
                {generatedExam.savedExam && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    ĐÃ LƯU CSDL: {generatedExam.savedExam.code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                <h3 className="text-xl font-bold text-white">
                  {generatedExam.title}
                </h3>
                {generatedExam.savedExam && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/teacher/questions?examId=${generatedExam.savedExam.id}`}
                      className="px-2.5 py-1 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 text-xs font-semibold text-purple-200 border border-[#8B5CF6]/40 transition flex items-center gap-1 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Biên tập câu hỏi</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        onEditExam({
                          id: generatedExam.savedExam!.id,
                          title: generatedExam.title,
                          description: generatedExam.description || "",
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-[#00F5D4] border border-slate-700 transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title="Đổi tên đề thi này"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Đổi tên đề</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {generatedExam.description}
              </p>
            </div>

            {/* FILTER PARTS */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              {[
                { part: 0, label: `Tất cả (${generatedExam.questions.length})` },
                { part: 1, label: `Phần I (${generatedExam.stats.part1Count})` },
                { part: 2, label: `Phần II (${generatedExam.stats.part2Count})` },
                { part: 3, label: `Phần III (${generatedExam.stats.part3Count})` },
              ].map((item) => (
                <button
                  key={item.part}
                  onClick={() => onChangeExamPartFilter(item.part)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition whitespace-nowrap ${
                    examPartFilter === item.part
                      ? "bg-[#00F5D4] text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* LIST QUESTIONS */}
          <div className="space-y-4">
            {generatedExam.questions
              .filter((q) =>
                examPartFilter === 0 ? true : q.partNumber === examPartFilter
              )
              .map((q, idx) => (
                <div
                  key={q.orderIndex ?? idx}
                  className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white whitespace-nowrap">
                        Câu {q.orderIndex ?? idx + 1} (Phần {q.partNumber})
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        [{COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}]
                      </span>
                    </div>
                    {q.misconceptionCategory && (
                      <span className="text-[10px] font-mono text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/40">
                        Lỗ hổng: {q.misconceptionCategory}
                      </span>
                    )}
                  </div>

                  {/* STEM */}
                  <div className="text-sm text-slate-200 overflow-x-auto max-w-full break-words">
                    <ChemFormula content={q.stem} />
                  </div>

                  {/* PART 1 OPTIONS */}
                  {q.partNumber === 1 && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {Object.entries(q.options).map(([optKey, optText]) => (
                        <div
                          key={optKey}
                          className={`p-2.5 rounded-xl border flex items-center gap-2 min-w-0 max-w-full overflow-x-auto break-words ${
                            q.correctOption === optKey
                              ? "bg-emerald-950/30 border-emerald-500/60 text-emerald-200 font-bold"
                              : "bg-slate-950/60 border-slate-800 text-slate-300"
                          }`}
                        >
                          <span className="font-mono font-bold text-[#00F5D4] shrink-0">
                            {optKey}.
                          </span>
                          <ChemFormula content={String(optText)} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* PART 2 STATEMENTS */}
                  {q.partNumber === 2 && q.statements && (
                    <div className="space-y-2 text-xs">
                      {q.statements.map((st) => (
                        <div
                          key={st.key}
                          className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5 min-w-0 max-w-full"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-purple-300">
                              Mệnh đề {st.key})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                st.isTrue
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {st.isTrue ? "ĐÚNG" : "SAI"}
                            </span>
                          </div>
                          <div className="text-slate-200 overflow-x-auto max-w-full break-words">
                            <ChemFormula content={st.text} />
                          </div>
                          {st.trapExplanation && (
                            <div className="text-[11px] text-amber-300/90 pt-1 border-t border-slate-800/60 overflow-x-auto max-w-full break-words">
                              ⚠️ <strong>Từ khóa bẫy:</strong>{" "}
                              <ChemFormula content={st.trapExplanation} />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* PART 3 SHORT ANSWER */}
                  {q.partNumber === 3 && (
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between">
                      <span className="text-slate-400">Đáp số chuẩn (điền số):</span>
                      <span className="text-base font-mono font-black text-[#00F5D4]">
                        {q.shortAnswerValue} {q.shortAnswerUnit}
                      </span>
                    </div>
                  )}

                  {/* EXPLANATION & CONSERVATION METHOD */}
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 text-xs space-y-1.5 overflow-x-auto max-w-full break-words">
                    <div className="text-[#00F5D4] font-bold">
                      Lời giải chi tiết &amp; Phương pháp Bảo toàn:
                    </div>
                    <div className="text-slate-300 text-[11px] overflow-x-auto max-w-full break-words">
                      <ChemFormula content={q.explanation || ""} />
                    </div>
                    {q.conservationMethod && (
                      <div className="text-purple-300 text-[11px] pt-1 border-t border-slate-800 overflow-x-auto max-w-full break-words">
                        ⚛️ <strong>Định luật Bảo toàn áp dụng:</strong>{" "}
                        <ChemFormula content={q.conservationMethod} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
