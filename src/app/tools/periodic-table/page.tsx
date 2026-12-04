"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { ALL_118_ELEMENTS, ChemicalElement } from "@/lib/chem-data/elements";
import { ElementDetailPanel } from "./_components/ElementDetailPanel";
import { DisplayProperty, PeriodicFilterHeader } from "./_components/PeriodicFilterHeader";
import { PeriodicTableGrid } from "./_components/PeriodicTableGrid";

const ELEMENT_STATE_LABELS: Record<string, string> = {
  solid: "Thể Rắn",
  liquid: "Thể Lỏng",
  gas: "Thể Khí",
  artificial: "Nhân tạo",
  unknown: "Chưa xác định",
};

export default function PeriodicTablePage() {
  const [selectedElement, setSelectedElement] = useState<ChemicalElement | null>(null);
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedState, setSelectedState] = useState<string>("all");
  const [displayProperty, setDisplayProperty] = useState<DisplayProperty>("mass");
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Mặc định chọn Sodium (Na) cho khung desktop; không tự mở modal trên mobile
  useEffect(() => {
    const na = ALL_118_ELEMENTS.find((e) => e.symbol === "Na");
    if (na) setSelectedElement(na);
  }, []);

  // Đóng modal chi tiết trên mobile bằng phím Escape
  useEffect(() => {
    if (!isMobileDetailOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileDetailOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileDetailOpen]);

  const handleSelectElement = (cell: ChemicalElement) => {
    setSelectedElement(cell);
    setIsMobileDetailOpen(true);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedState("all");
  };

  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.85;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const filteredElementsMap = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<number, boolean>();

    ALL_118_ELEMENTS.forEach((el) => {
      const matchSearch =
        !q ||
        el.symbol.toLowerCase().includes(q) ||
        el.iupacName.toLowerCase().includes(q) ||
        el.vietnameseOldName.toLowerCase().includes(q) ||
        el.z.toString() === q;

      const matchCategory = selectedCategory === "all" || el.category === selectedCategory;
      const matchState = selectedState === "all" || el.state === selectedState;

      map.set(el.z, matchSearch && matchCategory && matchState);
    });

    return map;
  }, [searchQuery, selectedCategory, selectedState]);

  const matchingCount = useMemo(() => {
    let count = 0;
    filteredElementsMap.forEach((isMatch) => {
      if (isMatch) count++;
    });
    return count;
  }, [filteredElementsMap]);

  const mainGrid = useMemo(() => {
    const grid: Array<Array<ChemicalElement | null>> = Array.from({ length: 7 }, () =>
      Array.from({ length: 18 }, () => null)
    );

    ALL_118_ELEMENTS.forEach((el) => {
      if (el.z >= 57 && el.z <= 71) return;
      if (el.z >= 89 && el.z <= 103) return;

      const rowIndex = el.period - 1;
      const colIndex = el.group - 1;
      if (rowIndex >= 0 && rowIndex < 7 && colIndex >= 0 && colIndex < 18) {
        grid[rowIndex][colIndex] = el;
      }
    });

    return grid;
  }, []);

  const lanthanides = useMemo(() => ALL_118_ELEMENTS.filter((el) => el.z >= 57 && el.z <= 71), []);
  const actinides = useMemo(() => ALL_118_ELEMENTS.filter((el) => el.z >= 89 && el.z <= 103), []);

  return (
    <div className="min-h-screen pb-20">
      <PeriodicFilterHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        displayProperty={displayProperty}
        setDisplayProperty={setDisplayProperty}
        selectedState={selectedState}
        setSelectedState={setSelectedState}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
      />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 py-6 space-y-6">
        <PeriodicTableGrid
          matchingCount={matchingCount}
          mainGrid={mainGrid}
          lanthanides={lanthanides}
          actinides={actinides}
          filteredElementsMap={filteredElementsMap}
          selectedElement={selectedElement}
          displayProperty={displayProperty}
          onSelectElement={handleSelectElement}
          onResetFilters={handleResetFilters}
        />

        {/* Desktop Detail Card (>= lg) */}
        {selectedElement && (
          <section className="hidden lg:block lab-glass-card rounded-3xl p-6 md:p-8 border border-[#00F5D4]/40 relative overflow-hidden transition-all duration-300">
            <ElementDetailPanel
              element={selectedElement}
              stateLabels={ELEMENT_STATE_LABELS}
              isSpeaking={isSpeaking}
              onSpeak={handleSpeak}
            />
          </section>
        )}

        {/* Mobile Modal / Bottom Sheet (< lg) */}
        {selectedElement && isMobileDetailOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chi tiết nguyên tố ${selectedElement.iupacName}`}
            className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setIsMobileDetailOpen(false)}
          >
            <div
              className="lab-glass-card w-full max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 border border-[#00F5D4]/40 relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-20 flex justify-end pb-2">
                <button
                  type="button"
                  onClick={() => setIsMobileDetailOpen(false)}
                  aria-label="Đóng chi tiết nguyên tố"
                  className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5 shrink-0" />
                </button>
              </div>
              <ElementDetailPanel
                element={selectedElement}
                stateLabels={ELEMENT_STATE_LABELS}
                isSpeaking={isSpeaking}
                onSpeak={handleSpeak}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
