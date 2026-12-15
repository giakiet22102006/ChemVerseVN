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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink">
                Đặt lại mật khẩu và khôi phục
              </h3>
              <p className="text-xs text-ink-muted truncate">{selectedUser.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="p-4 rounded-2xl bg-subtle space-y-2.5">
            <div className="font-semibold text-ink flex items-center gap-1.5 text-sm">
              <Mail className="w-4 h-4 text-accent shrink-0" />
              Cách 1: Gửi mã OTP khôi phục về Gmail
            </div>
            <p className="text-ink-secondary text-xs leading-relaxed break-words">
              Hệ thống sẽ phát hành mã OTP 6 số băm SHA-256 gửi tới hộp thư Gmail{" "}
              <strong className="text-ink font-semibold">{selectedUser.email}</strong> để người
              dùng tự đặt mật khẩu mới.
            </p>
            <button
              type="button"
              onClick={() => {
                onSendResetOtp(selectedUser.id);
                onClose();
              }}
              className="btn-secondary w-full text-xs"
            >
              Phát hành OTP khôi phục về Gmail
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-subtle space-y-2.5">
            <div className="font-semibold text-ink flex items-center gap-1.5 text-sm">
              <Lock className="w-4 h-4 text-copper-ink shrink-0" />
              Cách 2: Đặt mật khẩu mới trực tiếp
            </div>
            <p className="text-ink-secondary text-xs leading-relaxed">
              Đặt mật khẩu mới ngay lập tức và tự động ngắt kết nối toàn bộ thiết bị đang đăng
              nhập của tài khoản này.
            </p>
            <input
              type="password"
              placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
              value={newDirectPassword}
              onChange={(e) => setNewDirectPassword(e.target.value)}
              className="h-10 w-full px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
            <button
              type="button"
              disabled={!newDirectPassword || newDirectPassword.length < 6}
              onClick={() => {
                onSetDirectPassword(selectedUser.id, newDirectPassword);
                onClose();
              }}
              className="btn-primary w-full text-xs"
            >
              Lưu và cập nhật mật khẩu mới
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-surface border border-phenol/30 rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-phenol-soft text-phenol-ink flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink">
                Xác nhận xóa tài khoản
              </h3>
              <p className="text-xs text-phenol-ink font-medium">
                Hành động này không thể hoàn tác
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl hover:bg-subtle text-ink-muted hover:text-ink shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-subtle text-xs space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-secondary shrink-0">Họ và tên</span>
            <span className="text-ink font-semibold truncate min-w-0">
              {userToDelete.fullName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-secondary shrink-0">Địa chỉ Gmail</span>
            <span className="text-accent-ink font-medium truncate min-w-0">
              {userToDelete.email}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-secondary shrink-0">Vai trò</span>
            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-surface border border-line text-ink shrink-0 whitespace-nowrap">
              {userToDelete.role === "STUDENT"
                ? `Học sinh lớp ${userToDelete.grade}`
                : userToDelete.role === "TEACHER"
                ? "Giáo viên"
                : "Quản trị viên"}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/20 text-xs text-phenol-ink">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Hệ thống sẽ lập tức thu hồi mọi phiên đăng nhập, xóa hồ sơ người dùng và toàn bộ dữ
              liệu bài nộp liên quan khỏi cơ sở dữ liệu.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="btn-secondary text-sm"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirmDelete}
            className="inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-5 py-2.5 rounded-xl bg-phenol hover:bg-phenol-ink disabled:opacity-55 text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xóa...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa vĩnh viễn</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
