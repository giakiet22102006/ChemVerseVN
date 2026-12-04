"use client";

import React from "react";
import {
  Trophy,
  Shield,
  RefreshCw,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import type { GameMode } from "../_data/battle-questions";

interface BattleGameOverProps {
  didWinMatch: boolean;
  gameMode: GameMode;
  isHost: boolean;
  activeOpponentName: string;
  playerScore: number;
  playerHp: number;
  botScore: number;
  botHp: number;
  earnedXp: number;
  onRematch: () => void;
  onReturnLobby: () => void;
}

export function BattleGameOver({
  didWinMatch,
  gameMode,
  isHost,
  activeOpponentName,
  playerScore,
  playerHp,
  botScore,
  botHp,
  earnedXp,
  onRematch,
  onReturnLobby,
}: BattleGameOverProps) {
  return (
    <div className="max-w-xl mx-auto rounded-3xl bg-slate-900/95 border border-slate-800 p-6 sm:p-8 space-y-6 text-center shadow-2xl animate-in zoom-in-95">
      {didWinMatch ? (
        <div className="space-y-3">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-emerald-400 mx-auto flex items-center justify-center text-slate-900 shadow-xl shadow-amber-500/20">
            <Trophy className="w-10 h-10 animate-bounce" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            🎉 BẠN ĐÃ CHIẾN THẮNG!
          </h2>
          <p className="text-sm text-emerald-400 font-semibold">
            {gameMode === "pvp"
              ? `Bạn đã vượt qua ${activeOpponentName}!`
              : "Bạn đã áp đảo AI bằng kiến thức hóa học chuẩn xác!"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="w-20 h-20 rounded-3xl bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center text-slate-400">
            <Shield className="w-10 h-10" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            TRẬN ĐẤU KẾT THÚC
          </h2>
          <p className="text-sm text-slate-400">
            {gameMode === "pvp"
              ? `${activeOpponentName} đã thắng trận này. Hãy tái đấu để phục thù!`
              : "Luyện thêm vài trận nữa để khắc chế các bẫy câu hỏi nhé!"}
          </p>
        </div>
      )}

      {/* Scores Overview */}
      <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700 text-left">
        <div className="min-w-0">
          <div className="text-[11px] text-slate-400 truncate">Điểm của bạn</div>
          <div className="text-2xl font-black text-teal-400">{playerScore}</div>
          <div className="text-[11px] text-slate-400 mt-1">HP: {playerHp}%</div>
        </div>
        <div className="min-w-0">
          <div className="text-[11px] text-slate-400 truncate">{activeOpponentName}</div>
          <div className="text-2xl font-black text-rose-400">{botScore}</div>
          <div className="text-[11px] text-slate-400 mt-1">HP: {botHp}%</div>
        </div>
      </div>

      {/* Reward Alert */}
      <div className="p-4 rounded-2xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-[#00F5D4] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          <span className="font-bold text-sm">Phần thưởng thi đấu</span>
        </div>
        <div className="text-lg font-black">+{earnedXp} XP Nguyên Tố</div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        {gameMode === "pvp" && !isHost ? (
          <div className="flex-1 py-3.5 px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
            <span>Chờ chủ phòng bấm Tái Đấu...</span>
          </div>
        ) : (
          <button
            onClick={onRematch}
            className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Tái Đấu Ngay</span>
          </button>
        )}
        <button
          onClick={onReturnLobby}
          className="flex-1 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition cursor-pointer"
        >
          Về Phòng Chờ
        </button>
      </div>
    </div>
  );
}
