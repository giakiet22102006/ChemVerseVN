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
    <section className="lg:col-span-7 min-w-0 lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/30 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <h2 className="text-base font-black text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#00F5D4]" />
          <span>
            {editingQuestionId
              ? `Chỉnh Sửa Câu ${qOrderIndex}`
              : "Thêm Câu Hỏi Mới Vào Đề Thi"}
          </span>
        </h2>
        {editingQuestionId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
          >
            Hủy sửa &amp; chuyển sang Thêm mới
          </button>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="space-y-1">
            <label className="font-bold text-slate-300 block">Loại câu hỏi</label>
            <select
              value={qType}
              onChange={(e) => onTypeChange(e.target.value as QuestionTypeUnion)}
              className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
            >
              <option value="MULTIPLE_CHOICE">Phần I: Trắc nghiệm A/B/C/D</option>
              <option value="TRUE_FALSE_GROUP">Phần II: Đúng/Sai a-d</option>
              <option value="SHORT_ANSWER">Phần III: Trả lời ngắn</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-300 block">Mức độ nhận thức</label>
            <select
              value={qCognitiveLevel}
              onChange={(e) => onCognitiveLevelChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
            >
              <option value="NHAN_BIET">Nhận biết</option>
              <option value="THONG_HIEU">Thông hiểu</option>
              <option value="VAN_DUNG">Vận dụng</option>
              <option value="VAN_DUNG_CAO">Vận dụng cao</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-300 block">Thứ tự câu</label>
            <input
              type="number"
              min={1}
              max={100}
              value={qOrderIndex}
              onChange={(e) => onOrderIndexChange(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
            />
          </div>
        </div>

        {/* Quick KaTeX Insert Bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-bold text-slate-300">
              Nội dung câu dẫn (Hỗ trợ KaTeX $\ce{"{...}"}$) *
            </label>
            <div className="flex flex-wrap gap-1">
              {CHEM_SNIPPETS.map((sn) => (
                <button
                  key={sn.label}
                  type="button"
                  onClick={() => onAppendSnippet(sn.text)}
                  className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono text-[#00F5D4] cursor-pointer"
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:border-[#00F5D4] focus:outline-none"
          />

          {/* LIVE PREVIEW */}
          <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
            <div className="text-[10px] font-bold text-[#00F5D4] flex items-center gap-1 uppercase">
              <Eye className="w-3 h-3" />
              <span>Live KaTeX Preview:</span>
            </div>
            <div className="text-sm text-slate-100 overflow-x-auto max-w-full break-words">
              {qStem.trim() ? (
                <ChemFormula content={qStem} />
              ) : (
                <span className="text-slate-500 italic text-xs">
                  Nhập công thức hóa học để xem trước trực tiếp...
                </span>
              )}
            </div>
          </div>
        </div>

        {/* MULTIPLE CHOICE FIELDS */}
        {qType === "MULTIPLE_CHOICE" && (
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="font-bold text-white">4 Phương án lựa chọn &amp; Đáp án đúng</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["A", "B", "C", "D"] as const).map((optKey) => (
                <div key={optKey} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#00F5D4]">
                      Phương án {optKey}
                    </span>
                    <label className="inline-flex items-center gap-1 cursor-pointer text-[11px]">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={qCorrectOption === optKey}
                        onChange={() => onCorrectOptionChange(optKey)}
                        className="accent-[#00F5D4]"
                      />
                      <span
                        className={
                          qCorrectOption === optKey
                            ? "text-emerald-400 font-bold"
                            : "text-slate-400"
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                  {qOptions[optKey].trim() && (
                    <div className="px-2 py-1 rounded bg-slate-900/60 text-[11px] text-slate-300 overflow-x-auto max-w-full break-words">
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
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="font-bold text-white">
              4 Mệnh đề Đúng/Sai (a, b, c, d) &amp; Giải thích bẫy lý thuyết
            </div>
            <div className="space-y-3">
              {qStatements.map((st, idx) => (
                <div
                  key={st.key}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-purple-300">
                      Mệnh đề {st.key})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStatementChange(idx, { isTrue: true })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          st.isTrue
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        ĐÚNG
                      </button>
                      <button
                        type="button"
                        onClick={() => onStatementChange(idx, { isTrue: false })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          !st.isTrue
                            ? "bg-rose-500 text-white"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        SAI
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={st.text}
                    onChange={(e) => onStatementChange(idx, { text: e.target.value })}
                    placeholder={`Nội dung phát biểu ${st.key})...`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                  {st.text.trim() && (
                    <div className="px-2 py-1 rounded bg-slate-950/60 text-[11px] text-slate-200 overflow-x-auto max-w-full break-words">
                      <ChemFormula content={st.text} />
                    </div>
                  )}
                  <input
                    type="text"
                    value={st.trapExplanation}
                    onChange={(e) =>
                      onStatementChange(idx, { trapExplanation: e.target.value })
                    }
                    placeholder="Giải thích bẫy lý thuyết / điều kiện phản ứng (tùy chọn)..."
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-amber-200"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SHORT ANSWER FIELDS */}
        {qType === "SHORT_ANSWER" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block">
                Đáp số chuẩn (Số thực) *
              </label>
              <input
                type="text"
                required
                value={qShortValue}
                onChange={(e) => onShortValueChange(e.target.value)}
                placeholder="VD: 12.5 hoặc -12.5"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block">Dung sai (±)</label>
              <input
                type="text"
                value={qShortTolerance}
                onChange={(e) => onShortToleranceChange(e.target.value)}
                placeholder="VD: 0.05 hoặc 0"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-300 block">Đơn vị</label>
              <input
                type="text"
                value={qShortUnit}
                onChange={(e) => onShortUnitChange(e.target.value)}
                placeholder="gam, mol, %, mL..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
              />
            </div>
          </div>
        )}

        {/* EXPLANATION & PEDAGOGY */}
        <div className="space-y-2">
          <label className="font-bold text-slate-300 block">
            Lời giải chi tiết (Hỗ trợ KaTeX)
          </label>
          <textarea
            rows={2}
            value={qExplanation}
            onChange={(e) => onExplanationChange(e.target.value)}
            placeholder="Giải thích các bước tính toán, bảo toàn mol electron..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-[#00F5D4] focus:outline-none"
          />
          {qExplanation.trim() && (
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 overflow-x-auto max-w-full break-words">
              <ChemFormula content={qExplanation} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="font-bold text-slate-300 block">
              Phương pháp Bảo toàn
            </label>
            <input
              type="text"
              value={qConservation}
              onChange={(e) => onConservationChange(e.target.value)}
              placeholder="VD: Bảo toàn electron & Bảo toàn khối lượng"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-300 block">
              Lỗi sai thường gặp
            </label>
            <input
              type="text"
              value={qMisconception}
              onChange={(e) => onMisconceptionChange(e.target.value)}
              placeholder="VD: Quên nhân hiệu suất H% khi tính khối lượng"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button
            type="submit"
            disabled={savingQuestion}
            className="px-6 py-2.5 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {savingQuestion
                ? "Đang lưu câu hỏi..."
                : editingQuestionId
                ? "Cập Nhật Câu Hỏi"
                : "Thêm Câu Hỏi Vào Đề"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
