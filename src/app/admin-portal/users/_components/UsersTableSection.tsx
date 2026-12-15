"use client";

import React from "react";
import {
  Activity,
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
        <div
          role="tablist"
          aria-label="Lọc danh sách tài khoản"
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ALL"}
            onClick={() => setActiveTab("ALL")}
            className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
              activeTab === "ALL"
                ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Tất cả ({users.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "STUDENT"}
            onClick={() => setActiveTab("STUDENT")}
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === "STUDENT"
                ? "bg-accent-soft text-accent-ink border border-accent/20 font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            Học sinh
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "TEACHER"}
            onClick={() => setActiveTab("TEACHER")}
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === "TEACHER"
                ? "bg-copper-soft text-copper-ink border border-copper/20 font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            Giáo viên
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "UNVERIFIED"}
            onClick={() => setActiveTab("UNVERIFIED")}
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === "UNVERIFIED"
                ? "bg-warning-soft text-warning-ink border border-warning/20 font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            Chờ xác thực Gmail
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "LOCKED"}
            onClick={() => setActiveTab("LOCKED")}
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === "LOCKED"
                ? "bg-phenol-soft text-phenol-ink border border-phenol/20 font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Đang bị khóa
          </button>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto">
          <select
            aria-label="Lọc theo khối lớp"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-10 px-3 shrink-0 w-full sm:w-auto rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
          >
            <option value="ALL">Mọi khối lớp</option>
            <option value="10">Khối 10 (GDPT 2018)</option>
            <option value="11">Khối 11 (GDPT 2018)</option>
            <option value="12">Khối 12 (Thi THPT 2025)</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc Gmail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full pl-9 pr-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-subtle text-ink-secondary text-xs font-medium border-b border-line">
              <tr>
                <th className="py-3 px-3 whitespace-nowrap">Tài khoản &amp; Gmail</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Vai trò</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Xác thực</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Thiết bị phiên</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-ink-muted">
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
                      className={`hover:bg-subtle/60 transition-colors ${
                        u.isLocked ? "bg-phenol-soft/30" : ""
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-semibold text-ink text-sm flex items-center gap-1.5">
                          <span className="truncate max-w-[175px]" title={u.fullName}>{u.fullName}</span>
                          {u.isLocked && (
                            <span className="px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded bg-phenol-soft text-phenol-ink text-xs font-medium">
                              Đang khóa
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-secondary truncate max-w-[195px]" title={u.email}>
                          {u.email}
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums mt-0.5 whitespace-nowrap">
                          Tạo ngày: {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap inline-block ${
                            u.role === "TEACHER"
                              ? "bg-copper-soft text-copper-ink"
                              : u.role === "ADMIN"
                              ? "bg-phenol-soft text-phenol-ink"
                              : "bg-accent-soft text-accent-ink"
                          }`}
                        >
                          {u.role === "STUDENT"
                            ? "Học sinh"
                            : u.role === "TEACHER"
                            ? "Giáo viên"
                            : "Quản trị"}
                        </span>
                      </td>

                      <td className="py-3 px-2.5 text-xs whitespace-nowrap tabular-nums">
                        <div className="font-medium text-ink whitespace-nowrap">
                          {u.role === "STUDENT" ? `Khối ${u.grade}` : "Toàn cấp 3"}
                        </div>
                        <div className="text-ink-muted whitespace-nowrap">{u.textbookSeries}</div>
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap text-xs">
                        {u.isEmailVerified ? (
                          <span className="inline-flex items-center gap-1 text-success-ink font-medium whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã xác thực
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 text-warning-ink font-medium whitespace-nowrap">
                              <Ban className="w-3.5 h-3.5 shrink-0" /> Chờ OTP
                            </span>
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "RESEND_VERIFICATION_OTP")}
                              className="block text-xs text-accent hover:text-accent-hover hover:underline whitespace-nowrap cursor-pointer"
                            >
                              Gửi lại mã OTP
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-2.5 max-w-[175px] text-xs">
                        {hasActiveSession ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1 text-success-ink font-medium whitespace-nowrap">
                              <Activity className="w-3.5 h-3.5 shrink-0" />
                              <span>Đang hoạt động</span>
                            </div>
                            <div
                              className="text-ink-muted truncate max-w-[155px]"
                              title={u.activeDeviceFingerprint || ""}
                            >
                              {u.activeDeviceFingerprint || "Thiết bị phiên hợp lệ"}
                            </div>
                            <button
                              type="button"
                              onClick={() => onViewDevice(u)}
                              className="text-xs text-accent hover:text-accent-hover hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <Laptop className="w-3.5 h-3.5 shrink-0" /> Chi tiết
                            </button>
                          </div>
                        ) : (
                          <span className="text-ink-muted whitespace-nowrap">
                            Ngoại tuyến
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap text-xs">
                        {u.isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-phenol-soft text-phenol-ink font-medium whitespace-nowrap">
                            <Lock className="w-3 h-3 shrink-0" /> Đang khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-ink-secondary whitespace-nowrap">
                            <Unlock className="w-3.5 h-3.5 text-success-ink shrink-0" /> Bình thường
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewDevice(u)}
                            className="p-1.5 rounded-lg bg-subtle hover:bg-line text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                            title="Xem chi tiết thiết bị và nhật ký đăng nhập"
                            aria-label="Xem chi tiết thiết bị"
                          >
                            <Smartphone className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenEdit(u)}
                            className="p-1.5 rounded-lg bg-subtle hover:bg-line text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                            title="Chỉnh sửa thông tin và phân quyền"
                            aria-label="Chỉnh sửa tài khoản"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {hasActiveSession && (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "REVOKE_SESSION")}
                              className="p-1.5 rounded-lg bg-warning-soft hover:bg-warning/15 border border-warning/20 text-warning-ink transition-colors cursor-pointer"
                              title="Thu hồi phiên đăng nhập ngay lập tức"
                              aria-label="Thu hồi phiên đăng nhập"
                            >
                              <PowerOff className="w-4 h-4" />
                            </button>
                          )}

                          {u.isLocked ? (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "UNLOCK_USER")}
                              className="p-1.5 rounded-lg bg-success-soft hover:bg-success/15 border border-success/20 text-success-ink transition-colors cursor-pointer"
                              title="Mở khóa tài khoản"
                              aria-label="Mở khóa tài khoản"
                            >
                              <Unlock className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onExecuteAction(u.id, "LOCK_USER")}
                              className="p-1.5 rounded-lg bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink transition-colors cursor-pointer"
                              title="Khóa tài khoản khẩn cấp và ngắt phiên"
                              aria-label="Khóa tài khoản"
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenResetPwd(u)}
                            className="p-1.5 rounded-lg bg-accent-soft hover:bg-accent/15 border border-accent/20 text-accent-ink transition-colors cursor-pointer"
                            title="Gửi mã OTP khôi phục hoặc đặt lại mật khẩu"
                            aria-label="Đặt lại mật khẩu"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={u.id === currentAdminId}
                            onClick={() => onOpenDelete(u)}
                            className="p-1.5 rounded-lg bg-phenol-soft hover:bg-phenol/15 border border-phenol/20 text-phenol-ink transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title={
                              u.id === currentAdminId
                                ? "Không thể tự xóa tài khoản quản trị viên đang đăng nhập"
                                : "Xóa vĩnh viễn tài khoản"
                            }
                            aria-label="Xóa tài khoản"
                          >
                            <Trash2 className="w-4 h-4" />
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
