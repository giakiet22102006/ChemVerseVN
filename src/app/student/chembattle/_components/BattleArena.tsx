"use client";

import React from "react";
import {
  Zap,
  Flame,
  Timer,
  User,
  CheckCircle2,
  XCircle,
  LogOut,
  Lightbulb,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { GameMode } from "../_data/battle-questions";

export interface ArenaQuestionView {
  question: string;
  options: string[];
}

interface BattleArenaProps {
  gameMode: GameMode;
  roomCode: string;
  currentQIndex: number;
  currentQ: ArenaQuestionView;
  timeLeft: number;
  playerHp: number;
  botHp: number;
  playerScore: number;
  botScore: number;
  comboStreak: number;
  activeOpponentName: string;
  activeOpponentAvatar: string;
  selectedOption: number | null;
  isAnswerRevealed: boolean;
  isSubmittingAnswer?: boolean;
  revealedCorrectIndex: number | null;
  revealedExplanation: string | null;
  battleLogs: string[];
  onPlayerAnswer: (idx: number) => void;
  onExitMatch: () => void;
}

export function BattleArena({
  gameMode,
  roomCode,
  currentQIndex,
  currentQ,
  timeLeft,
  playerHp,
  botHp,
  playerScore,
  botScore,
  comboStreak,
  activeOpponentName,
  activeOpponentAvatar,
  selectedOption,
  isAnswerRevealed,
  isSubmittingAnswer = false,
  revealedCorrectIndex,
  revealedExplanation,
  battleLogs,
  onPlayerAnswer,
  onExitMatch,
}: BattleArenaProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Health Bars & Live Timer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center surface-card rounded-3xl p-5">
        {/* Player Bar */}
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-copper-ink min-w-0">
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">Bạn (Thí sinh)</span>
            </span>
            <span className="text-ink shrink-0 whitespace-nowrap tabular-nums">
              {playerHp}/100 HP
            </span>
          </div>
          <div className="h-3.5 bg-subtle rounded-full overflow-hidden p-0.5 border border-line">
            <div
              className="h-full bg-copper rounded-full transition-[width] duration-300"
              style={{ width: `${playerHp}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
            <span>
              Điểm: <strong className="text-copper-ink font-semibold">{playerScore}</strong>
            </span>
            {comboStreak >= 2 && (
              <span className="text-sodium-ink font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-sodium shrink-0" />
                Streak {comboStreak} (x{comboStreak >= 5 ? 3 : 2})
              </span>
            )}
          </div>
        </div>

        {/* Timer Center */}
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sodium-soft border border-sodium/30 text-sodium-ink font-display font-bold text-xl tabular-nums">
            <Timer className="w-5 h-5 shrink-0" />
            <span>{timeLeft}s</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted tabular-nums">
              {gameMode === "pvp"
                ? `Phòng ${roomCode} · Câu ${currentQIndex + 1}`
                : `Câu hỏi ${currentQIndex + 1}`}
            </span>
            <button
              type="button"
              onClick={onExitMatch}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-subtle hover:bg-phenol-soft border border-line hover:border-phenol/30 text-xs text-ink-secondary hover:text-phenol-ink font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3 shrink-0" />
              <span>Thoát trận</span>
            </button>
          </div>
        </div>

        {/* Opponent Bar */}
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-phenol-ink min-w-0">
              <span className="w-6 h-6 rounded-md bg-phenol-soft border border-phenol/25 text-phenol-ink text-[11px] font-display font-bold flex items-center justify-center shrink-0">
                {activeOpponentAvatar}
              </span>
              <span className="truncate">{activeOpponentName}</span>
            </span>
            <span className="text-ink shrink-0 whitespace-nowrap tabular-nums">
              {botHp}/100 HP
            </span>
          </div>
          <div className="h-3.5 bg-subtle rounded-full overflow-hidden p-0.5 border border-line">
            <div
              className="h-full bg-phenol rounded-full transition-[width] duration-300"
              style={{ width: `${botHp}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
            <span>
              Điểm đối thủ: <strong className="text-phenol-ink font-semibold">{botScore}</strong>
            </span>
            <span className="text-phenol-ink font-semibold text-xs">
              {gameMode === "pvp" ? "PVP trực tiếp" : "AI"}
            </span>
          </div>
        </div>
      </div>

      {/* Question Box */}
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-accent-ink">
            Câu hỏi đối kháng
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-ink leading-relaxed">
            <ChemFormula content={currentQ.question} className="font-bold" />
          </h3>
        </div>

        {/* 4 Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQ.options.map((opt, idx) => {
            let btnStyle =
              "bg-surface border-line-strong hover:border-accent hover:bg-accent-soft/40 text-ink";

            if (isAnswerRevealed) {
              if (revealedCorrectIndex !== null && idx === revealedCorrectIndex) {
                btnStyle = "bg-success-soft border-success text-success-ink font-semibold";
              } else if (idx === selectedOption) {
                btnStyle = "bg-phenol-soft border-phenol text-phenol-ink font-semibold";
              } else {
                btnStyle = "bg-subtle/60 border-line text-ink-muted opacity-60";
              }
            } else if (isSubmittingAnswer && idx === selectedOption) {
              btnStyle = "bg-accent-soft border-accent text-accent-ink font-semibold";
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswerRevealed || isSubmittingAnswer}
                onClick={() => onPlayerAnswer(idx)}
                className={`p-4 rounded-2xl border text-left text-sm sm:text-base transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-subtle border border-line font-semibold text-xs text-accent-ink flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="min-w-0">
                    <ChemFormula content={opt} />
                  </span>
                </span>
                {isAnswerRevealed && revealedCorrectIndex !== null && idx === revealedCorrectIndex && (
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                )}
                {isAnswerRevealed &&
                  idx === selectedOption &&
                  revealedCorrectIndex !== null &&
                  idx !== revealedCorrectIndex && (
                    <XCircle className="w-5 h-5 text-phenol shrink-0" />
                  )}
              </button>
            );
          })}
        </div>

        {isAnswerRevealed && revealedExplanation && (
          <div className="p-4 rounded-2xl bg-copper-soft border border-copper/25 text-ink text-sm flex items-start gap-2.5 animate-panel-in">
            <Lightbulb className="w-4 h-4 text-copper-ink shrink-0 mt-0.5" />
            <div>
              <strong className="text-copper-ink font-semibold">Giải thích nhanh: </strong>
              <ChemFormula content={revealedExplanation} />
            </div>
          </div>
        )}
      </div>

      {/* Activity Ticker */}
      <div className="surface-card p-4 text-xs space-y-1.5">
        <div className="font-semibold text-ink-secondary flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-sodium shrink-0" />
          <span>Nhật ký trận đấu</span>
        </div>
        {battleLogs.map((log, i) => (
          <div key={i} className="text-ink-secondary text-xs truncate">
            {log}
          </div>
        ))}
      </div>
    </div>
  );
}
