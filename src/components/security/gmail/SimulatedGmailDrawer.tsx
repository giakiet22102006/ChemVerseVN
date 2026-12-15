"use client";

import React from "react";
import {
  Check,
  CheckCheck,
  Copy,
  Inbox,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  categoryLabel,
  type EmailCategoryFilter,
  type SimulatedEmailItem,
} from "./types";

interface SimulatedGmailDrawerProps {
  filteredEmails: SimulatedEmailItem[];
  selectedEmail: SimulatedEmailItem | null;
  unreadCount: number;
  isRefreshing: boolean;
  categoryFilter: EmailCategoryFilter;
  filterQuery: string;
  copiedOtp: string | null;
  parsedEmergencyUrl: string | null;
  onCategoryFilterChange: (filter: EmailCategoryFilter) => void;
  onFilterQueryChange: (query: string) => void;
  onRefresh: () => void;
  onMarkAllRead: () => void;
  onSelectEmail: (mail: SimulatedEmailItem) => void;
  onCopyOtp: (otp: string) => void;
  onNavigateEmergency: (url: string) => void;
  onClose: () => void;
}

const FILTER_TABS: Array<{ id: EmailCategoryFilter; label: string }> = [
  { id: "ALL", label: "Tất cả thư" },
  { id: "OTP", label: "Mã OTP" },
  { id: "SECURITY", label: "Cảnh báo thiết bị lạ" },
];

