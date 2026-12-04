"use client";

import React from "react";
import { Swords, Bot, Volume2, VolumeX, Users } from "lucide-react";
import type { GameMode } from "../_data/battle-questions";

interface BattleHeaderProps {
  gameState: "lobby" | "waiting-room" | "playing" | "gameover";
  gameMode: GameMode;
  onSelectGameMode: (mode: GameMode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  roomError: string | null;
  onDismissError: () => void;
}

export function BattleHeader({
  gameState,
  gameMode,
  onSelectGameMode,
  soundEnabled,
  onToggleSound,
  roomError,
  onDismissError,
}: BattleHeaderProps) {
  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/60 border border-rose-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-semibold uppercase tracking-wider">
              <Swords className="w-4 h-4 animate-bounce" />
              Đấu Trường Hóa Học Đối Kháng THPT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              ChemBattle{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-400">
                1v1 Live Arena
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Thi đấu giải nhanh Hóa học 60 giây. Đấu với AI thông minh hoặc Tạo phòng thách đấu trực tiếp cùng bạn bè!
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={onToggleSound}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700 hover:bg-slate-700 text-xs text-slate-300 transition cursor-pointer"
              title="Bật/Tắt hiệu ứng âm thanh thi đấu"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-teal-400" />
                  <span className="text-teal-400 font-semibold">Âm thanh: Bật</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-slate-500" />
                  <span className="text-slate-400">Âm thanh: Tắt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {gameState === "lobby" && (
          <div className="flex flex-wrap gap-2 pt-5 border-t border-slate-800/80 mt-5">
            <button
              type="button"
              onClick={() => onSelectGameMode("bot")}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                gameMode === "bot"
                  ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30 font-black"
                  : "bg-slate-800/60 text-slate-400 hover:text-white"
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>Đấu Với AI (Luyện Tập)</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectGameMode("pvp")}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-2 cursor-pointer ${
                gameMode === "pvp"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30 font-black"
                  : "bg-slate-800/60 text-slate-400 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Tạo Phòng Đấu 1v1 Với Bạn Học (PVP)</span>
            </button>
          </div>
        )}
      </div>

      {roomError && (
        <div className="max-w-2xl mx-auto p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500 text-rose-300 text-xs font-semibold flex items-center justify-between">
          <span>⚠️ {roomError}</span>
          <button onClick={onDismissError} className="text-rose-400 font-bold ml-2">
            ✕
          </button>
        </div>
      )}
    </>
  );
}
