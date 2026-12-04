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
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import type { ChemQuestion, GameMode } from "../_data/battle-questions";

interface BattleArenaProps {
  gameMode: GameMode;
  roomCode: string;
  currentQIndex: number;
  currentQ: ChemQuestion;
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
  battleLogs,
  onPlayerAnswer,
  onExitMatch,
}: BattleArenaProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Health Bars & Live Timer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-900/95 border border-slate-800 rounded-3xl p-5 shadow-2xl">
        {/* Player Bar */}
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-teal-400 min-w-0">
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">Bạn (Thí sinh)</span>
            </span>
            <span className="text-white shrink-0 whitespace-nowrap">{playerHp}/100 HP</span>
          </div>
          <div className="h-3.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${playerHp}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Điểm: <strong className="text-teal-400">{playerScore}</strong></span>
            {comboStreak >= 2 && (
              <span className="text-amber-400 font-extrabold flex items-center gap-1 animate-pulse">
                <Flame className="w-3.5 h-3.5" />
                Streak {comboStreak} (x{comboStreak >= 5 ? 3 : 2})
              </span>
            )}
          </div>
        </div>

        {/* Timer Center */}
        <div className="flex flex-col items-center justify-center text-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 font-black text-xl shadow-lg">
            <Timer className="w-5 h-5 animate-spin-slow" />
            <span>{timeLeft}s</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {gameMode === "pvp" ? `Phòng ${roomCode} • Câu ${currentQIndex + 1}` : `Câu hỏi ${currentQIndex + 1}`}
            </span>
            <button
              type="button"
              onClick={onExitMatch}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-[11px] text-slate-300 hover:text-rose-300 font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Thoát trận</span>
            </button>
          </div>
        </div>

        {/* Opponent Bar */}
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-rose-400 min-w-0">
              <span className="text-sm shrink-0">{activeOpponentAvatar}</span>
              <span className="truncate">{activeOpponentName}</span>
            </span>
            <span className="text-white shrink-0 whitespace-nowrap">{botHp}/100 HP</span>
          </div>
          <div className="h-3.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${botHp}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Điểm đối thủ: <strong className="text-rose-400">{botScore}</strong></span>
            <span className="text-rose-400 font-mono text-[10px]">{gameMode === "pvp" ? "LIVE PVP" : "AI"}</span>
          </div>
        </div>
      </div>

      {/* Question Box */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="space-y-2">
          <div className="text-xs uppercase font-extrabold tracking-wider text-rose-400">
            Câu hỏi đối kháng:
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            <ChemFormula content={currentQ.question} className="font-bold" />
          </h3>
        </div>

        {/* 4 Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQ.options.map((opt, idx) => {
            let btnStyle = "bg-slate-800/80 border-slate-700/80 hover:bg-slate-700/80 text-slate-200";

            if (isAnswerRevealed) {
              if (idx === currentQ.correctIndex) {
                btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold shadow-lg shadow-emerald-500/20";
              } else if (idx === selectedOption) {
                btnStyle = "bg-rose-500/20 border-rose-500 text-rose-300 font-bold";
              } else {
                btnStyle = "bg-slate-800/30 border-slate-800 text-slate-500 opacity-50";
              }
            }

            return (
              <button
                key={idx}
                disabled={isAnswerRevealed}
                onClick={() => onPlayerAnswer(idx)}
                className={`p-4 rounded-2xl border text-left text-sm transition transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-900/90 border border-slate-700 font-mono font-bold text-xs text-[#00F5D4] flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="min-w-0">
                    <ChemFormula content={opt} />
                  </span>
                </span>
                {isAnswerRevealed && idx === currentQ.correctIndex && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                {isAnswerRevealed && idx === selectedOption && idx !== currentQ.correctIndex && (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {isAnswerRevealed && (
          <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs animate-in fade-in">
            <strong>💡 Giải thích nhanh:</strong>{" "}
            <ChemFormula content={currentQ.explanation} />
          </div>
        )}
      </div>

      {/* Activity Ticker */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-xs space-y-1.5">
        <div className="font-semibold text-slate-400 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Nhật ký trận đấu realtime:</span>
        </div>
        {battleLogs.map((log, i) => (
          <div key={i} className="text-slate-300 font-mono text-[11px] truncate">
            {log}
          </div>
        ))}
      </div>
    </div>
  );
}