export function SimulatedGmailDrawer({
  filteredEmails,
  selectedEmail,
  unreadCount,
  isRefreshing,
  categoryFilter,
  filterQuery,
  copiedOtp,
  parsedEmergencyUrl,
  onCategoryFilterChange,
  onFilterQueryChange,
  onRefresh,
  onMarkAllRead,
  onSelectEmail,
  onCopyOtp,
  onNavigateEmergency,
  onClose,
}: SimulatedGmailDrawerProps) {
  const selectedOtp = selectedEmail?.otpCodeDisplay ?? null;

  return (
    <>
      <div className="fixed inset-0 z-[9190] bg-ink/50" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="simulated-gmail-title"
        className="fixed bottom-5 left-5 right-5 sm:right-auto z-[9200] sm:w-[min(calc(100vw-2.5rem),60rem)] h-[82vh] rounded-3xl bg-surface text-ink border border-line shadow-sm flex flex-col overflow-hidden [color-scheme:light]"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-surface border-b border-line flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent shrink-0">
              <Inbox className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 id="simulated-gmail-title" className="font-display text-base font-semibold text-ink">
                Hộp thư Gmail giả lập
              </h3>
              <p className="text-sm text-ink-secondary">
                Nhận mã OTP 6 số (đăng ký, quên mật khẩu) và cảnh báo đăng nhập thiết bị lạ khi kiểm thử.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-sm font-medium text-ink border border-line-strong transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-accent" : "text-ink-muted"}`}
                aria-hidden="true"
              />
              Làm mới
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-sm font-medium text-ink border border-line-strong transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                Đánh dấu đã đọc
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thư giả lập"
              className="p-2 rounded-xl bg-surface hover:bg-subtle text-ink-muted hover:text-ink border border-line-strong transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-2.5 bg-subtle border-b border-line flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Lọc loại thư"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-surface border border-line"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={categoryFilter === tab.id}
                onClick={() => onCategoryFilterChange(tab.id)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  categoryFilter === tab.id
                    ? "bg-accent-soft text-accent-ink"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => onFilterQueryChange(e.target.value)}
              aria-label="Lọc theo địa chỉ email"
              placeholder="Lọc theo địa chỉ @gmail.com..."
              className="w-full px-3 py-1.5 rounded-lg bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => onFilterQueryChange("")}
                className="text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        {/* Main Split View */}
        <div className="flex-1 flex flex-col md:grid md:grid-cols-12 min-h-0">
          {/* Left Email List */}
          <div className="shrink-0 md:col-span-5 border-b md:border-b-0 md:border-r border-line overflow-y-auto divide-y divide-line max-h-52 md:max-h-none bg-surface">
            {filteredEmails.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-muted space-y-2">
                <Inbox className="w-6 h-6 text-ink-muted mx-auto" aria-hidden="true" />
                <p>Chưa có email nào khớp bộ lọc hiện tại.</p>
              </div>
            ) : (
              filteredEmails.map((mail) => {
                const isSelected = selectedEmail?.id === mail.id;
                const isAlert = mail.category === "SECURITY_NEW_DEVICE_ALERT";
                return (
                  <button
                    key={mail.id}
                    type="button"
                    onClick={() => onSelectEmail(mail)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-full text-left p-3.5 transition-colors flex flex-col gap-1 cursor-pointer border-l-4 ${
                      isSelected
                        ? "bg-accent-soft border-l-accent"
                        : "border-l-transparent hover:bg-subtle"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${
                          isAlert
                            ? "bg-phenol-soft text-phenol-ink border-phenol/30"
                            : "bg-subtle text-ink-secondary border-line"
                        }`}
                      >
                        {isAlert ? (
                          <>
                            <ShieldAlert className="w-3 h-3" aria-hidden="true" /> Cảnh báo bảo mật
                          </>
                        ) : (
                          <>
                            <KeyRound className="w-3 h-3" aria-hidden="true" />{" "}
                            {categoryLabel(mail.category)}
                          </>
                        )}
                      </span>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {new Date(mail.createdAt).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-0.5">
                      {!mail.isRead && (
                        <span className="w-2 h-2 rounded-full bg-accent shrink-0" aria-label="Chưa đọc" />
                      )}
                      <span
                        className={`text-sm line-clamp-1 ${
                          mail.isRead ? "text-ink-secondary font-normal" : "text-ink font-semibold"
                        }`}
                      >
                        {mail.subject}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="truncate">Tới: {mail.toEmail}</span>
                      {mail.otpCodeDisplay && (
                        <span className="font-code font-semibold tabular-nums text-ink bg-subtle px-2 py-0.5 rounded border border-line shrink-0">
                          OTP: {mail.otpCodeDisplay}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Email Content Preview */}
          <div className="flex-1 min-h-0 md:col-span-7 overflow-y-auto p-5 bg-canvas space-y-4">
            {!selectedEmail ? (
              <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                Chọn một email ở danh sách bên trái để xem nội dung chi tiết.
              </div>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-surface border border-line space-y-2">
                  <h4 className="text-base font-semibold text-ink">{selectedEmail.subject}</h4>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-secondary">
                    <div>
                      Người nhận:{" "}
                      <strong className="font-medium text-ink">{selectedEmail.toEmail}</strong>
                    </div>
                    <div className="text-xs text-ink-muted tabular-nums">
                      {new Date(selectedEmail.createdAt).toLocaleString("vi-VN")}
                    </div>
                  </div>

                  {selectedOtp && (
                    <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm text-ink-secondary">Mã xác thực 6 số</div>
                      <button
                        type="button"
                        onClick={() => onCopyOtp(selectedOtp)}
                        className="btn-primary"
                      >
                        {copiedOtp === selectedOtp ? (
                          <>
                            <Check className="w-4 h-4" aria-hidden="true" /> Đã sao chép
                            <span className="font-code tabular-nums">{selectedOtp}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" aria-hidden="true" /> Sao chép
                            <span className="font-code tabular-nums">{selectedOtp}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {parsedEmergencyUrl && (
                    <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm text-phenol-ink">
                        Không phải bạn đăng nhập? Khóa tài khoản ngay.
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateEmergency(parsedEmergencyUrl)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-phenol hover:bg-phenol-ink text-white font-semibold text-sm transition-colors cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        Khóa tài khoản và đổi mật khẩu
                      </button>
                    </div>
                  )}
                </div>

                <div
                  className="rounded-2xl overflow-hidden border border-line bg-surface"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.htmlContent }}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
