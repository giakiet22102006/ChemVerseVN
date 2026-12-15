"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Atom,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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
    <div className="space-y-8 animate-panel-in">
      {/* CONFIGURATION STUDIO */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-accent shrink-0" />
              <span>Trình tạo đề thi AI (Chuẩn ma trận 2025)</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Khởi tạo bộ câu hỏi khảo thí 3 phần: Trắc nghiệm 4 lựa chọn, Đúng/Sai chùm
              4 mệnh đề cài cắm bẫy, và Trả lời ngắn điền số.
            </p>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/25 shrink-0 whitespace-nowrap">
            Chuẩn IUPAC GDPT 2018
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* CỘT 1: KHỐI LỚP & CHUYÊN ĐỀ */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink block mb-2">
                Khối lớp
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[12, 11, 10].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeGenGrade(g)}
                    className={`py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer tabular-nums ${
                      genGrade === g
                        ? "bg-accent text-white border-accent"
                        : "bg-surface text-ink-secondary hover:bg-subtle border-line-strong"
                    }`}
                  >
                    Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink block mb-2">
                Chuyên đề trọng tâm
              </label>
              <select
                value={genTopic}
                onChange={(e) => onChangeGenTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent"
              >
                {(AI_TOPICS_BY_GRADE[genGrade] || []).map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold text-ink mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span>Tên đề thi tùy chọn</span>
                <span className="text-xs text-ink-muted font-normal">
                  Dễ nhận biết khi giao bài
                </span>
              </label>
              <input
                type="text"
                value={genCustomTitle}
                onChange={(e) => onChangeGenCustomTitle(e.target.value)}
                placeholder={`VD: Kiểm tra 15 phút Ester - Lớp ${genGrade}A1`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="autoSave"
                checked={autoSaveToDb}
                onChange={(e) => onChangeAutoSaveToDb(e.target.checked)}
                className="w-4 h-4 rounded border-line-strong accent-accent"
              />
              <label htmlFor="autoSave" className="text-sm text-ink-secondary cursor-pointer">
                Lưu trực tiếp vào CSDL đề thi sau khi sinh
              </label>
            </div>
          </div>

          {/* CỘT 2: SỐ LƯỢNG CÂU HỎI 3 PHẦN */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink block">
              Số lượng câu hỏi từng phần
            </label>

            <div className="space-y-3 bg-subtle/60 p-4 rounded-2xl border border-line text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary text-xs">
                  Phần I (Trắc nghiệm 4 lựa chọn)
                </span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={genP1Count}
                  onChange={(e) => onChangeGenP1Count(Number(e.target.value))}
                  className="w-16 px-2.5 py-1.5 rounded-xl bg-surface border border-line-strong text-right font-semibold tabular-nums text-accent-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary text-xs">
                  Phần II (Đúng/Sai chùm 4 ý)
                </span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={genP2Count}
                  onChange={(e) => onChangeGenP2Count(Number(e.target.value))}
                  className="w-16 px-2.5 py-1.5 rounded-xl bg-surface border border-line-strong text-right font-semibold tabular-nums text-phenol-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary text-xs">
                  Phần III (Trả lời ngắn điền số)
                </span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={genP3Count}
                  onChange={(e) => onChangeGenP3Count(Number(e.target.value))}
                  className="w-16 px-2.5 py-1.5 rounded-xl bg-surface border border-line-strong text-right font-semibold tabular-nums text-warning-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div className="pt-3 border-t border-line flex justify-between font-semibold text-ink">
                <span>Tổng số câu hỏi</span>
                <span className="text-accent-ink tabular-nums">
                  {genP1Count + genP2Count + genP3Count} câu
                </span>
              </div>
            </div>
          </div>

          {/* CỘT 3: TỶ LỆ MỨC ĐỘ NHẬN THỨC */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink block">
              Tỷ lệ mức độ nhận thức (%)
            </label>

            <div className="space-y-3 bg-subtle/60 p-4 rounded-2xl border border-line text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-ink-secondary">Nhận biết</span>
                  <span className="font-semibold tabular-nums text-success-ink">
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
                  className="w-full accent-success"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-ink-secondary">Thông hiểu</span>
                  <span className="font-semibold tabular-nums text-accent-ink">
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
                  className="w-full accent-accent"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-ink-secondary">Vận dụng &amp; vận dụng cao</span>
                  <span className="font-semibold tabular-nums text-phenol-ink">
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
                  className="w-full accent-phenol"
                />
              </div>

              <div className="pt-3 border-t border-line flex justify-between items-center font-semibold text-ink">
                <span className="text-ink-secondary">Phân bổ ma trận</span>
                <span className="text-accent-ink tabular-nums">
                  Tổng: {ratioNhanBiet + ratioThongHieu + ratioVanDung}% / 100%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ACTION BUTTON */}
        <div className="pt-5 border-t border-line flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-ink-secondary flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-copper shrink-0" />
            <span>
              Cơ chế ngân hàng dự phòng giúp quá trình tạo đề ổn định khi dịch vụ AI quá tải.
            </span>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateExam}
            className="btn-primary"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Đang tạo đề thi bằng AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Khởi tạo đề thi chuẩn ma trận 2025</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* KẾT QUẢ ĐỀ THI VỪA SINH */}
      {generatedExam && (
        <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-line">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent-soft text-accent-ink border border-accent/25">
                  {generatedExam.isAiGenerated
                    ? `Mô hình AI: ${generatedExam.aiModel}`
                    : "Ngân hàng câu hỏi chuẩn"}
                </span>
                {generatedExam.savedExam && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-code font-medium bg-success-soft text-success-ink border border-success/25">
                    Đã lưu: {generatedExam.savedExam.code}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-xl font-bold text-ink">
                  {generatedExam.title}
                </h3>
                {generatedExam.savedExam && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/teacher/questions?examId=${generatedExam.savedExam.id}`}
                      className="px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent/15 text-xs font-semibold text-accent-ink border border-accent/25 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      <span>Biên tập câu hỏi</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        const saved = generatedExam.savedExam;
                        if (!saved) return;
                        onEditExam({
                          id: saved.id,
                          title: generatedExam.title,
                          description: generatedExam.description || "",
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-xs font-semibold text-ink-secondary hover:text-ink border border-line-strong transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      title="Đổi tên đề thi này"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
                      <span>Đổi tên đề</span>
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-ink-secondary">
                {generatedExam.description}
              </p>
            </div>

            {/* FILTER PARTS */}
            <div
              role="tablist"
              aria-label="Lọc phần câu hỏi"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs"
            >
              {[
                { part: 0, label: `Tất cả (${generatedExam.questions.length})` },
                { part: 1, label: `Phần I (${generatedExam.stats.part1Count})` },
                { part: 2, label: `Phần II (${generatedExam.stats.part2Count})` },
                { part: 3, label: `Phần III (${generatedExam.stats.part3Count})` },
              ].map((item) => (
                <button
                  key={item.part}
                  type="button"
                  role="tab"
                  aria-selected={examPartFilter === item.part}
                  onClick={() => onChangeExamPartFilter(item.part)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    examPartFilter === item.part
                      ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                      : "text-ink-secondary hover:text-ink border border-transparent"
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
                  className="p-5 rounded-2xl bg-subtle/40 border border-line space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-line text-ink whitespace-nowrap tabular-nums">
                        Câu {q.orderIndex ?? idx + 1} (Phần {q.partNumber})
                      </span>
                      <span className="text-xs font-medium text-ink-muted">
                        {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                      </span>
                    </div>
                    {q.misconceptionCategory && (
                      <span className="text-xs font-medium text-accent-ink bg-accent-soft px-2.5 py-0.5 rounded-md border border-accent/20">
                        Lỗ hổng: {q.misconceptionCategory}
                      </span>
                    )}
                  </div>

                  {/* STEM */}
                  <div className="text-base text-ink overflow-x-auto max-w-full break-words leading-relaxed">
                    <ChemFormula content={q.stem} />
                  </div>

                  {/* PART 1 OPTIONS */}
                  {q.partNumber === 1 && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                      {Object.entries(q.options).map(([optKey, optText]) => (
                        <div
                          key={optKey}
                          className={`p-3 rounded-xl border flex items-start gap-2 min-w-0 max-w-full overflow-x-auto break-words ${
                            q.correctOption === optKey
                              ? "bg-success-soft border-success/40 text-success-ink font-semibold"
                              : "bg-surface border-line text-ink"
                          }`}
                        >
                          <span className="font-semibold text-accent-ink shrink-0">
                            {optKey}.
                          </span>
                          <ChemFormula content={String(optText)} />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* PART 2 STATEMENTS */}
                  {q.partNumber === 2 && q.statements && (
                    <div className="space-y-2.5 text-sm">
                      {q.statements.map((st) => (
                        <div
                          key={st.key}
                          className="p-3.5 rounded-xl bg-surface border border-line space-y-2 min-w-0 max-w-full"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ink">
                              Mệnh đề {st.key})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${
                                st.isTrue
                                  ? "bg-success-soft text-success-ink border-success/25"
                                  : "bg-phenol-soft text-phenol-ink border-phenol/25"
                              }`}
                            >
                              {st.isTrue ? "Đúng" : "Sai"}
                            </span>
                          </div>
                          <div className="text-ink overflow-x-auto max-w-full break-words">
                            <ChemFormula content={st.text} />
                          </div>
                          {st.trapExplanation && (
                            <div className="text-xs text-warning-ink bg-warning-soft/70 border border-warning/25 rounded-lg p-2.5 flex items-start gap-2 overflow-x-auto max-w-full break-words">
                              <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
                              <div>
                                <strong className="font-semibold">Từ khóa bẫy: </strong>
                                <ChemFormula content={st.trapExplanation} />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* PART 3 SHORT ANSWER */}
                  {q.partNumber === 3 && (
                    <div className="p-3.5 rounded-xl bg-surface border border-line text-sm flex items-center justify-between">
                      <span className="text-ink-secondary">Đáp số chuẩn (điền số)</span>
                      <span className="font-display text-base font-bold text-accent-ink tabular-nums">
                        {q.shortAnswerValue} {q.shortAnswerUnit}
                      </span>
                    </div>
                  )}

                  {/* EXPLANATION & CONSERVATION METHOD */}
                  <div className="p-4 rounded-xl bg-surface border border-line text-sm space-y-2 overflow-x-auto max-w-full break-words">
                    <div className="text-accent-ink font-semibold text-xs">
                      Lời giải chi tiết &amp; phương pháp bảo toàn
                    </div>
                    <div className="text-ink-secondary text-sm overflow-x-auto max-w-full break-words leading-relaxed">
                      <ChemFormula content={q.explanation || ""} />
                    </div>
                    {q.conservationMethod && (
                      <div className="text-copper-ink text-xs pt-2 border-t border-line flex items-start gap-2 overflow-x-auto max-w-full break-words">
                        <Atom className="w-3.5 h-3.5 text-copper shrink-0 mt-0.5" />
                        <div>
                          <strong className="font-semibold">Định luật bảo toàn áp dụng: </strong>
                          <ChemFormula content={q.conservationMethod} />
                        </div>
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
