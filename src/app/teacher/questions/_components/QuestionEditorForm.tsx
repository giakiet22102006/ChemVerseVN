"use client";

import React from "react";
import { Eye, Save, Sparkles } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  CHEM_SNIPPETS,
  type OptionKey,
  type QuestionOptions,
  type QuestionTypeUnion,
  type StatementDraft,
} from "./types";

interface QuestionEditorFormProps {
  editingQuestionId: string | null;
  qType: QuestionTypeUnion;
  onTypeChange: (value: QuestionTypeUnion) => void;
  qOrderIndex: number;
  onOrderIndexChange: (value: number) => void;
  qCognitiveLevel: string;
  onCognitiveLevelChange: (value: string) => void;
  qStem: string;
  onStemChange: (value: string) => void;
  onAppendSnippet: (snippet: string) => void;
  qOptions: QuestionOptions;
  onOptionChange: (key: OptionKey, value: string) => void;
  qCorrectOption: OptionKey;
  onCorrectOptionChange: (key: OptionKey) => void;
  qStatements: StatementDraft[];
  onStatementChange: (idx: number, patch: Partial<StatementDraft>) => void;
  qShortValue: string;
  onShortValueChange: (value: string) => void;
  qShortTolerance: string;
  onShortToleranceChange: (value: string) => void;
  qShortUnit: string;
  onShortUnitChange: (value: string) => void;
  qExplanation: string;
  onExplanationChange: (value: string) => void;
  qConservation: string;
  onConservationChange: (value: string) => void;
  qMisconception: string;
  onMisconceptionChange: (value: string) => void;
  savingQuestion: boolean;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function QuestionEditorForm({
  editingQuestionId,
  qType,
  onTypeChange,
  qOrderIndex,
  onOrderIndexChange,
  qCognitiveLevel,
  onCognitiveLevelChange,
  qStem,
  onStemChange,
  onAppendSnippet,
  qOptions,
  onOptionChange,
  qCorrectOption,
  onCorrectOptionChange,
  qStatements,
  onStatementChange,
  qShortValue,
  onShortValueChange,
  qShortTolerance,
  onShortToleranceChange,
  qShortUnit,
  onShortUnitChange,
  qExplanation,
  onExplanationChange,
  qConservation,
  onConservationChange,
  qMisconception,
  onMisconceptionChange,
  savingQuestion,
  onCancelEdit,
  onSubmit,
}: QuestionEditorFormProps) {
  return (
    <section className="lg:col-span-7 min-w-0 surface-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
        <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2 tabular-nums">
          <Sparkles className="w-4 h-4 text-accent shrink-0" />
          <span>
            {editingQuestionId
              ? `Chỉnh sửa câu ${qOrderIndex}`
              : "Thêm câu hỏi mới vào đề thi"}
          </span>
        </h2>
        {editingQuestionId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-sm font-medium text-accent hover:text-accent-hover hover:underline cursor-pointer transition-colors"
          >
            Hủy sửa và chuyển sang thêm mới
          </button>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-5 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Loại câu hỏi</label>
            <select
              value={qType}
              onChange={(e) => onTypeChange(e.target.value as QuestionTypeUnion)}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            >
              <option value="MULTIPLE_CHOICE">Phần I: Trắc nghiệm A/B/C/D</option>
              <option value="TRUE_FALSE_GROUP">Phần II: Đúng/Sai a-d</option>
              <option value="SHORT_ANSWER">Phần III: Trả lời ngắn</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Mức độ nhận thức</label>
            <select
              value={qCognitiveLevel}
              onChange={(e) => onCognitiveLevelChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:border-accent focus:outline-none transition-colors"
            >
              <option value="NHAN_BIET">Nhận biết</option>
              <option value="THONG_HIEU">Thông hiểu</option>
              <option value="VAN_DUNG">Vận dụng</option>
              <option value="VAN_DUNG_CAO">Vận dụng cao</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-ink block">Thứ tự câu</label>
            <input
              type="number"
              min={1}
              max={100}
              value={qOrderIndex}
              onChange={(e) => onOrderIndexChange(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Quick KaTeX Insert Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-medium text-ink">
              Nội dung câu dẫn (hỗ trợ KaTeX <code className="text-xs text-accent-ink">$\ce{"{...}"}$</code>) <span className="text-phenol">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CHEM_SNIPPETS.map((sn) => (
                <button
                  key={sn.label}
                  type="button"
                  onClick={() => onAppendSnippet(sn.text)}
                  className="px-2.5 py-1 rounded-lg bg-subtle hover:bg-accent-soft border border-line hover:border-accent/40 text-xs font-code text-accent-ink cursor-pointer transition-colors"
                >
                  + {sn.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={3}
            required
            value={qStem}
            onChange={(e) => onStemChange(e.target.value)}
            placeholder="VD: Cho phản ứng $\ce{CH3COOC2H5 + NaOH ->[t^\circ] CH3COONa + C2H5OH}$..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted font-code focus:border-accent focus:outline-none transition-colors"
          />

          {/* LIVE KATEX PREVIEW ON PAPER-LIKE SURFACE */}
          <div className="p-4 rounded-2xl bg-canvas border border-line space-y-1.5">
            <div className="text-xs font-semibold text-accent-ink flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Xem trước KaTeX trực tiếp</span>
            </div>
            <div className="text-base text-ink overflow-x-auto max-w-full break-words leading-relaxed">
              {qStem.trim() ? (
                <ChemFormula content={qStem} />
              ) : (
                <span className="text-ink-muted italic text-sm">
                  Nhập nội dung hoặc công thức hóa học để xem trước trực tiếp...
                </span>
              )}
            </div>
          </div>
        </div>

        {/* MULTIPLE CHOICE FIELDS */}
        {qType === "MULTIPLE_CHOICE" && (
          <div className="space-y-3 p-4 rounded-2xl bg-subtle border border-line">
            <div className="font-semibold text-ink">
              4 phương án lựa chọn và đáp án đúng
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["A", "B", "C", "D"] as const).map((optKey) => (
                <div key={optKey} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-accent-ink text-xs">
                      Phương án {optKey}
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={qCorrectOption === optKey}
                        onChange={() => onCorrectOptionChange(optKey)}
                        className="accent-accent"
                      />
                      <span
                        className={
                          qCorrectOption === optKey
                            ? "text-success-ink font-semibold"
                            : "text-ink-secondary"
                        }
                      >
                        Đáp án đúng
                      </span>
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={qOptions[optKey]}
                    onChange={(e) => onOptionChange(optKey, e.target.value)}
                    placeholder={`Nội dung đáp án ${optKey}...`}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
                  />
                  {qOptions[optKey].trim() && (
                    <div className="px-3 py-1.5 rounded-lg bg-surface border border-line text-sm text-ink overflow-x-auto max-w-full break-words">
                      <ChemFormula content={qOptions[optKey]} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRUE / FALSE GROUP FIELDS */}
        {qType === "TRUE_FALSE_GROUP" && (
          <div className="space-y-3 p-4 rounded-2xl bg-subtle border border-line">
            <div className="font-semibold text-ink">
              4 mệnh đề Đúng/Sai (a, b, c, d) và giải thích bẫy lý thuyết
            </div>
            <div className="space-y-3">
              {qStatements.map((st, idx) => (
                <div
                  key={st.key}
                  className="p-3.5 rounded-xl bg-surface border border-line space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-accent-ink text-xs">
                      Mệnh đề {st.key})
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-subtle border border-line">
                      <button
                        type="button"
                        onClick={() => onStatementChange(idx, { isTrue: true })}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                          st.isTrue
                            ? "bg-success text-white"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        Đúng
                      </button>
                      <button
                        type="button"
                        onClick={() => onStatementChange(idx, { isTrue: false })}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                          !st.isTrue
                            ? "bg-phenol text-white"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        Sai
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={st.text}
                    onChange={(e) => onStatementChange(idx, { text: e.target.value })}
                    placeholder={`Nội dung phát biểu ${st.key})...`}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
                  />
                  {st.text.trim() && (
                    <div className="px-3 py-1.5 rounded-lg bg-canvas border border-line text-sm text-ink overflow-x-auto max-w-full break-words">
                      <ChemFormula content={st.text} />
                    </div>
                  )}
                  <input
                    type="text"
                    value={st.trapExplanation}
                    onChange={(e) =>
                      onStatementChange(idx, { trapExplanation: e.target.value })
                    }
                    placeholder="Giải thích bẫy lý thuyết hoặc điều kiện phản ứng (tùy chọn)..."
                    className="w-full px-3 py-2 rounded-xl bg-warning-soft/50 border border-warning/30 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SHORT ANSWER FIELDS */}
        {qType === "SHORT_ANSWER" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-subtle border border-line">
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">
                Đáp số chuẩn (số thực) <span className="text-phenol">*</span>
              </label>
              <input
                type="text"
                required
                value={qShortValue}
                onChange={(e) => onShortValueChange(e.target.value)}
                placeholder="VD: 12.5 hoặc -12.5"
                className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted tabular-nums focus:border-accent focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">Dung sai (±)</label>
              <input
                type="text"
                value={qShortTolerance}
                onChange={(e) => onShortToleranceChange(e.target.value)}
                placeholder="VD: 0.05 hoặc 0"
                className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted tabular-nums focus:border-accent focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-ink block">Đơn vị</label>
              <input
                type="text"
                value={qShortUnit}
                onChange={(e) => onShortUnitChange(e.target.value)}
                placeholder="gam, mol, %, mL..."
                className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
              />
            </div>
          </div>
        )}

        {/* EXPLANATION & PEDAGOGY */}
        <div className="space-y-2">
          <label className="font-medium text-ink block">
            Lời giải chi tiết (hỗ trợ KaTeX)
          </label>
          <textarea
            rows={2}
            value={qExplanation}
            onChange={(e) => onExplanationChange(e.target.value)}
            placeholder="Giải thích các bước tính toán, bảo toàn mol electron..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
          />
          {qExplanation.trim() && (
            <div className="p-3 rounded-xl bg-canvas border border-line text-sm text-ink overflow-x-auto max-w-full break-words leading-relaxed">
              <ChemFormula content={qExplanation} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">
              Phương pháp bảo toàn
            </label>
            <input
              type="text"
              value={qConservation}
              onChange={(e) => onConservationChange(e.target.value)}
              placeholder="VD: Bảo toàn electron và bảo toàn khối lượng"
              className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-ink block">
              Lỗi sai thường gặp
            </label>
            <input
              type="text"
              value={qMisconception}
              onChange={(e) => onMisconceptionChange(e.target.value)}
              placeholder="VD: Quên nhân hiệu suất H% khi tính khối lượng"
              className="w-full px-3 py-2 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="submit"
            disabled={savingQuestion}
            className="btn-primary"
          >
            <Save className="w-4 h-4" />
            <span>
              {savingQuestion
                ? "Đang lưu câu hỏi..."
                : editingQuestionId
                ? "Cập nhật câu hỏi"
                : "Thêm câu hỏi vào đề"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
