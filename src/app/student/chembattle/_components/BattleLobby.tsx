"use client";

import React from "react";
import {
  Swords,
  RefreshCw,
  ArrowRight,
  Bot,
  Play,
  Users,
  Copy,
  DoorOpen,
  LogOut,
  User,
  Clock,
} from "lucide-react";
import {
  BOT_CONFIGS,
  type BotDifficulty,
  type GameMode,
  type RoomPlayerSummary,
} from "../_data/battle-questions";

interface BattleLobbyProps {
  gameState: "lobby" | "waiting-room";
  gameMode: GameMode;
  difficulty: BotDifficulty;
  onSelectDifficulty: (level: BotDifficulty) => void;
  onStartSolo: () => void;
  inputRoomCode: string;
  onInputRoomCodeChange: (val: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  roomCode: string;
  copiedLink: boolean;
  onCopyInviteLink: () => void;
  roomPlayers: RoomPlayerSummary[];
  isHost: boolean;
  onHostStart: () => void;
  onLeaveRoom: () => void;
}

export function BattleLobby({
  gameState,
  gameMode,
  difficulty,
  onSelectDifficulty,
  onStartSolo,
  inputRoomCode,
  onInputRoomCodeChange,
  onCreateRoom,
  onJoinRoom,
  roomCode,
  copiedLink,
  onCopyInviteLink,
  roomPlayers,
  isHost,
  onHostStart,
  onLeaveRoom,
}: BattleLobbyProps) {
  if (gameState === "lobby" && gameMode === "bot") {
    return (
      <div className="max-w-2xl mx-auto surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-sodium-soft border border-sodium/25 mx-auto flex items-center justify-center text-sodium-ink">
            <Bot className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
            Chọn mức độ thử thách AI
          </h2>
          <p className="text-sm text-ink-secondary">
            Rèn phản xạ nhận biết chất và các bẫy trắc nghiệm Đúng/Sai THPT 2025.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(["easy", "medium", "hard"] as BotDifficulty[]).map((level) => {
            const active = difficulty === level;
            const bot = BOT_CONFIGS[level];
            const badgeStyle =
              level === "easy"
                ? "bg-success-soft text-success-ink border-success/25"
                : level === "medium"
                  ? "bg-warning-soft text-warning-ink border-warning/25"
                  : "bg-phenol-soft text-phenol-ink border-phenol/25";
            return (
              <button
                key={level}
                type="button"
                onClick={() => onSelectDifficulty(level)}
                className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                  active
                    ? "bg-accent-soft border-accent ring-1 ring-accent text-ink"
                    : "bg-subtle/60 border-line text-ink-secondary hover:bg-subtle hover:border-line-strong"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl border font-display font-bold text-sm flex items-center justify-center mb-3 ${badgeStyle}`}
                >
                  {bot.avatar}
                </div>
                <div className="font-semibold text-sm text-ink">{bot.name}</div>
                <div className="text-xs text-ink-muted mt-1.5 tabular-nums space-y-0.5">
                  <div>Tốc độ: ~{bot.speed}s/câu</div>
                  <div>Tỉ lệ đúng: {Math.round(bot.accuracy * 100)}%</div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onStartSolo}
          className="btn-primary w-full py-3.5 text-base tabular-nums"
        >
          <Play className="w-5 h-5 fill-current shrink-0" />
          <span>Vào trận Solo ngay (60s)</span>
        </button>
      </div>
    );
  }

  if (gameState === "lobby" && gameMode === "pvp") {
    return (
      <div className="max-w-2xl mx-auto surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-accent-soft border border-accent/25 mx-auto flex items-center justify-center text-accent-ink">
            <Users className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
            Đấu trường 1v1 cùng bạn học
          </h2>
          <p className="text-sm text-ink-secondary">
            Tạo phòng đấu hoặc nhập mã phòng của bạn bè để so tài kiến thức Hóa học.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Box 1: Tạo phòng */}
          <div className="p-5 rounded-2xl bg-subtle/60 border border-line flex flex-col justify-between space-y-4">
            <div>
              <div className="text-ink font-semibold text-sm flex items-center gap-1.5">
                <DoorOpen className="w-4 h-4 text-accent shrink-0" />
                <span>Cách 1: Tạo phòng mới</span>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary mt-1.5">
                Nhận mã phòng 6 ký tự để gửi cho bạn cùng lớp vào thách đấu.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateRoom}
              className="btn-primary w-full text-sm"
            >
              <DoorOpen className="w-4 h-4 shrink-0" />
              <span>Tạo phòng ngay</span>
            </button>
          </div>

          {/* Box 2: Tham gia phòng */}
          <div className="p-5 rounded-2xl bg-subtle/60 border border-line flex flex-col justify-between space-y-4">
            <div>
              <div className="text-ink font-semibold text-sm flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-sodium shrink-0" />
                <span>Cách 2: Tham gia phòng</span>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary mt-1.5">
                Nhập mã phòng do bạn bè chia sẻ để vào thi đấu.
              </p>
            </div>
            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Nhập mã (VD: CB4892)"
                aria-label="Mã phòng ChemBattle"
                value={inputRoomCode}
                onChange={(e) => onInputRoomCodeChange(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted font-code text-center tracking-widest text-sm focus:outline-none focus:border-accent uppercase"
              />
              <button
                type="button"
                onClick={onJoinRoom}
                className="btn-secondary w-full text-sm"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>Vào phòng</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto surface-card rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-soft border border-warning/25 text-warning-ink text-xs font-semibold">
          Phòng đấu đang chờ
        </span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Mã phòng:{" "}
          <span className="text-accent-ink font-code tracking-widest">{roomCode}</span>
        </h2>
        <p className="text-sm text-ink-secondary">
          Chia sẻ mã phòng hoặc đường dẫn bên dưới cho đối thủ của bạn.
        </p>
      </div>

      {/* Copy link bar */}
      <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-subtle border border-line">
        <input
          readOnly
          aria-label="Đường dẫn mời vào phòng"
          value={
            typeof window !== "undefined"
              ? `${window.location.origin}/student/chembattle?room=${roomCode}`
              : ""
          }
          className="flex-1 min-w-0 h-11 bg-surface border border-line-strong rounded-xl text-xs text-ink font-code outline-none px-3"
        />
        <button
          type="button"
          onClick={onCopyInviteLink}
          className="btn-secondary h-11 min-h-11 px-4 text-xs shrink-0"
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>{copiedLink ? "Đã sao chép" : "Sao chép link"}</span>
        </button>
      </div>

      {/* Players in room */}
      <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-subtle/60 border border-line">
        <div className="text-center p-4 rounded-xl bg-surface border border-copper/30 space-y-1.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-copper-soft text-copper-ink border border-copper/25 flex items-center justify-center mx-auto">
            <User className="w-5 h-5" />
          </div>
          <div className="font-semibold text-sm text-ink truncate">
            {roomPlayers[0]?.name || "Bạn (Host)"}
          </div>
          <span className="text-xs text-success-ink font-medium block">Đã sẵn sàng</span>
        </div>

        <div className="text-center p-4 rounded-xl bg-surface border border-line space-y-1.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center mx-auto ${
              roomPlayers[1]
                ? "bg-accent-soft text-accent-ink border-accent/25"
                : "bg-subtle text-ink-muted border-line"
            }`}
          >
            {roomPlayers[1] ? <Users className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div className="font-semibold text-sm text-ink truncate">
            {roomPlayers[1]?.name || "Đang đợi bạn học..."}
          </div>
          <span
            className={`text-xs font-medium block ${
              roomPlayers[1] ? "text-success-ink" : "text-ink-muted"
            }`}
          >
            {roomPlayers[1] ? "Đã vào phòng" : "Chờ đối thủ kết nối..."}
          </span>
        </div>
      </div>

      {/* Action Button */}
      <div className="flex gap-3">
        {isHost ? (
          <button
            type="button"
            disabled={roomPlayers.length < 2}
            onClick={onHostStart}
            className="btn-primary flex-1 py-3.5 text-sm"
          >
            <Play className="w-5 h-5 fill-current shrink-0" />
            <span>
              {roomPlayers.length >= 2
                ? "Bắt đầu trận đấu"
                : "Đang chờ đối thủ vào phòng..."}
            </span>
          </button>
        ) : (
          <div className="flex-1 py-3.5 px-4 rounded-xl bg-subtle border border-line text-ink-secondary font-semibold text-xs sm:text-sm text-center flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-accent shrink-0" />
            <span>Đang chờ chủ phòng bấm bắt đầu...</span>
          </div>
        )}
        <button
          type="button"
          onClick={onLeaveRoom}
          className="btn-secondary px-4 py-3.5"
          title="Rời phòng"
          aria-label="Rời phòng"
        >
          <LogOut className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
