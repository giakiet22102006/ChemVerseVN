"use client";

import React from "react";
import {
  Swords,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Bot,
  Play,
  Users,
  Copy,
  DoorOpen,
  LogOut,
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
      <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 mx-auto flex items-center justify-center text-white shadow-xl shadow-rose-500/30">
            <Bot className="w-8 h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Chọn Mức Độ Thử Thách AI</h2>
          <p className="text-xs text-slate-400">
            Rèn phản xạ nhận biết chất, bẫy trắc nghiệm Đúng/Sai THPT 2025.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(["easy", "medium", "hard"] as BotDifficulty[]).map((level) => {
            const active = difficulty === level;
            const bot = BOT_CONFIGS[level];
            return (
              <button
                key={level}
                onClick={() => onSelectDifficulty(level)}
                className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                  active
                    ? "bg-rose-500/15 border-rose-500 text-white shadow-lg shadow-rose-500/20"
                    : "bg-slate-800/60 border-slate-700/60 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                }`}
              >
                <div className="text-2xl mb-2">{bot.avatar}</div>
                <div className="font-bold text-sm text-white">{bot.name}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Tốc độ: ~{bot.speed}s/câu
                  <br />
                  Tỉ lệ đúng: {Math.round(bot.accuracy * 100)}%
                </div>
              </button>
            );
          })}
        </div>

        <button
          onClick={onStartSolo}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-500 via-amber-500 to-rose-500 hover:from-rose-600 hover:to-amber-600 text-white font-black text-lg shadow-xl shadow-rose-500/30 transition transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>Vào Trận Solo Ngay (60s)</span>
        </button>
      </div>
    );
  }

  if (gameState === "lobby" && gameMode === "pvp") {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 mx-auto flex items-center justify-center text-slate-950 font-black shadow-xl shadow-amber-500/30">
            <Users className="w-8 h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Đấu Trường 1v1 Cùng Bạn Học</h2>
          <p className="text-xs text-slate-400">
            Tạo phòng đấu hoặc nhập mã phòng của bạn bè để so tài kiến thức Hóa học.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Box 1: Tạo phòng */}
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-amber-500/40 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-amber-400 font-black text-sm uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Cách 1: Tạo Phòng Mới</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Nhận mã phòng 6 ký tự để gửi cho bạn cùng lớp vào thách đấu.
              </p>
            </div>
            <button
              onClick={onCreateRoom}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Tạo Phòng Ngay</span>
            </button>
          </div>

          {/* Box 2: Tham gia phòng */}
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-rose-500/40 flex flex-col justify-between space-y-4">
            <div>
              <div className="text-rose-400 font-black text-sm uppercase flex items-center gap-1.5">
                <Swords className="w-4 h-4" />
                <span>Cách 2: Tham Gia Phòng</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Nhập mã phòng do bạn bè chia sẻ để vào thi đấu ngay.
              </p>
            </div>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Nhập mã (VD: CB4892)"
                value={inputRoomCode}
                onChange={(e) => onInputRoomCodeChange(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-center tracking-widest text-sm focus:outline-none focus:border-rose-400 uppercase"
              />
              <button
                onClick={onJoinRoom}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Vào Phòng</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto rounded-3xl bg-slate-900/95 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 text-xs font-bold uppercase">
          Phòng Đấu Đang Chờ
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-white">
          Mã Phòng: <span className="text-[#00F5D4] font-mono tracking-widest">{roomCode}</span>
        </h2>
        <p className="text-xs text-slate-400">
          Chia sẻ mã phòng hoặc link này cho đối thủ của bạn.
        </p>
      </div>

      {/* Copy link bar */}
      <div className="flex items-center gap-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
        <input
          readOnly
          value={typeof window !== "undefined" ? `${window.location.origin}/student/chembattle?room=${roomCode}` : ""}
          className="flex-1 min-w-0 h-11 bg-slate-900/70 border border-slate-800 rounded-xl text-xs text-slate-300 font-mono outline-none px-3"
        />
        <button
          onClick={onCopyInviteLink}
          className="h-11 px-4 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Copy className="w-3.5 h-3.5 shrink-0" />
          <span>{copiedLink ? "Đã copy link!" : "Copy Link"}</span>
        </button>
      </div>

      {/* Players in room */}
      <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
        <div className="text-center p-3 rounded-xl bg-slate-900 border border-teal-500/40 space-y-1 min-w-0">
          <div className="text-2xl">🧪</div>
          <div className="font-bold text-sm text-white truncate">{roomPlayers[0]?.name || "Bạn (Host)"}</div>
          <span className="text-[10px] text-teal-400 font-semibold">● Đã sẵn sàng</span>
        </div>

        <div className="text-center p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1 min-w-0">
          <div className="text-2xl">{roomPlayers[1] ? "⚡" : "⏳"}</div>
          <div className="font-bold text-sm text-white truncate">
            {roomPlayers[1]?.name || "Đang đợi bạn học..."}
          </div>
          <span className={`text-[10px] font-semibold ${roomPlayers[1] ? "text-emerald-400" : "text-slate-500 animate-pulse"}`}>
            {roomPlayers[1] ? "● Đã vào phòng" : "Chờ đối thủ kết nối..."}
          </span>
        </div>
      </div>

      {/* Action Button */}
      <div className="flex gap-3">
        {isHost ? (
          <button
            disabled={roomPlayers.length < 2}
            onClick={onHostStart}
            className={`flex-1 py-4 rounded-2xl font-black text-sm transition flex items-center justify-center gap-2 ${
              roomPlayers.length >= 2
                ? "bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-slate-950 shadow-xl shadow-amber-500/20 cursor-pointer"
                : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
            }`}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{roomPlayers.length >= 2 ? "Bắt Đầu Trận Đấu Ngay!" : "Đang chờ đối thủ vào phòng..."}</span>
          </button>
        ) : (
          <div className="flex-1 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs text-center flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
            <span>Đang chờ Chủ phòng (Host) bấm Bắt đầu trận đấu...</span>
          </div>
        )}
        <button
          onClick={onLeaveRoom}
          className="px-4 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
          title="Rời phòng"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
