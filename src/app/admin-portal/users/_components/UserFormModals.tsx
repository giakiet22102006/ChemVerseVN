"use client";

import React from "react";
import { Edit3, UserPlus, X } from "lucide-react";
import type { CreateUserFormState, EditUserFormState, UserItem } from "./types";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-[#00F5D4]/20 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white">
                Tạo Mới Tài Khoản Học Sinh / Giáo Viên
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                CHỈ CHẤP NHẬN ĐỊA CHỈ @GMAIL.COM HỢP LỆ
              </p>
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

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Họ và Tên đầy đủ:</label>
            <input
              type="text"
              required
              placeholder="VD: TS. Nguyễn Hoàng Minh hoặc Lê Minh Khôi"
              value={createForm.fullName}
              onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Địa chỉ Gmail (@gmail.com bắt buộc):
            </label>
            <input
              type="email"
              required
              placeholder="VD: user.chemverse@gmail.com"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Mật khẩu ban đầu (tối thiểu 6 ký tự):
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Vai trò tài khoản:</label>
              <select
                value={createForm.role}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    role: e.target.value as "STUDENT" | "TEACHER",
                  })
                }
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value="STUDENT">Học sinh (STUDENT)</option>
                <option value="TEACHER">Giáo viên (TEACHER)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Khối lớp GDPT 2018:</label>
              <select
                value={createForm.grade}
                onChange={(e) => setCreateForm({ ...createForm, grade: Number(e.target.value) })}
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12 (Thi 2025)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Bộ sách giáo khoa:</label>
            <select
              value={createForm.textbookSeries}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                })
              }
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            >
              <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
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
                className="w-4 h-4 shrink-0 rounded text-[#00F5D4] focus:ring-0"
              />
              <span>Đánh dấu tài khoản này ĐÃ XÁC THỰC GMAIL ngay lập tức</span>
            </label>

            {!createForm.isEmailVerified && (
              <label className="flex items-center gap-2 cursor-pointer text-amber-300">
                <input
                  type="checkbox"
                  checked={createForm.sendOtp}
                  onChange={(e) => setCreateForm({ ...createForm, sendOtp: e.target.checked })}
                  className="w-4 h-4 shrink-0 rounded text-amber-400 focus:ring-0"
                />
                <span>Tự động phát hành mã OTP 6 số gửi tới hộp thư Gmail</span>
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-black shadow-lg shadow-[#00F5D4]/20 cursor-pointer"
            >
              Khởi Tạo Tài Khoản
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-lg w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6]">
              <Edit3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white">
                Chỉnh Sửa Thông Tin &amp; Phân Quyền
              </h3>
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

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Họ và Tên:</label>
            <input
              type="text"
              required
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Phân quyền (Role):</label>
              <select
                value={editForm.role}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    role: e.target.value as "STUDENT" | "TEACHER" | "ADMIN",
                  })
                }
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value="STUDENT">Học sinh (STUDENT)</option>
                <option value="TEACHER">Giáo viên (TEACHER)</option>
                <option value="ADMIN">Quản trị viên (ADMIN)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Khối lớp:</label>
              <select
                value={editForm.grade}
                onChange={(e) => setEditForm({ ...editForm, grade: Number(e.target.value) })}
                className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Bộ sách giáo khoa:</label>
            <select
              value={editForm.textbookSeries}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  textbookSeries: e.target.value as "KNTT" | "CTST" | "CD",
                })
              }
              className="h-10 w-full px-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-[#00F5D4]"
            >
              <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={editForm.isEmailVerified}
                onChange={(e) => setEditForm({ ...editForm, isEmailVerified: e.target.checked })}
                className="w-4 h-4 shrink-0 rounded text-[#00F5D4] focus:ring-0"
              />
              <span>Trạng thái Gmail đã xác thực</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#8B5CF6] hover:brightness-110 text-white font-black shadow-lg shadow-[#8B5CF6]/20 cursor-pointer"
            >
              Lưu Thay Đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
