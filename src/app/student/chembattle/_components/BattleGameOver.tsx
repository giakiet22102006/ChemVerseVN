"use client";

import React from "react";
import {
  Trophy,
  Shield,
  RefreshCw,
  Award,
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
    <div className="max-w-xl mx-auto surface-card rounded-3xl p-6 sm:p-8 space-y-6 text-center animate-panel-in">
      {didWinMatch ? (
        <div className="space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-success-soft border border-success/30 mx-auto flex items-center justify-center text-success-ink">
            <Trophy className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Bạn đã chiến thắng
          </h2>
          <p className="text-sm text-success-ink font-medium">
            {gameMode === "pvp"
              ? `Bạn đã vượt qua ${activeOpponentName}.`
              : "Bạn đã vượt qua AI với độ chính xác cao."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-subtle border border-line mx-auto flex items-center justify-center text-ink-secondary">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Trận đấu kết thúc
          </h2>
          <p className="text-sm text-ink-secondary">
            {gameMode === "pvp"
              ? `${activeOpponentName} đã thắng trận này. Bạn có thể tái đấu ngay.`
              : "Luyện thêm vài trận để nắm vững các bẫy câu hỏi Đúng/Sai."}
          </p>
        </div>
      )}

      {/* Scores Overview */}
      <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-subtle border border-line text-left tabular-nums">
        <div className="min-w-0">
          <div className="text-xs text-ink-muted truncate">Điểm của bạn</div>
          <div className="font-display text-2xl font-bold text-copper-ink mt-0.5">
            {playerScore}
          </div>
          <div className="text-xs text-ink-secondary mt-1">HP còn lại: {playerHp}%</div>
        </div>
        <div className="min-w-0">
          <div className="text-xs text-ink-muted truncate">{activeOpponentName}</div>
          <div className="font-display text-2xl font-bold text-phenol-ink mt-0.5">
            {botScore}
          </div>
          <div className="text-xs text-ink-secondary mt-1">HP còn lại: {botHp}%</div>
        </div>
      </div>

      {/* Reward Alert */}
      <div className="p-4 rounded-2xl bg-sodium-soft border border-sodium/30 text-sodium-ink flex items-center justify-between tabular-nums">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 shrink-0" />
          <span className="font-semibold text-sm">Phần thưởng thi đấu</span>
        </div>
        <div className="font-display text-lg font-bold">+{earnedXp} XP</div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        {gameMode === "pvp" && !isHost ? (
          <div className="flex-1 py-3 px-4 rounded-xl bg-subtle border border-line text-ink-secondary font-semibold text-xs sm:text-sm flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-accent shrink-0" />
            <span>Chờ chủ phòng bấm tái đấu...</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onRematch}
            className="btn-primary flex-1 text-sm"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Tái đấu ngay</span>
          </button>
        )}
        <button
          type="button"
          onClick={onReturnLobby}
          className="btn-secondary flex-1 text-sm"
        >
          Về phòng chờ
        </button>
      </div>
    </div>
  );
}
