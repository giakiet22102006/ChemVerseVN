"use client";

import React from "react";
import { Laptop, PowerOff, X } from "lucide-react";
import type { UserDetailData, UserItem } from "./types";

interface UserDeviceModalProps {
  selectedUser: UserItem;
  userDetail: UserDetailData | null;
  deviceLoading: boolean;
  onRevokeSession: (userId: string) => void;
  onClose: () => void;
}

export function UserDeviceModal({
  selectedUser,
  userDetail,
  deviceLoading,
  onRevokeSession,
  onClose,
}: UserDeviceModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="max-w-2xl w-full max-h-[90dvh] overflow-y-auto bg-[#0D1322] border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Laptop className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white">
                Chi Tiết Thiết Bị &amp; Khóa Phiên Đơn
              </h3>
              <p className="text-xs font-mono text-slate-400 truncate">
                {selectedUser.fullName} ({selectedUser.email})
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

        {deviceLoading ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            Đang tải thông tin thiết bị và phiên hoạt động...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-400 font-bold uppercase">
                  Phiên Hoạt Động Hiện Tại
                </span>
                {selectedUser.activeSessionId ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-mono font-bold whitespace-nowrap">
                    ACTIVE SINGLE-SESSION
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-mono whitespace-nowrap">
                    OFFLINE
                  </span>
                )}
              </div>

              {selectedUser.activeSessionId ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="min-w-0">
                    <span className="text-slate-500 block">Session ID:</span>
                    <code className="text-[#00F5D4] font-mono text-[11px] truncate block">
                      {selectedUser.activeSessionId}
                    </code>
                  </div>
                  <div className="min-w-0">
                    <span className="text-slate-500 block">Dấu vân tay thiết bị:</span>
                    <div className="text-slate-200 font-mono text-[11px] truncate">
                      {selectedUser.activeDeviceFingerprint || "N/A"}
                    </div>
                  </div>
                  {userDetail?.activeSessionLog && (
                    <>
                      <div className="min-w-0">
                        <span className="text-slate-500 block">Trình duyệt &amp; OS:</span>
                        <div className="text-white font-medium">
                          {userDetail.activeSessionLog.browser} ({userDetail.activeSessionLog.os})
                        </div>
                      </div>
                      <div className="min-w-0">
                        <span className="text-slate-500 block">Địa chỉ IP &amp; Thời gian:</span>
                        <div className="text-[#F59E0B] font-mono">
                          {userDetail.activeSessionLog.ipAddress} •{" "}
                          {new Date(userDetail.activeSessionLog.loginAt).toLocaleTimeString("vi-VN")}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 pt-1">
                  Tài khoản hiện không có thiết bị nào đang giữ phiên hoạt động.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase">
                Nhật Ký Phiên Gần Nhất Của Người Này
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {userDetail?.recentLogs && userDetail.recentLogs.length > 0 ? (
                  userDetail.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] flex items-center justify-between gap-3 font-mono"
                    >
                      <div className="min-w-0">
                        <span className="text-white font-semibold truncate block">
                          {log.deviceName}
                        </span>
                        <div className="text-slate-500 text-[10px]">
                          IP: {log.ipAddress} • {new Date(log.loginAt).toLocaleString("vi-VN")}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                            log.status === "ACTIVE"
                              ? "text-emerald-400"
                              : log.status === "REVOKED_BY_NEW_DEVICE"
                              ? "text-[#FF2A85]"
                              : "text-slate-400"
                          }`}
                        >
                          {log.status === "ACTIVE"
                            ? "Đang hoạt động"
                            : log.status === "REVOKED_BY_NEW_DEVICE"
                            ? "Thu hồi (Thiết bị mới)"
                            : log.status === "LOGGED_OUT"
                            ? "Đã đăng xuất"
                            : log.status}
                        </span>
                        {log.revokedByDevice && (
                          <div className="text-[9px] text-slate-500 truncate max-w-[120px]">
                            {log.revokedByDevice}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">Chưa ghi nhận nhật ký nào.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono">
                Chính sách Single-Device Lock: Ngắt tức thì khi có phiên mới
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedUser.activeSessionId && (
                  <button
                    type="button"
                    onClick={() => onRevokeSession(selectedUser.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-xs font-bold text-amber-300 whitespace-nowrap transition cursor-pointer"
                  >
                    <PowerOff className="w-3.5 h-3.5 shrink-0" />
                    Thu Hồi Phiên Ngay (Force Logout)
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 whitespace-nowrap cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
