"use client";

import React from "react";
import { AlertTriangle, Swords, Bot, Volume2, VolumeX, Users, X } from "lucide-react";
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
      <div className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                ChemBattle 1v1
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sodium-soft border border-sodium/25 text-sodium-ink text-xs font-semibold">
                <Swords className="w-3.5 h-3.5 shrink-0" />
                <span>Đấu trường hóa học THPT</span>
              </span>
            </div>
            <p className="text-sm text-ink-secondary">
              Thi đấu giải nhanh Hóa học trong 60 giây. Luyện tập với AI hoặc tạo phòng thách đấu trực tiếp cùng bạn học.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="btn-secondary text-xs py-2 px-3.5 min-h-10"
              title="Bật/Tắt hiệu ứng âm thanh thi đấu"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-copper shrink-0" />
                  <span>Âm thanh: Bật</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-ink-muted shrink-0" />
                  <span className="text-ink-muted">Âm thanh: Tắt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {gameState === "lobby" && (
          <div
            role="tablist"
            aria-label="Chế độ thi đấu ChemBattle"
            className="flex flex-wrap gap-2 pt-5 border-t border-line mt-5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={gameMode === "bot"}
              onClick={() => onSelectGameMode("bot")}
              className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 cursor-pointer border ${
                gameMode === "bot"
                  ? "bg-accent text-white border-accent"
                  : "bg-subtle text-ink-secondary hover:text-ink border-line"
              }`}
            >
              <Bot className="w-4 h-4 shrink-0" />
              <span>Đấu với AI (Luyện tập)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={gameMode === "pvp"}
              onClick={() => onSelectGameMode("pvp")}
              className={`px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2 cursor-pointer border ${
                gameMode === "pvp"
                  ? "bg-accent text-white border-accent"
                  : "bg-subtle text-ink-secondary hover:text-ink border-line"
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Tạo phòng đấu 1v1 với bạn học (PVP)</span>
            </button>
          </div>
        )}
      </div>

      {roomError && (
        <div
          role="alert"
          className="max-w-2xl mx-auto p-3.5 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{roomError}</span>
          </span>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Đóng thông báo lỗi"
            className="p-1 rounded-lg hover:bg-phenol/15 text-phenol-ink cursor-pointer transition-colors"
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </>
  );
}
