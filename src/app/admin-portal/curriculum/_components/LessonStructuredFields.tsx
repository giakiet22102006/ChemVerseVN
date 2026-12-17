"use client";

import React from "react";
import { Atom, FlaskConical, Lightbulb, Plus, Trash2 } from "lucide-react";
import type { LessonGlossaryItem } from "./types";

interface LessonStructuredFieldsProps {
  keyEquations: string[];
  setKeyEquations: React.Dispatch<React.SetStateAction<string[]>>;
  iupacGlossary: LessonGlossaryItem[];
  setIupacGlossary: React.Dispatch<React.SetStateAction<LessonGlossaryItem[]>>;
  conservationTips: string[];
  setConservationTips: React.Dispatch<React.SetStateAction<string[]>>;
}

export function LessonStructuredFields({
  keyEquations,
  setKeyEquations,
  iupacGlossary,
  setIupacGlossary,
  conservationTips,
  setConservationTips,
}: LessonStructuredFieldsProps) {
  return (
    <div className="space-y-4">
      {/* 1. Phương trình hóa học trọng tâm */}
      <div className="p-3.5 rounded-2xl bg-subtle border border-line space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <FlaskConical className="w-3.5 h-3.5 text-copper shrink-0" />
            <span>Phương trình trọng tâm ({keyEquations.length})</span>
          </div>
          <button
            type="button"
            onClick={() => setKeyEquations((prev) => [...prev, "\\ce{}"])}
            className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong text-xs font-semibold text-accent-ink inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm phương trình</span>
          </button>
        </div>

        {keyEquations.length === 0 ? (
          <p className="text-xs text-ink-muted italic">
            Chưa có phương trình. Hỗ trợ cú pháp KaTeX/mhchem như{" "}
            <code className="font-code text-accent-ink">\ce{"{CH3COOH + NaOH -> CH3COONa + H2O}"}</code>.
          </p>
        ) : (
          <div className="space-y-2">
            {keyEquations.map((eq, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={eq}
                  onChange={(e) =>
                    setKeyEquations((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder="\ce{2Fe + 3Cl2 ->[t^\circ] 2FeCl3}"
                  className="flex-1 h-9 px-3 rounded-lg bg-surface border border-line text-xs font-code text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setKeyEquations((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Xóa phương trình"
                  className="p-2 rounded-lg hover:bg-phenol-soft text-ink-muted hover:text-phenol-ink cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Thuật ngữ IUPAC trong bài */}
      <div className="p-3.5 rounded-2xl bg-subtle border border-line space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Atom className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Thuật ngữ IUPAC ({iupacGlossary.length})</span>
          </div>
          <button
            type="button"
            onClick={() =>
              setIupacGlossary((prev) => [...prev, { old: "", iupac: "", pronunciation: "" }])
            }
            className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong text-xs font-semibold text-accent-ink inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm thuật ngữ</span>
          </button>
        </div>

        {iupacGlossary.length === 0 ? (
          <p className="text-xs text-ink-muted italic">
            Chưa có thuật ngữ IUPAC nào cho bài giảng này.
          </p>
        ) : (
          <div className="space-y-2">
            {iupacGlossary.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-1.5 items-center bg-surface p-2 rounded-xl border border-line"
              >
                <input
                  type="text"
                  value={item.old}
                  onChange={(e) =>
                    setIupacGlossary((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, old: e.target.value } : row))
                    )
                  }
                  placeholder="Tên cũ"
                  className="col-span-4 h-8 px-2 rounded-lg bg-canvas border border-line text-xs text-ink focus:border-accent focus:outline-none"
                />
                <input
                  type="text"
                  value={item.iupac}
                  onChange={(e) =>
                    setIupacGlossary((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, iupac: e.target.value } : row))
                    )
                  }
                  placeholder="Tên IUPAC"
                  className="col-span-4 h-8 px-2 rounded-lg bg-canvas border border-line text-xs text-ink focus:border-accent focus:outline-none"
                />
                <input
                  type="text"
                  value={item.pronunciation}
                  onChange={(e) =>
                    setIupacGlossary((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, pronunciation: e.target.value } : row
                      )
                    )
                  }
                  placeholder="Phát âm IPA"
                  className="col-span-3 h-8 px-2 rounded-lg bg-canvas border border-line text-xs font-code text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIupacGlossary((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Xóa thuật ngữ"
                  className="col-span-1 h-8 flex items-center justify-center rounded-lg hover:bg-phenol-soft text-ink-muted hover:text-phenol-ink cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Mẹo giải nhanh theo Định luật Bảo toàn */}
      <div className="p-3.5 rounded-2xl bg-subtle border border-line space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Lightbulb className="w-3.5 h-3.5 text-warning shrink-0" />
            <span>Mẹo Bảo toàn ({conservationTips.length})</span>
          </div>
          <button
            type="button"
            onClick={() => setConservationTips((prev) => [...prev, ""])}
            className="px-2.5 py-1 rounded-lg bg-surface hover:bg-accent-soft border border-line-strong text-xs font-semibold text-accent-ink inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm mẹo</span>
          </button>
        </div>

        {conservationTips.length === 0 ? (
          <p className="text-xs text-ink-muted italic">
            Chưa có mẹo giải nhanh (Bảo toàn electron, khối lượng, nguyên tố, điện tích).
          </p>
        ) : (
          <div className="space-y-2">
            {conservationTips.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={tip}
                  onChange={(e) =>
                    setConservationTips((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder="VD: Bảo toàn khối lượng: m_ester + m_NaOH = m_muối + m_alcohol"
                  className="flex-1 px-3 py-2 rounded-lg bg-surface border border-line text-xs text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setConservationTips((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Xóa mẹo bảo toàn"
                  className="p-2 rounded-lg hover:bg-phenol-soft text-ink-muted hover:text-phenol-ink cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
