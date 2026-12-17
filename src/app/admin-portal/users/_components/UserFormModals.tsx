"use client";

import React from "react";
import { Edit3, UserPlus, X } from "lucide-react";
import type { CreateUserFormState, EditUserFormState, UserItem } from "./types";

const FIELD_CLASS =
  "h-10 w-full px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors";

interface CreateUserModalProps {
  createForm: CreateUserFormState;
  setCreateForm: React.Dispatch<React.SetStateAction<CreateUserFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function CreateUserModal({
  createForm,
  setCreateForm,
  onSubmit,
  onClose,
}: CreateUserModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink">
                Tạo mới tài khoản học sinh / giáo viên
              </h3>
              <p className="text-xs text-ink-muted">
                Chấp nhận địa chỉ email hợp lệ theo chính sách tên miền của trường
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

        <form onSubmit={onSubmit} className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="create-user-fullname" className="block text-xs font-medium text-ink">
              Họ và tên đầy đủ
            </label>
            <input
              id="create-user-fullname"
              type="text"
              required
              placeholder="VD: TS. Nguyễn Hoàng Minh hoặc Lê Minh Khôi"
              value={createForm.fullName}
              onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
              className={FIELD_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-user-email" className="block text-xs font-medium text-ink">
              Địa chỉ email hợp lệ
            </label>
            <input
              id="create-user-email"
              type="email"
              required
              placeholder="VD: user@gmail.com hoặc hocsinh@truong.edu.vn"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              className={FIELD_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-user-password" className="block text-xs font-medium text-ink">
              Mật khẩu ban đầu (tối thiểu 8 ký tự)
            </label>
            <input
              id="create-user-password"
              type="password"
              required
              minLength={8}
              placeholder="••••••••"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className={FIELD_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="create-user-role" className="block text-xs font-medium text-ink">
                Vai trò tài khoản
              </label>
              <select
                id="create-user-role"
                value={createForm.role}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    role: e.target.value as "STUDENT" | "TEACHER",
                  })
                }
                className={FIELD_CLASS}
              >
                <option value="STUDENT">Học sinh</option>
                <option value="TEACHER">Giáo viên</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-user-grade" className="block text-xs font-medium text-ink">
                Khối lớp GDPT 2018
              </label>
              <select
                id="create-user-grade"
                value={createForm.grade}
                onChange={(e) => setCreateForm({ ...createForm, grade: Number(e.target.value) })}
                className={FIELD_CLASS}
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12 (Thi 2025)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-user-series" className="block text-xs font-medium text-ink">
              Bộ sách giáo khoa
            </label>
            <select
              id="create-user-series"
              value={createForm.textbookSeries}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                })
              }
              className={FIELD_CLASS}
            >
              <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-subtle space-y-2.5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-ink">
              <input
                type="checkbox"
                checked={createForm.isEmailVerified}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    isEmailVerified: e.target.checked,
                    sendOtp: !e.target.checked,
                  })
                }
                className="w-4 h-4 shrink-0 rounded"
              />
              <span>Đánh dấu tài khoản này đã xác thực email ngay lập tức</span>
            </label>

            {!createForm.isEmailVerified && (
              <label className="flex items-center gap-2 cursor-pointer text-warning-ink">
                <input
                  type="checkbox"
                  checked={createForm.sendOtp}
                  onChange={(e) => setCreateForm({ ...createForm, sendOtp: e.target.checked })}
                  className="w-4 h-4 shrink-0 rounded"
                />
                <span>Tự động phát hành mã OTP 6 số gửi tới hộp thư email</span>
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button type="button" onClick={onClose} className="btn-secondary text-sm">
              Hủy bỏ
            </button>
            <button type="submit" className="btn-primary text-sm">
              Khởi tạo tài khoản
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditUserModalProps {
  selectedUser: UserItem;
  editForm: EditUserFormState;
  setEditForm: React.Dispatch<React.SetStateAction<EditUserFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function EditUserModal({
  selectedUser,
  editForm,
  setEditForm,
  onSubmit,
  onClose,
}: EditUserModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <Edit3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink">
                Chỉnh sửa thông tin và phân quyền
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

        <form onSubmit={onSubmit} className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="edit-user-fullname" className="block text-xs font-medium text-ink">
              Họ và tên
            </label>
            <input
              id="edit-user-fullname"
              type="text"
              required
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              className={FIELD_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-user-role" className="block text-xs font-medium text-ink">
                Phân quyền
              </label>
              <select
                id="edit-user-role"
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    role: e.target.value as "STUDENT" | "TEACHER" | "ADMIN",
                  })
                }
                className={FIELD_CLASS}
              >
                <option value="STUDENT">Học sinh</option>
                <option value="TEACHER">Giáo viên</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-grade" className="block text-xs font-medium text-ink">
                Khối lớp
              </label>
              <select
                id="edit-user-grade"
                value={editForm.grade}
                onChange={(e) => setEditForm({ ...editForm, grade: Number(e.target.value) })}
                className={FIELD_CLASS}
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-user-series" className="block text-xs font-medium text-ink">
              Bộ sách giáo khoa
            </label>
            <select
              id="edit-user-series"
              value={editForm.textbookSeries}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                })
              }
              className={FIELD_CLASS}
            >
              <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-subtle">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink">
              <input
                type="checkbox"
                checked={editForm.isEmailVerified}
                onChange={(e) => setEditForm({ ...editForm, isEmailVerified: e.target.checked })}
                className="w-4 h-4 shrink-0 rounded"
              />
              <span>Trạng thái email đã xác thực</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button type="button" onClick={onClose} className="btn-secondary text-sm">
              Hủy
            </button>
            <button type="submit" className="btn-primary text-sm">
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
