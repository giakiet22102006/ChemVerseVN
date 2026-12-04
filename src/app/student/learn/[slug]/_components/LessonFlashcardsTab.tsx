"use client";

import React from "react";
import { Layers } from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { type FlashcardItem } from "../_data/types";

interface LessonFlashcardsTabProps {
  cards: FlashcardItem[];
  flippedCards: Record<number, boolean>;
  onToggleFlip: (idx: number) => void;
}

export function LessonFlashcardsTab({
  cards,
  flippedCards,
  onToggleFlip,
}: LessonFlashcardsTabProps) {
  return (
    <div className="rounded-3xl lab-glass-card border border-sky-500/30 p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-800/80 pb-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-sky-400 shrink-0" />
          Thẻ Ghi Nhớ Tương Tác 2 Mặt (Spaced Repetition Flashcards)
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Bấm vào thẻ để lật mặt sau và kiểm tra khả năng ghi nhớ công thức, danh pháp IUPAC.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, idx) => {
          const isFlipped = Boolean(flippedCards[idx]);

          return (
            <div
              key={idx}
              onClick={() => onToggleFlip(idx)}
              className={`min-h-48 rounded-2xl p-5 border transition-all duration-500 cursor-pointer flex flex-col justify-between select-none shadow-lg ${
                isFlipped
                  ? "bg-slate-900 border-[#00F5D4]/60 shadow-[#00F5D4]/10"
                  : "bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:-translate-y-1"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono font-bold">
                <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300">
                  {card.tag}
                </span>
                <span className="text-slate-500">
                  {isFlipped ? "Đáp án" : "Câu hỏi (Bấm lật)"}
                </span>
              </div>

              <div className="my-auto text-xs leading-relaxed text-center font-semibold">
                {isFlipped ? (
                  <div className="text-[#00F5D4]">
                    <ChemFormula content={card.back} />
                  </div>
                ) : (
                  <div className="text-white">{card.front}</div>
                )}
              </div>

              <div className="text-[10px] text-center font-mono text-slate-500">
                {isFlipped ? "Bấm để quay lại câu hỏi" : "Bấm để xem đáp án"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
