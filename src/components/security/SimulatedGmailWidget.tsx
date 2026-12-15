"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing,
  Check,
  CheckCheck,
  Copy,
  Inbox,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

interface SimulatedEmailItem {
  id: string;
  userId: string | null;
  toEmail: string;
  subject: string;
  category: "REGISTER_OTP" | "RESET_PASSWORD_OTP" | "SECURITY_NEW_DEVICE_ALERT" | "CONTACT_INQUIRY" | string;
  otpCodeDisplay: string | null;
  htmlContent: string;
  deviceMetaJson: string | null;
  isRead: boolean;
  createdAt: string;
}

/**
 * WIDGET "HỘP THƯ GMAIL GIẢ LẬP IN-APP" (Góc dưới bên trái màn hình):
 * Giúp xem ngay lập tức mã OTP 6 chữ số (Đăng ký & Quên mật khẩu) và Email Cảnh báo Thiết bị Lạ
 * kèm nút "Khóa tài khoản & Đổi mật khẩu khẩn cấp" khi kiểm thử mà không phụ thuộc SMTP bên ngoài.
 */
export function SimulatedGmailWidget() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useSessionGuard();

  const [isSimulated, setIsSimulated] = useState(false);
  const [inActiveExam, setInActiveExam] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [emails, setEmails] = useState<SimulatedEmailItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "OTP" | "SECURITY">("ALL");
  const [copiedOtp, setCopiedOtp] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMail, setToastMail] = useState<SimulatedEmailItem | null>(null);

  const lastNewestIdRef = useRef<string | null>(null);
  const initializedRef = useRef<boolean>(false);

  const isAdminPortal = pathname?.startsWith("/admin-portal") ?? false;
  const isSuppressed = isAdminPortal || inActiveExam;

  useEffect(() => {
    const syncFromDom = () => {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    };
    syncFromDom();

    const handleExamState = (event: Event) => {
      const custom = event as CustomEvent<{ inActiveExam?: boolean }>;
      if (typeof custom.detail?.inActiveExam === "boolean") {
        setInActiveExam(custom.detail.inActiveExam);
      } else {
        syncFromDom();
      }
    };

    window.addEventListener("chemverse:exam-state", handleExamState);
    return () => window.removeEventListener("chemverse:exam-state", handleExamState);
  }, []);

  useEffect(() => {
    if (!pathname?.startsWith("/student/exam")) {
      setInActiveExam(false);
    } else if (typeof document !== "undefined") {
      setInActiveExam(document.body.dataset.inActiveExam === "true");
    }
  }, [pathname]);

  useEffect(() => {
    if (isSuppressed) {
      setIsOpen(false);
      setToastMail(null);
    }
  }, [isSuppressed]);

  const fetchInbox = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const res = await fetch("/api/simulated-emails?limit=25", { cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        const simEnabled = Boolean(data.isSimulated);
        setIsSimulated(simEnabled);
        if (!simEnabled) {
          setEmails([]);
          setUnreadCount(0);
          setToastMail(null);
          setIsOpen(false);
          return;
        }
        if (Array.isArray(data.emails)) {
          const list: SimulatedEmailItem[] = data.emails;
          setEmails(list);
          setUnreadCount(Number(data.unreadCount || 0));

          if (list.length > 0) {
            const newest = list[0];
            if (initializedRef.current && lastNewestIdRef.current !== newest.id) {
              setToastMail(newest);
              setSelectedEmailId(newest.id);
            }
            lastNewestIdRef.current = newest.id;
          } else {
            lastNewestIdRef.current = null;
          }
          initializedRef.current = true;
        }
      }
    } catch {
      // ignore transient error
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isSuppressed) return;
    fetchInbox();
  }, [fetchInbox, user?.id, isSuppressed]);

  useEffect(() => {
    if (isSuppressed) return;

    // Chỉ bật vòng lặp polling 3.5s khi môi trường thật sự bật hộp thư giả lập;
    // tránh spam /api/simulated-emails liên tục trên production.
    const timer = isSimulated
      ? window.setInterval(() => {
          fetchInbox(false);
        }, 3500)
      : null;

    const handleMailDispatched = (e: Event) => {
      const custom = e as CustomEvent<{ email?: string }>;
      if (custom.detail?.email) {
        setFilterQuery(custom.detail.email);
      }
      fetchInbox(true);
    };

    const handleOpenDrawer = (e: Event) => {
      const custom = e as CustomEvent<{ email?: string }>;
      if (custom.detail?.email) {
        setFilterQuery(custom.detail.email);
      }
      setIsOpen(true);
      fetchInbox(true);
    };

    window.addEventListener("chemverse:mail-dispatched", handleMailDispatched);
    window.addEventListener("chemverse:open-gmail", handleOpenDrawer);

    return () => {
      if (timer !== null) window.clearInterval(timer);
      window.removeEventListener("chemverse:mail-dispatched", handleMailDispatched);
      window.removeEventListener("chemverse:open-gmail", handleOpenDrawer);
    };
  }, [fetchInbox, isSuppressed, isSimulated]);

  // Tự ẩn toast thông báo thư mới sau 7 giây
  useEffect(() => {
    if (!toastMail) return;
    const t = window.setTimeout(() => setToastMail(null), 7000);
    return () => window.clearTimeout(t);
  }, [toastMail]);

  const filteredEmails = useMemo(() => {
    return emails.filter((m) => {
      const matchesQuery =
        !filterQuery.trim() ||
        m.toEmail.toLowerCase().includes(filterQuery.trim().toLowerCase()) ||
        m.subject.toLowerCase().includes(filterQuery.trim().toLowerCase());

      const matchesCat =
        categoryFilter === "ALL" ||
        (categoryFilter === "OTP" &&
          (m.category === "REGISTER_OTP" || m.category === "RESET_PASSWORD_OTP")) ||
        (categoryFilter === "SECURITY" && m.category === "SECURITY_NEW_DEVICE_ALERT");

      return matchesQuery && matchesCat;
    });
  }, [emails, filterQuery, categoryFilter]);

  const selectedEmail = useMemo(() => {
    return (
      filteredEmails.find((e) => e.id === selectedEmailId) ||
      filteredEmails[0] ||
      null
    );
  }, [filteredEmails, selectedEmailId]);

  const markAsRead = async (mail: SimulatedEmailItem) => {
    setSelectedEmailId(mail.id);
    if (mail.isRead) return;

    setEmails((prev) => prev.map((item) => (item.id === mail.id ? { ...item, isRead: true } : item)));
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await fetch("/api/simulated-emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailId: mail.id }),
      });
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    setEmails((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    try {
      await fetch("/api/simulated-emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
    } catch {
      // ignore
    }
  };

  const handleCopyOtp = async (otp: string) => {
    try {
      await navigator.clipboard.writeText(otp);
      setCopiedOtp(otp);
      window.setTimeout(() => setCopiedOtp(null), 2000);
    } catch {
      // ignore
    }
  };

  const parsedEmergencyUrl = useMemo(() => {
    if (!selectedEmail?.deviceMetaJson) return null;
    try {
      const parsed = JSON.parse(selectedEmail.deviceMetaJson);
      if (parsed.emergencyLockUrl) {
        const u = new URL(parsed.emergencyLockUrl);
        if (!u.searchParams.has("email") && selectedEmail.toEmail) {
          u.searchParams.set("email", selectedEmail.toEmail);
        }
        return `${u.pathname}${u.search}`;
      }
      return null;
    } catch {
      return null;
    }
  }, [selectedEmail]);

  if (!isSimulated || isSuppressed) {
    return null;
  }

  const categoryLabel = (category: string) => {
    if (category === "REGISTER_OTP") return "OTP đăng ký";
    if (category === "RESET_PASSWORD_OTP") return "OTP đặt lại mật khẩu";
    if (category === "CONTACT_INQUIRY") return "Liên hệ";
    return category;
  };

  return (
    <>
      {/* Toast nổi góc dưới bên trái khi vừa có OTP mới hoặc cảnh báo thiết bị lạ. */}
      {toastMail && !isOpen && (
        <div
          role="status"
          className="fixed bottom-20 left-5 z-[9100] w-80 sm:w-96 max-w-[calc(100vw-2.5rem)] rounded-2xl bg-surface text-ink border border-line shadow-sm p-4 [color-scheme:light]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <BellRing className="w-4 h-4 text-accent" aria-hidden="true" />
              Thư mới trong hộp thư giả lập
            </div>
            <button
              type="button"
              onClick={() => setToastMail(null)}
              aria-label="Đóng thông báo thư mới"
              className="text-ink-muted hover:text-ink transition-colors cursor-pointer rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm font-medium text-ink mt-1.5 line-clamp-1">
            {toastMail.subject}
          </p>
          <p className="text-xs text-ink-muted mt-0.5">Tới: {toastMail.toEmail}</p>

          {toastMail.otpCodeDisplay && (
            <div className="mt-2.5 flex items-center justify-between bg-subtle border border-line rounded-xl px-3 py-2">
              <span className="text-sm text-ink-secondary">Mã OTP</span>
              <div className="flex items-center gap-2">
                <span className="font-code text-lg font-semibold tabular-nums tracking-wider text-ink">
                  {toastMail.otpCodeDisplay}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyOtp(toastMail.otpCodeDisplay!)}
                  className="px-2 py-1 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  {copiedOtp === toastMail.otpCodeDisplay ? "Đã chép" : "Sao chép"}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              markAsRead(toastMail);
              setToastMail(null);
              setIsOpen(true);
            }}
            className="mt-2.5 w-full py-1.5 rounded-lg text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-ink transition-colors cursor-pointer"
          >
            Xem toàn bộ nội dung email
          </button>
        </div>
      )}

      {/* Nút floating góc dưới bên trái màn hình (tránh đè FloatingChemCopilot ở góc phải) */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) fetchInbox(true);
        }}
        className="fixed bottom-5 left-5 z-[9100] flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-surface hover:bg-subtle text-ink border border-line-strong shadow-sm transition-colors cursor-pointer [color-scheme:light]"
        title="Mở hộp thư Gmail giả lập (xem OTP và cảnh báo bảo mật)"
      >
        <div className="relative flex items-center justify-center">
          <Mail className="w-5 h-5 text-accent" aria-hidden="true" />
          {unreadCount > 0 && (
            // Badge nền phenol đặc nên dùng chữ trắng
            <span className="absolute -top-2 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-phenol text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="text-left hidden sm:block">
          <div className="text-sm font-semibold text-ink">Hộp thư Gmail giả lập</div>
          <div className="text-xs text-ink-muted">
            OTP và cảnh báo bảo mật
          </div>
        </div>
      </button>

      {/* Drawer / Modal Hộp thư Gmail giả lập neo ở góc dưới bên trái */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[9190] bg-ink/50"
            onClick={() => setIsOpen(false)}
          />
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
                  onClick={() => fetchInbox(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-sm font-medium text-ink border border-line-strong transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-accent" : "text-ink-muted"}`} aria-hidden="true" />
                  Làm mới
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-sm font-medium text-ink border border-line-strong transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                    Đánh dấu đã đọc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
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
                {(
                  [
                    { id: "ALL", label: "Tất cả thư" },
                    { id: "OTP", label: "Mã OTP" },
                    { id: "SECURITY", label: "Cảnh báo thiết bị lạ" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === tab.id}
                    onClick={() => setCategoryFilter(tab.id)}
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
                  onChange={(e) => setFilterQuery(e.target.value)}
                  aria-label="Lọc theo địa chỉ email"
                  placeholder="Lọc theo địa chỉ @gmail.com..."
                  className="w-full px-3 py-1.5 rounded-lg bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
                />
                {filterQuery && (
                  <button
                    type="button"
                    onClick={() => setFilterQuery("")}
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
                        onClick={() => markAsRead(mail)}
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
                                <KeyRound className="w-3 h-3" aria-hidden="true" /> {categoryLabel(mail.category)}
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
                      <h4 className="text-base font-semibold text-ink">
                        {selectedEmail.subject}
                      </h4>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-secondary">
                        <div>
                          Người nhận:{" "}
                          <strong className="font-medium text-ink">
                            {selectedEmail.toEmail}
                          </strong>
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {new Date(selectedEmail.createdAt).toLocaleString("vi-VN")}
                        </div>
                      </div>

                      {/* Thanh công cụ nhanh cho mã OTP 6 số */}
                      {selectedEmail.otpCodeDisplay && (
                        <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                          <div className="text-sm text-ink-secondary">
                            Mã xác thực 6 số
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyOtp(selectedEmail.otpCodeDisplay!)}
                            className="btn-primary"
                          >
                            {copiedOtp === selectedEmail.otpCodeDisplay ? (
                              <>
                                <Check className="w-4 h-4" aria-hidden="true" /> Đã sao chép
                                <span className="font-code tabular-nums">{selectedEmail.otpCodeDisplay}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" aria-hidden="true" /> Sao chép
                                <span className="font-code tabular-nums">{selectedEmail.otpCodeDisplay}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Thanh công cụ khóa khẩn cấp cho email cảnh báo thiết bị lạ */}
                      {parsedEmergencyUrl && (
                        <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                          <div className="text-sm text-phenol-ink">
                            Không phải bạn đăng nhập? Khóa tài khoản ngay.
                          </div>
                          {/* Hành động nguy hiểm: nền phenol đặc, chữ trắng */}
                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              router.push(parsedEmergencyUrl);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-phenol hover:bg-phenol-ink text-white font-semibold text-sm transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            Khóa tài khoản và đổi mật khẩu
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Nội dung HTML chuẩn của thư */}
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
      )}
    </>
  );
}
