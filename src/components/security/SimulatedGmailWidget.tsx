"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { useActiveExamState } from "@/hooks/useActiveExamState";
import { apiFetch } from "@/lib/api-client";
import {
  parseEmergencyUrl,
  type EmailCategoryFilter,
  type SimulatedEmailItem,
} from "./gmail/types";
import { SimulatedGmailToast } from "./gmail/SimulatedGmailToast";
import { SimulatedGmailDrawer } from "./gmail/SimulatedGmailDrawer";

interface SimulatedEmailsResponse {
  ok?: boolean;
  isSimulated?: boolean;
  emails?: SimulatedEmailItem[];
  unreadCount?: number;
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
  const { inActiveExam } = useActiveExamState(pathname);

  const [isSimulated, setIsSimulated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [emails, setEmails] = useState<SimulatedEmailItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<EmailCategoryFilter>("ALL");
  const [copiedOtp, setCopiedOtp] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMail, setToastMail] = useState<SimulatedEmailItem | null>(null);

  const lastNewestIdRef = useRef<string | null>(null);
  const initializedRef = useRef<boolean>(false);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAdminPortal = pathname?.startsWith("/admin-portal") ?? false;
  const isSuppressed = isAdminPortal || inActiveExam;

  useEffect(() => {
    if (isSuppressed) {
      setIsOpen(false);
      setToastMail(null);
    }
  }, [isSuppressed]);

  useEffect(() => {
    return () => {
      fetchAbortRef.current?.abort();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const applyFetchedEmails = useCallback((list: SimulatedEmailItem[], unread: number) => {
    setEmails(list);
    setUnreadCount(unread);

    const newest = list[0];
    if (!newest) {
      lastNewestIdRef.current = null;
      initializedRef.current = true;
      return;
    }

    if (initializedRef.current && lastNewestIdRef.current !== newest.id) {
      setToastMail(newest);
      setSelectedEmailId(newest.id);
    }
    lastNewestIdRef.current = newest.id;
    initializedRef.current = true;
  }, []);

  const fetchInbox = useCallback(
    async (showSpinner = false) => {
      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      if (showSpinner) setIsRefreshing(true);
      try {
        const res = await apiFetch<SimulatedEmailsResponse>("/api/simulated-emails?limit=25", {
          signal: controller.signal,
        });
        if (res.aborted || !res.ok || !res.data?.ok) return;

        const simEnabled = Boolean(res.data.isSimulated);
        setIsSimulated(simEnabled);
        if (!simEnabled) {
          setEmails([]);
          setUnreadCount(0);
          setToastMail(null);
          setIsOpen(false);
          return;
        }
        if (Array.isArray(res.data.emails)) {
          applyFetchedEmails(res.data.emails, Number(res.data.unreadCount || 0));
        }
      } finally {
        if (showSpinner && !controller.signal.aborted) {
          setIsRefreshing(false);
        }
      }
    },
    [applyFetchedEmails]
  );

  useEffect(() => {
    if (isSuppressed) return;
    void fetchInbox();
  }, [fetchInbox, user?.id, isSuppressed]);

  useEffect(() => {
    if (isSuppressed) return;

    const timer = isSimulated
      ? window.setInterval(() => {
          if (!document.hidden) void fetchInbox(false);
        }, 3500)
      : null;

    const handleMailDispatched = (e: Event) => {
      const custom = e as CustomEvent<{ email?: string }>;
      if (custom.detail?.email) setFilterQuery(custom.detail.email);
      void fetchInbox(true);
    };

    const handleOpenDrawer = (e: Event) => {
      const custom = e as CustomEvent<{ email?: string }>;
      if (custom.detail?.email) setFilterQuery(custom.detail.email);
      setIsOpen(true);
      void fetchInbox(true);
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
    const q = filterQuery.trim().toLowerCase();
    return emails.filter((m) => {
      const matchesQuery =
        !q || m.toEmail.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === "ALL" ||
        (categoryFilter === "OTP" &&
          (m.category === "REGISTER_OTP" || m.category === "RESET_PASSWORD_OTP")) ||
        (categoryFilter === "SECURITY" && m.category === "SECURITY_NEW_DEVICE_ALERT");
      return matchesQuery && matchesCat;
    });
  }, [emails, filterQuery, categoryFilter]);

  const selectedEmail = useMemo(() => {
    return filteredEmails.find((e) => e.id === selectedEmailId) || filteredEmails[0] || null;
  }, [filteredEmails, selectedEmailId]);

  const parsedEmergencyUrl = useMemo(() => parseEmergencyUrl(selectedEmail), [selectedEmail]);

  const markAsRead = useCallback(async (mail: SimulatedEmailItem) => {
    setSelectedEmailId(mail.id);
    if (mail.isRead) return;

    setEmails((prev) =>
      prev.map((item) => (item.id === mail.id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    await apiFetch("/api/simulated-emails", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailId: mail.id }),
    });
  }, []);

  const markAllRead = useCallback(async () => {
    setEmails((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    await apiFetch("/api/simulated-emails", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
  }, []);

  const handleCopyOtp = useCallback(async (otp: string) => {
    try {
      await navigator.clipboard.writeText(otp);
      setCopiedOtp(otp);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedOtp(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Clipboard API may be blocked by browser policy
    }
  }, []);

  if (!isSimulated || isSuppressed) {
    return null;
  }

  return (
    <>
      {toastMail && !isOpen && (
        <SimulatedGmailToast
          mail={toastMail}
          copiedOtp={copiedOtp}
          onCopyOtp={(otp) => void handleCopyOtp(otp)}
          onOpenMail={(mail) => {
            void markAsRead(mail);
            setToastMail(null);
            setIsOpen(true);
          }}
          onDismiss={() => setToastMail(null)}
        />
      )}

      {/* Nút floating góc dưới bên trái màn hình (tránh đè FloatingChemCopilot ở góc phải) */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) void fetchInbox(true);
        }}
        className="fixed bottom-5 left-5 z-[9100] flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-surface hover:bg-subtle text-ink border border-line-strong shadow-sm transition-colors cursor-pointer [color-scheme:light]"
        title="Mở hộp thư Gmail giả lập (xem OTP và cảnh báo bảo mật)"
      >
        <div className="relative flex items-center justify-center">
          <Mail className="w-5 h-5 text-accent" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-phenol text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="text-left hidden sm:block">
          <div className="text-sm font-semibold text-ink">Hộp thư Gmail giả lập</div>
          <div className="text-xs text-ink-muted">OTP và cảnh báo bảo mật</div>
        </div>
      </button>

      {isOpen && (
        <SimulatedGmailDrawer
          filteredEmails={filteredEmails}
          selectedEmail={selectedEmail}
          unreadCount={unreadCount}
          isRefreshing={isRefreshing}
          categoryFilter={categoryFilter}
          filterQuery={filterQuery}
          copiedOtp={copiedOtp}
          parsedEmergencyUrl={parsedEmergencyUrl}
          onCategoryFilterChange={setCategoryFilter}
          onFilterQueryChange={setFilterQuery}
          onRefresh={() => void fetchInbox(true)}
          onMarkAllRead={() => void markAllRead()}
          onSelectEmail={(mail) => void markAsRead(mail)}
          onCopyOtp={(otp) => void handleCopyOtp(otp)}
          onNavigateEmergency={(url) => {
            setIsOpen(false);
            router.push(url);
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
