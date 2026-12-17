"use client";

import React, { useState } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { resolveThemeAccent } from "@/lib/theme-accents";
import {
  ACCENT_SWATCHES,
  buildInitialTopicForm,
  parseTopicIupacTerms,
  type TopicIupacTerm,
  type TopicWithLessons,
} from "./types";

interface TopicIupacTermsEditorProps {
  terms: TopicIupacTerm[];
  onAdd: () => void;
  onUpdate: (idx: number, field: keyof TopicIupacTerm, value: string) => void;
  onRemove: (idx: number) => void;
}

function TopicIupacTermsEditor({
  terms,
  onAdd,
  onUpdate,
  onRemove,
}: TopicIupacTermsEditorProps) {
  return (
    <div className="space-y-2.5 p-4 rounded-2xl bg-subtle border border-line">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-ink">
            Thuật ngữ đối chiếu danh pháp IUPAC ({terms.length})
          </div>
          <div className="text-xs text-ink-muted">
            Chuyển đổi tên tiếng Việt cũ sang danh pháp quốc tế IUPAC 2018
          </div>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="px-2.5 py-1.5 rounded-xl bg-surface hover:bg-accent-soft border border-line-strong text-xs font-semibold text-accent-ink inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm cặp</span>
        </button>
      </div>

      {terms.length === 0 ? (
        <div className="text-xs text-ink-muted italic py-2">
          Chưa có thuật ngữ nào. Nhấn &ldquo;Thêm cặp&rdquo; để bổ sung.
        </div>
      ) : (
        <div className="space-y-2">
          {terms.map((term, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 gap-2 items-center bg-surface p-2 rounded-xl border border-line"
            >
              <input
                type="text"
                value={term.symbol}
                onChange={(e) => onUpdate(idx, "symbol", e.target.value)}
                placeholder="Ký hiệu (VD: Na)"
                className="col-span-3 h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs font-code text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="text"
                value={term.oldName}
                onChange={(e) => onUpdate(idx, "oldName", e.target.value)}
                placeholder="Tên cũ (VD: Natri)"
                className="col-span-4 h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="text"
                value={term.iupacName}
                onChange={(e) => onUpdate(idx, "iupacName", e.target.value)}
                placeholder="Tên IUPAC (VD: Sodium)"
                className="col-span-4 h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs text-ink focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Xóa cặp thuật ngữ"
                className="col-span-1 h-9 flex items-center justify-center rounded-lg hover:bg-phenol-soft text-ink-muted hover:text-phenol-ink cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AccentSwatchPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-ink block">Màu nhấn thẻ chuyên đề</label>
      <div className="flex flex-wrap items-center gap-2">
        {ACCENT_SWATCHES.map((swatch) => {
          const resolved = resolveThemeAccent(swatch.hex);
          const selected = value.toUpperCase() === swatch.hex.toUpperCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => onChange(swatch.hex)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                selected ? "border-accent bg-accent-soft text-accent-ink font-semibold" : "border-line bg-canvas text-ink-secondary hover:border-line-strong"
              }`}
            >
              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: resolved.fill }} />
              <span>{swatch.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TopicFormModalProps {
  initialTopic: TopicWithLessons | null;
  onClose: () => void;
  onSaved: (topic: TopicWithLessons) => void;
}

export function TopicFormModal({ initialTopic, onClose, onSaved }: TopicFormModalProps) {
  const isEditing = Boolean(initialTopic);
  const [form, setForm] = useState(() => buildInitialTopicForm(initialTopic));
  const [iupacTerms, setIupacTerms] = useState<TopicIupacTerm[]>(() =>
    parseTopicIupacTerms(initialTopic?.iupacTermsJson)
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewAccent = resolveThemeAccent(form.colorAccent);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const cleanedTerms = iupacTerms
      .map((t) => ({
        symbol: t.symbol.trim(),
        oldName: t.oldName.trim(),
        iupacName: t.iupacName.trim(),
      }))
      .filter((t) => Boolean(t.oldName || t.iupacName || t.symbol));

    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      elementSymbol: form.elementSymbol.trim(),
      atomicMass: form.atomicMass.trim(),
      colorAccent: form.colorAccent.trim().toUpperCase(),
      description: form.description.trim(),
      iupacTermsJson: JSON.stringify(cleanedTerms),
    };

    try {
      const endpoint = initialTopic ? `/api/admin/topics/${initialTopic.id}` : "/api/admin/topics";
      const res = await fetch(endpoint, {
        method: initialTopic ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Không thể lưu chuyên đề. Vui lòng kiểm tra lại dữ liệu.");
        return;
      }
      onSaved(json.topic);
    } catch {
      setErrorMsg("Lỗi kết nối máy chủ khi lưu chuyên đề.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-xl flex flex-col items-center justify-center font-display font-bold shrink-0 border"
              style={{
                backgroundColor: previewAccent.soft,
                borderColor: `${previewAccent.fill}40`,
                color: previewAccent.ink,
              }}
            >
              <span className="text-[10px] leading-none tabular-nums opacity-80">
                {form.atomicNumber}
              </span>
              <span className="text-lg leading-tight">{form.elementSymbol || "Ch"}</span>
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                {isEditing ? "Cập nhật chuyên đề Hóa học" : "Tạo chuyên đề Hóa học mới"}
              </h2>
              <p className="text-xs text-ink-muted">
                Cấu hình thẻ nguyên tố tuần hoàn &amp; danh pháp IUPAC chuẩn GDPT 2018
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-phenol-soft border border-phenol/30 text-xs text-phenol-ink font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Mã chuyên đề (Code) *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="CHEM12-CH1-ESTER"
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm font-code text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Khối lớp *</label>
              <select
                value={form.grade}
                onChange={(e) => setForm((f) => ({ ...f, grade: Number(e.target.value) }))}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value={10}>Khối 10</option>
                <option value={11}>Khối 11</option>
                <option value={12}>Khối 12</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Bộ sách *</label>
              <select
                value={form.textbookSeries}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="KNTT">KNTT (Kết nối tri thức)</option>
                <option value="CTST">CTST (Chân trời sáng tạo)</option>
                <option value="CD">CD (Cánh diều)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink block">Tên chuyên đề *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ester — Lipid. Xà phòng và Chất giặt rửa"
              className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Ký hiệu thẻ *</label>
              <input
                type="text"
                required
                maxLength={6}
                value={form.elementSymbol}
                onChange={(e) => setForm((f) => ({ ...f, elementSymbol: e.target.value }))}
                placeholder="Es"
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm font-display font-bold text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Số hiệu (Z) *</label>
              <input
                type="number"
                required
                min={1}
                max={200}
                value={form.atomicNumber}
                onChange={(e) => setForm((f) => ({ ...f, atomicNumber: Number(e.target.value) }))}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Chỉ số góc phải *</label>
              <input
                type="text"
                required
                value={form.atomicMass}
                onChange={(e) => setForm((f) => ({ ...f, atomicMass: e.target.value }))}
                placeholder="88.11 u"
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink block">Thứ tự</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={form.orderIndex}
                onChange={(e) => setForm((f) => ({ ...f, orderIndex: Number(e.target.value) }))}
                className="w-full h-10 px-3 rounded-xl bg-canvas border border-line-strong text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <AccentSwatchPicker
            value={form.colorAccent}
            onChange={(hex) => setForm((f) => ({ ...f, colorAccent: hex }))}
          />

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink block">Mô tả chuyên đề *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Tóm tắt trọng tâm kiến thức của chuyên đề..."
              className="w-full px-3 py-2 rounded-xl bg-canvas border border-line-strong text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <TopicIupacTermsEditor
            terms={iupacTerms}
            onAdd={() =>
              setIupacTerms((prev) => [...prev, { symbol: "", oldName: "", iupacName: "" }])
            }
            onUpdate={(idx, field, val) =>
              setIupacTerms((prev) =>
                prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
              )
            }
            onRemove={(idx) => setIupacTerms((prev) => prev.filter((_, i) => i !== idx))}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={onClose} className="btn-secondary text-sm">
              Hủy bỏ
            </button>
            <button type="submit" disabled={submitting} className="btn-primary text-sm">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{isEditing ? "Lưu chuyên đề" : "Tạo chuyên đề"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
