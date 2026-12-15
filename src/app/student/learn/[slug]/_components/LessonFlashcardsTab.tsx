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
    <div className="rounded-3xl bg-surface border border-line p-6 sm:p-8 space-y-6">
      <div className="border-b border-line pb-4">
        <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
          <Layers className="w-5 h-5 text-accent shrink-0" />
          Thẻ ghi nhớ 2 mặt (Flashcards)
        </h3>
        <p className="text-sm text-ink-secondary mt-0.5">
          Bấm vào thẻ để lật mặt sau và kiểm tra khả năng ghi nhớ công thức, danh pháp IUPAC.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card, idx) => {
          const isFlipped = Boolean(flippedCards[idx]);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onToggleFlip(idx)}
              className={`min-h-48 rounded-2xl p-5 border transition-colors cursor-pointer flex flex-col justify-between text-left select-none ${
                isFlipped
                  ? "bg-accent-soft border-accent"
                  : "bg-subtle border-line hover:border-line-strong"
              }`}
            >
              <div className="w-full flex items-center justify-between text-xs font-medium">
                <span className="px-2 py-0.5 rounded-md bg-surface border border-line text-accent-ink font-semibold">
                  {card.tag}
                </span>
                <span className="text-ink-muted">
                  {isFlipped ? "Đáp án" : "Câu hỏi"}
                </span>
              </div>

              <div className="w-full my-auto py-4 text-sm leading-relaxed text-center font-semibold">
                {isFlipped ? (
                  <div className="text-accent-ink">
                    <ChemFormula content={card.back} />
                  </div>
                ) : (
                  <div className="text-ink">{card.front}</div>
                )}
              </div>

              <div className="w-full text-xs text-center text-ink-muted">
                {isFlipped ? "Bấm để quay lại câu hỏi" : "Bấm để xem đáp án"}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
