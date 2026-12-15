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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div
        role="dialog"
        aria-modal="true"
        className="max-w-2xl w-full max-h-[90dvh] overflow-y-auto bg-surface border border-line rounded-3xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <Laptop className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink">
                Chi tiết thiết bị và khóa phiên đơn
              </h3>
              <p className="text-xs text-ink-muted truncate">
                {selectedUser.fullName} ({selectedUser.email})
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

        {deviceLoading ? (
          <div className="py-12 text-center text-ink-muted text-sm">
            Đang tải thông tin thiết bị và phiên hoạt động...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-subtle space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">Phiên hoạt động hiện tại</span>
                {selectedUser.activeSessionId ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-success-soft text-success-ink text-xs font-medium whitespace-nowrap">
                    Đang hoạt động (đơn thiết bị)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-surface border border-line text-ink-muted text-xs font-medium whitespace-nowrap">
                    Ngoại tuyến
                  </span>
                )}
              </div>

              {selectedUser.activeSessionId ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="min-w-0">
                    <span className="text-ink-muted block">Session ID</span>
                    <code className="text-accent-ink font-code text-xs truncate block mt-0.5">
                      {selectedUser.activeSessionId}
                    </code>
                  </div>
                  <div className="min-w-0">
                    <span className="text-ink-muted block">Dấu vân tay thiết bị</span>
                    <div className="text-ink font-code text-xs truncate mt-0.5">
                      {selectedUser.activeDeviceFingerprint || "N/A"}
                    </div>
                  </div>
                  {userDetail?.activeSessionLog && (
                    <>
                      <div className="min-w-0">
                        <span className="text-ink-muted block">Trình duyệt &amp; hệ điều hành</span>
                        <div className="text-ink font-medium mt-0.5">
                          {userDetail.activeSessionLog.browser} ({userDetail.activeSessionLog.os})
                        </div>
                      </div>
                      <div className="min-w-0">
                        <span className="text-ink-muted block">Địa chỉ IP &amp; thời gian</span>
                        <div className="text-ink font-code tabular-nums mt-0.5">
                          {userDetail.activeSessionLog.ipAddress} •{" "}
                          {new Date(userDetail.activeSessionLog.loginAt).toLocaleTimeString(
                            "vi-VN"
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary pt-1">
                  Tài khoản hiện không có thiết bị nào đang giữ phiên hoạt động.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-ink">
                Nhật ký phiên gần nhất của người dùng
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2">
                {userDetail?.recentLogs && userDetail.recentLogs.length > 0 ? (
                  userDetail.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-subtle text-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-ink font-semibold truncate block">
                          {log.deviceName}
                        </span>
                        <div className="text-ink-muted tabular-nums mt-0.5">
                          <span className="font-code">IP: {log.ipAddress}</span> •{" "}
                          {new Date(log.loginAt).toLocaleString("vi-VN")}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                            log.status === "ACTIVE"
                              ? "bg-success-soft text-success-ink"
                              : log.status === "REVOKED_BY_NEW_DEVICE"
                              ? "bg-phenol-soft text-phenol-ink"
                              : "bg-surface text-ink-secondary border border-line"
                          }`}
                        >
                          {log.status === "ACTIVE"
                            ? "Đang hoạt động"
                            : log.status === "REVOKED_BY_NEW_DEVICE"
                            ? "Thu hồi (thiết bị mới)"
                            : log.status === "LOGGED_OUT"
                            ? "Đã đăng xuất"
                            : log.status}
                        </span>
                        {log.revokedByDevice && (
                          <div className="text-xs text-ink-muted truncate max-w-[140px] mt-0.5">
                            {log.revokedByDevice}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-ink-muted">Chưa ghi nhận nhật ký nào.</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
              <span className="text-xs text-ink-muted">
                Chính sách đơn thiết bị: ngắt tức thì khi có phiên mới
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {selectedUser.activeSessionId && (
                  <button
                    type="button"
                    onClick={() => onRevokeSession(selectedUser.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-warning-soft hover:bg-warning/15 border border-warning/30 text-xs font-semibold text-warning-ink whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <PowerOff className="w-3.5 h-3.5 shrink-0" />
                    Thu hồi phiên ngay
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary text-xs min-h-0 py-2 px-4"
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
