"use client";

import React from "react";
import { AlertTriangle, KeyRound, Loader2, Lock, Mail, Trash2, X } from "lucide-react";
import type { UserItem } from "./types";

interface ResetPasswordModalProps {
  selectedUser: UserItem;
  newDirectPassword: string;
  setNewDirectPassword: (v: string) => void;
  onSendResetOtp: (userId: string) => void;
  onSetDirectPassword: (userId: string, password: string) => void;
  onClose: () => void;
}

export function ResetPasswordModal({
  selectedUser,
  newDirectPassword,
  setNewDirectPassword,
  onSendResetOtp,
  onSetDirectPassword,
  onClose,
}: ResetPasswordModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white">Reset Mật Khẩu &amp; Khôi Phục</h3>
              <p className="text-[11px] font-mono text-slate-400 truncate">{selectedUser.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              Cách 1: Gửi Mã OTP Khôi Phục Về Gmail
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed break-words">
              Hệ thống sẽ phát hành mã OTP 6 số băm SHA-256 gửi tới hộp thư Gmail{" "}
              <strong>{selectedUser.email}</strong> để người dùng tự đặt mật khẩu mới.
            </p>
            <button
              type="button"
              onClick={() => {
                onSendResetOtp(selectedUser.id);
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] font-bold cursor-pointer transition"
            >
              Phát Hành OTP Khôi Phục Về Gmail
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              Cách 2: Đặt Mật Khẩu Mới Trực Tiếp Bởi Admin
            </div>
            <p className="text-slate-400 text-[11px]">
              Cưỡng bức đặt mật khẩu mới và tự động ngắt kết nối toàn bộ thiết bị đang đăng nhập của tài khoản này.
            </p>
            <input
              type="password"
              placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
              value={newDirectPassword}
              onChange={(e) => setNewDirectPassword(e.target.value)}
              className="h-10 w-full px-3 rounded-xl bg-[#070B14] border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
            />
            <button
              type="button"
              disabled={!newDirectPassword || newDirectPassword.length < 6}
              onClick={() => {
                onSetDirectPassword(selectedUser.id, newDirectPassword);
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold cursor-pointer transition"
            >
              Lưu &amp; Cập Nhật Mật Khẩu Mới
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DeleteUserModalProps {
  userToDelete: UserItem;
  isDeleting: boolean;
  onConfirmDelete: () => void;
  onClose: () => void;
}

export function DeleteUserModal({
  userToDelete,
  isDeleting,
  onConfirmDelete,
  onClose,
}: DeleteUserModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border-2 border-rose-500/60 rounded-3xl p-6 shadow-2xl shadow-rose-950/50 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 shrink-0 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white">Xác Nhận Xóa Tài Khoản</h3>
              <p className="text-[11px] text-rose-400 font-medium">
                HÀNH ĐỘNG NÀY KHÔNG THỂ HOÀN TÁC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400 shrink-0">Họ và tên:</span>
            <span className="text-white font-bold truncate min-w-0">{userToDelete.fullName}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400 shrink-0">Địa chỉ Gmail:</span>
            <span className="text-[#00F5D4] font-mono font-semibold truncate min-w-0">
              {userToDelete.email}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400 shrink-0">Vai trò:</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-200 shrink-0 whitespace-nowrap">
              {userToDelete.role === "STUDENT"
                ? `Học sinh Lớp ${userToDelete.grade}`
                : userToDelete.role}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-1">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>
              Hệ thống sẽ lập tức thu hồi mọi phiên đăng nhập, xóa hồ sơ người dùng và toàn bộ dữ liệu bài nộp liên quan khỏi cơ sở dữ liệu.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirmDelete}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs shadow-lg shadow-rose-600/30 cursor-pointer transition"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang xóa...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xác Nhận Xóa Vĩnh Viễn</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
