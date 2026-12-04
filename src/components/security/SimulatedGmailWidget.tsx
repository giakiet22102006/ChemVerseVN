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
  Sparkles,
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

  return (
    <>
      {/* Toast nổi góc dưới bên trái khi vừa có OTP mới hoặc Cảnh báo Thiết bị Lạ */}
      {toastMail && !isOpen && (
        <div className="fixed bottom-20 left-5 z-[9100] w-80 sm:w-96 max-w-[calc(100vw-2.5rem)] rounded-2xl bg-slate-900/95 border border-[#00F5D4]/60 shadow-[0_12px_40px_rgba(0,245,212,0.28)] p-4 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#00F5D4]">
              <BellRing className="w-4 h-4 animate-bounce" />
              GMAIL GIẢ LẬP IN-APP • THƯ MỚI!
            </div>
            <button
              type="button"
              onClick={() => setToastMail(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs font-semibold text-white mt-1.5 line-clamp-1">
            {toastMail.subject}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Tới: {toastMail.toEmail}</p>

          {toastMail.otpCodeDisplay && (
            <div className="mt-2.5 flex items-center justify-between bg-slate-950 border border-[#00F5D4]/40 rounded-xl px-3 py-2">
              <span className="text-xs text-slate-300">Mã OTP 6 số:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-black tracking-widest text-[#00F5D4]">
                  {toastMail.otpCodeDisplay}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyOtp(toastMail.otpCodeDisplay!)}
                  className="px-2 py-1 rounded-lg bg-[#00F5D4]/15 text-[#00F5D4] text-[11px] font-bold hover:bg-[#00F5D4]/25 cursor-pointer"
                >
                  {copiedOtp === toastMail.otpCodeDisplay ? "Đã chép!" : "Copy"}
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
            className="mt-2.5 w-full py-1.5 rounded-lg bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 text-[#00F5D4] text-xs font-bold transition cursor-pointer"
          >
            Mở xem toàn bộ nội dung Email →
          </button>
        </div>
      )}

      {/* Nút Floating góc dưới bên trái màn hình (tránh đè FloatingChemCopilot ở góc phải) */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) fetchInbox(true);
        }}
        className="fixed bottom-5 left-5 z-[9100] flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 hover:bg-slate-800/95 border border-[#00F5D4]/40 shadow-[0_8px_32px_rgba(0,0,0,0.5),0_0_20px_rgba(0,245,212,0.2)] text-slate-100 transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer backdrop-blur-xl"
        title="Mở Hộp thư Gmail Giả lập In-App (Xem OTP & Cảnh báo Bảo mật)"
      >
        <div className="relative flex items-center justify-center">
          <Mail className="w-5 h-5 text-[#00F5D4]" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-[#FF2A85] text-white text-[10px] font-black flex items-center justify-center shadow-lg shadow-[#FF2A85]/50 animate-pulse">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="text-left hidden sm:block">
          <div className="text-xs font-bold tracking-tight text-white">Hộp thư Gmail Giả lập</div>
          <div className="text-[11px] text-[#00F5D4] font-medium tracking-tight">
            OTP &amp; Security Alert
          </div>
        </div>
      </button>

      {/* Drawer / Modal Hộp thư Gmail Giả lập neo ở góc dưới bên trái */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[9190] bg-black/70 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
          />
          <div className="fixed bottom-5 left-5 right-5 sm:right-auto z-[9200] sm:w-[min(calc(100vw-2.5rem),60rem)] h-[82vh] rounded-3xl bg-[#0A0F1D] border border-[#00F5D4]/40 shadow-[0_0_60px_rgba(0,245,212,0.2)] flex flex-col overflow-hidden">
            {/* Top Bar */}
            <div className="px-5 py-3.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] shrink-0">
                  <Inbox className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm md:text-base font-extrabold text-white">
                      Hộp Thư Gmail Giả Lập In-App (ChemVerse Mail Sandbox)
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0">
                      SMTP + IN-APP SYNC
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Nhận trực tiếp mã OTP 6 số (Đăng ký / Quên mật khẩu) &amp; Cảnh báo Đăng nhập Thiết bị Lạ khi kiểm thử.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchInbox(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#00F5D4]" : ""}`} />
                  Làm mới
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-[#00F5D4]" />
                    Đánh dấu đã đọc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="px-5 py-2.5 bg-slate-950/80 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "ALL", label: "Tất cả thư" },
                    { id: "OTP", label: "Mã OTP 6 số" },
                    { id: "SECURITY", label: "Cảnh báo Thiết bị Lạ" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      categoryFilter === tab.id
                        ? "bg-[#00F5D4]/20 text-[#00F5D4] border border-[#00F5D4]/40"
                        : "text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800"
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
                  placeholder="Lọc theo địa chỉ @gmail.com..."
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00F5D4]"
                />
                {filterQuery && (
                  <button
                    type="button"
                    onClick={() => setFilterQuery("")}
                    className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    Xóa
                  </button>
                )}
              </div>
            </div>

            {/* Main Split View */}
            <div className="flex-1 flex flex-col md:grid md:grid-cols-12 min-h-0">
              {/* Left Email List */}
              <div className="shrink-0 md:col-span-5 border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto divide-y divide-slate-800/70 max-h-52 md:max-h-none">
                {filteredEmails.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                    <Sparkles className="w-6 h-6 text-slate-600 mx-auto" />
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
                        className={`w-full text-left p-3.5 transition flex flex-col gap-1 cursor-pointer ${
                          isSelected
                            ? "bg-slate-800/90 border-l-4 border-l-[#00F5D4]"
                            : "hover:bg-slate-900/70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              isAlert
                                ? "bg-[#FF2A85]/20 text-[#FF2A85] border border-[#FF2A85]/40"
                                : "bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30"
                            }`}
                          >
                            {isAlert ? (
                              <>
                                <ShieldAlert className="w-3 h-3" /> SECURITY ALERT
                              </>
                            ) : (
                              <>
                                <KeyRound className="w-3 h-3" /> {mail.category}
                              </>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(mail.createdAt).toLocaleTimeString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-0.5">
                          {!mail.isRead && (
                            <span className="w-2 h-2 rounded-full bg-[#00F5D4] shrink-0" />
                          )}
                          <span
                            className={`text-xs line-clamp-1 ${
                              mail.isRead ? "text-slate-300 font-medium" : "text-white font-bold"
                            }`}
                          >
                            {mail.subject}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="truncate">Tới: {mail.toEmail}</span>
                          {mail.otpCodeDisplay && (
                            <span className="font-mono font-extrabold text-[#00F5D4] bg-slate-950 px-2 py-0.5 rounded border border-[#00F5D4]/30">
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
              <div className="flex-1 min-h-0 md:col-span-7 overflow-y-auto p-5 bg-slate-950/60 space-y-4">
                {!selectedEmail ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Chọn một email ở danh sách bên trái để xem nội dung chi tiết.
                  </div>
                ) : (
                  <>
                    <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                      <h4 className="text-sm md:text-base font-bold text-white">
                        {selectedEmail.subject}
                      </h4>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <div>
                          Người nhận:{" "}
                          <strong className="text-[#00F5D4] font-mono">
                            {selectedEmail.toEmail}
                          </strong>
                        </div>
                        <div className="font-mono text-[11px]">
                          {new Date(selectedEmail.createdAt).toLocaleString("vi-VN")}
                        </div>
                      </div>

                      {/* Thanh công cụ nhanh cho Mã OTP 6 số */}
                      {selectedEmail.otpCodeDisplay && (
                        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-slate-300">
                            Mã xác thực 6 số trích xuất nhanh:
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyOtp(selectedEmail.otpCodeDisplay!)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 font-mono font-black text-sm shadow-lg shadow-[#00F5D4]/20 cursor-pointer"
                          >
                            {copiedOtp === selectedEmail.otpCodeDisplay ? (
                              <>
                                <Check className="w-4 h-4" /> ĐÃ SAO CHÉP: {selectedEmail.otpCodeDisplay}
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" /> COPY OTP: {selectedEmail.otpCodeDisplay}
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Thanh công cụ Khóa khẩn cấp cho Email Cảnh báo Thiết bị Lạ */}
                      {parsedEmergencyUrl && (
                        <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-rose-300">
                            Phát hiện đăng nhập trái phép? Kích hoạt khóa khẩn cấp ngay:
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              router.push(parsedEmergencyUrl);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF2A85] to-rose-600 hover:brightness-110 text-white font-bold text-xs shadow-lg shadow-rose-600/30 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Khóa tài khoản &amp; Đổi mật khẩu khẩn cấp
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Nội dung HTML chuẩn của thư */}
                    <div
                      className="rounded-2xl overflow-hidden border border-slate-800"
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
