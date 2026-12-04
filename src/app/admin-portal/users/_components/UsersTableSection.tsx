"use client";

import React from "react";
import {
  Ban,
  CheckCircle2,
  Edit3,
  GraduationCap,
  KeyRound,
  Laptop,
  Lock,
  PowerOff,
  Search,
  Smartphone,
  Trash2,
  Unlock,
  UserCheck,
} from "lucide-react";
import type { UserActionType, UserItem, UserTab } from "./types";

interface UsersTableSectionProps {
  users: UserItem[];
  loading: boolean;
  currentAdminId?: string;
  activeTab: UserTab;
  setActiveTab: (tab: UserTab) => void;
  gradeFilter: string;
  setGradeFilter: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  onViewDevice: (user: UserItem) => void;
  onOpenEdit: (user: UserItem) => void;
  onOpenResetPwd: (user: UserItem) => void;
  onOpenDelete: (user: UserItem) => void;
  onExecuteAction: (userId: string, action: UserActionType) => void;
}

export function UsersTableSection({
  users,
  loading,
  currentAdminId,
  activeTab,
  setActiveTab,
  gradeFilter,
  setGradeFilter,
  search,
  setSearch,
  onViewDevice,
  onOpenEdit,
  onOpenResetPwd,
  onOpenDelete,
  onExecuteAction,
}: UsersTableSectionProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap ${
              activeTab === "ALL"
                ? "bg-slate-800 text-white shadow-md"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Tất Cả ({users.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("STUDENT")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "STUDENT"
                ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            Học Sinh
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("TEACHER")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "TEACHER"
                ? "bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            Giáo Viên
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("UNVERIFIED")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "UNVERIFIED"
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            Chờ Xác Thực Gmail
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("LOCKED")}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "LOCKED"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Đang Bị Khóa
          </button>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto">
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 px-3 shrink-0 w-full sm:w-auto rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#00F5D4]"
          >
            <option value="ALL">Mọi Khối Lớp</option>
            <option value="10">Khối 10 (GDPT 2018)</option>
            <option value="11">Khối 11 (GDPT 2018)</option>
            <option value="12">Khối 12 (Thi THPT 2025)</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo Tên hoặc Gmail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full pl-8 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F5D4]"
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-[#0B1120]/90 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-mono border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Tài khoản &amp; Gmail</th>
                <th className="py-3 px-3 whitespace-nowrap">Vai trò</th>
                <th className="py-3 px-3 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3 px-3 whitespace-nowrap">Xác thực Gmail</th>
                <th className="py-3 px-3 whitespace-nowrap">Thiết bị đang giữ phiên</th>
                <th className="py-3 px-3 whitespace-nowrap">Trạng thái TK</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                    {loading
                      ? "Đang tải dữ liệu..."
                      : "Không tìm thấy tài khoản nào khớp với bộ lọc."}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const hasActiveSession = Boolean(u.activeSessionId);
                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-900/40 transition-colors ${
                        u.isLocked ? "bg-rose-950/15" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-[13px] flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {u.isLocked && (
                            <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[9px] font-mono">
                              LOCKED
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">{u.email}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
                          Tạo ngày: {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap inline-block ${
                            u.role === "TEACHER"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                              : u.role === "ADMIN"
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                              : "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-mono text-[11px] whitespace-nowrap">
                        <div className="font-semibold text-slate-200 whitespace-nowrap">
                          {u.role === "STUDENT" ? `Khối ${u.grade}` : "Toàn cấp 3"}
                        </div>
                        <div className="text-slate-400 text-[10px] whitespace-nowrap">
                          {u.textbookSeries}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {u.isEmailVerified ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-semibold whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã xác thực
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-amber-400 text-[11px] font-semibold whitespace-nowrap">
                              <Ban className="w-3.5 h-3.5 shrink-0" /> Chờ OTP
                            </span>
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "RESEND_VERIFICATION_OTP")}
                              className="block text-[10px] font-mono text-[#00F5D4] hover:underline whitespace-nowrap"
                            >
                              Gửi lại mã OTP
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 max-w-xs font-mono text-[11px]">
                        {hasActiveSession ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                              <span>ACTIVE SESSION</span>
                            </div>
                            <div
                              className="text-slate-400 truncate max-w-[200px]"
                              title={u.activeDeviceFingerprint || ""}
                            >
                              {u.activeDeviceFingerprint || "Thiết bị phiên hợp lệ"}
                            </div>
                            <button
                              type="button"
                              onClick={() => onViewDevice(u)}
                              className="text-[10px] text-[#00F5D4] hover:underline flex items-center gap-1 whitespace-nowrap"
                            >
                              <Laptop className="w-3 h-3 shrink-0" /> Chi tiết thiết bị
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px] whitespace-nowrap">
                            Ngoại tuyến (Không có phiên)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {u.isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold whitespace-nowrap">
                            <Lock className="w-3 h-3 shrink-0" /> ĐANG KHÓA
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400 text-[11px] whitespace-nowrap">
                            <Unlock className="w-3 h-3 text-emerald-400 shrink-0" /> Bình thường
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewDevice(u)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Xem chi tiết thiết bị & Nhật ký đăng nhập"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenEdit(u)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Chỉnh sửa thông tin & Phân quyền"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {hasActiveSession && (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "REVOKE_SESSION")}
                              className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold transition cursor-pointer"
                              title="Thu hồi phiên đăng nhập ngay lập tức (Force Logout)"
                            >
                              <PowerOff className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {u.isLocked ? (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "UNLOCK_USER")}
                              className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold transition cursor-pointer"
                              title="Mở khóa tài khoản"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "LOCK_USER")}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold transition cursor-pointer"
                              title="Khóa tài khoản khẩn cấp & Ngắt toàn bộ phiên"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenResetPwd(u)}
                            className="p-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 font-bold transition cursor-pointer"
                            title="Gửi mã OTP khôi phục hoặc Đặt lại mật khẩu"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={u.id === currentAdminId}
                            onClick={() => onOpenDelete(u)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-bold transition cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                            title={
                              u.id === currentAdminId
                                ? "Không thể tự xóa tài khoản Quản trị viên đang đăng nhập"
                                : "Xóa vĩnh viễn tài khoản"
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
