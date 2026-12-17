"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Mail,
  RefreshCw,
  Search,
} from "lucide-react";
import { ContactDetailPane } from "./ContactDetailPane";
import {
  formatContactDateTime,
  STATUS_BADGE_MAP,
  type ContactCounts,
  type ContactInquiryItem,
  type LegacySimulatedInquiryItem,
} from "./types";

const INITIAL_COUNTS: ContactCounts = { all: 0, new: 0, inProgress: 0, resolved: 0 };

export function ContactsInboxWorkspace() {
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [legacyList, setLegacyList] = useState<LegacySimulatedInquiryItem[]>([]);
  const [counts, setCounts] = useState<ContactCounts>(INITIAL_COUNTS);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NEW" | "IN_PROGRESS" | "RESOLVED">(
    "ALL"
  );
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"INBOX" | "LEGACY">("INBOX");
  const [banner, setBanner] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    try {
      setLoading(true);
      const q = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: "20",
      });
      if (searchTerm.trim()) {
        q.set("q", searchTerm.trim());
      }
      const res = await fetch(`/api/admin/contacts?${q.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        const list: ContactInquiryItem[] = json.inquiries || [];
        setInquiries(list);
        setCounts(json.counts || INITIAL_COUNTS);
        setTotalPages(json.pagination?.totalPages || 1);
        setLegacyList(json.legacySimulatedInquiries || []);
        setSelectedId((prev) =>
          prev && list.some((item) => item.id === prev) ? prev : list[0]?.id ?? null
        );
      } else {
        setBanner(json.error || "Không thể tải danh sách hộp thư liên hệ.");
      }
    } catch {
      setBanner("Lỗi kết nối máy chủ khi tải hộp thư liên hệ.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, searchTerm]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const selectedInquiry = inquiries.find((item) => item.id === selectedId) ?? null;

  const kpiCards = [
    {
      key: "ALL" as const,
      label: "Tất cả yêu cầu",
      value: counts.all,
      icon: Inbox,
      tone: "text-accent",
    },
    {
      key: "NEW" as const,
      label: "Mới tiếp nhận",
      value: counts.new,
      icon: Mail,
      tone: "text-phenol-ink",
    },
    {
      key: "IN_PROGRESS" as const,
      label: "Đang xử lý",
      value: counts.inProgress,
      icon: Clock,
      tone: "text-warning",
    },
    {
      key: "RESOLVED" as const,
      label: "Đã giải quyết",
      value: counts.resolved,
      icon: CheckCircle2,
      tone: "text-success",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="surface-card p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink">
            <Mail className="w-3.5 h-3.5" />
            <span>Admin Contact Inbox · Phản hồi SMTP</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Hộp thư Liên hệ &amp; Hỗ trợ Người dùng
          </h1>
          <p className="text-sm text-ink-secondary">
            Theo dõi yêu cầu từ biểu mẫu liên hệ công khai, phân loại trạng thái, lưu ghi chú nội
            bộ và phản hồi trực tiếp qua Gmail SMTP.
          </p>
        </div>

        <button
          type="button"
          onClick={loadContacts}
          className="btn-secondary text-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </section>

      {/* Status KPI Bar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = activeTab === "INBOX" && statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setActiveTab("INBOX");
                setStatusFilter(card.key);
                setPage(1);
              }}
              className={`surface-card p-4 text-left transition-colors cursor-pointer space-y-2 ${
                active ? "border-accent bg-accent-soft/30" : "hover:border-line-strong"
              }`}
            >
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{card.label}</span>
                <Icon className={`w-4 h-4 ${card.tone}`} />
              </div>
              <div className="font-display text-2xl font-bold text-ink tabular-nums">
                {card.value}
              </div>
            </button>
          );
        })}
      </section>

      {banner && (
        <div className="p-3.5 rounded-2xl bg-subtle border border-line text-sm text-ink flex items-center justify-between gap-2">
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs text-accent-ink underline cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Search & Legacy Tab Switcher */}
      <section className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("INBOX")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
              activeTab === "INBOX"
                ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Hộp thư chính ({counts.all})
          </button>
          {legacyList.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("LEGACY")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                activeTab === "LEGACY"
                  ? "bg-surface text-accent-ink border border-line shadow-sm font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Lưu trữ cũ SimulatedEmail ({legacyList.length})</span>
            </button>
          )}
        </div>

        {activeTab === "INBOX" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearchTerm(searchInput);
            }}
            className="flex items-center gap-2 flex-1 sm:flex-initial"
          >
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên, email, chủ đề..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-canvas border border-line-strong text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <button type="submit" className="btn-secondary !py-1.5 !px-3 text-xs">
              Tìm
            </button>
          </form>
        )}
      </section>

      {activeTab === "LEGACY" ? (
        <section className="surface-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Bản ghi liên hệ cũ (trước bảng ContactInquiry)
            </h2>
            <p className="text-xs text-ink-muted">
              Các yêu cầu liên hệ trước đây được lưu trong bảng SimulatedEmail (chỉ đọc để đối
              chiếu).
            </p>
          </div>
          <div className="space-y-3">
            {legacyList.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-canvas border border-line space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">{item.subject}</span>
                  <span className="text-ink-muted tabular-nums">
                    {formatContactDateTime(item.createdAt)}
                  </span>
                </div>
                <div className="text-xs font-code text-ink-secondary">To: {item.toEmail}</div>
              </div>
            ))}
          </div>
        </section>
      ) : loading ? (
        <div className="surface-card p-12 flex items-center justify-center gap-2 text-sm text-ink-secondary">
          <Loader2 className="w-4 h-4 animate-spin text-accent" />
          <span>Đang tải hộp thư liên hệ...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Ticket List */}
          <div className="lg:col-span-5 space-y-2.5">
            {inquiries.length === 0 ? (
              <div className="surface-card p-10 text-center text-sm text-ink-secondary">
                Chưa có yêu cầu liên hệ nào phù hợp bộ lọc.
              </div>
            ) : (
              <>
                {inquiries.map((item) => {
                  const badge = STATUS_BADGE_MAP[item.status];
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full surface-card p-4 text-left cursor-pointer transition-colors space-y-2 ${
                        isSelected ? "border-accent bg-accent-soft/30" : "hover:border-line-strong"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-ink-muted tabular-nums">
                          {formatContactDateTime(item.createdAt)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-ink line-clamp-1">
                        {item.subject}
                      </div>
                      <div className="text-xs text-ink-secondary truncate">
                        {item.fullName} · <span className="font-code">{item.email}</span>
                      </div>
                      <p className="text-xs text-ink-muted line-clamp-2">{item.message}</p>
                    </button>
                  );
                })}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2 text-xs text-ink-secondary">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="btn-secondary !py-1.5 !px-3 text-xs disabled:opacity-40"
                    >
                      Trang trước
                    </button>
                    <span className="tabular-nums">
                      Trang {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="btn-secondary !py-1.5 !px-3 text-xs disabled:opacity-40"
                    >
                      Trang sau
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Detail Pane */}
          <div className="lg:col-span-7">
            <ContactDetailPane
              inquiry={selectedInquiry}
              onUpdated={(_updated, msg) => {
                setBanner(msg);
                void loadContacts();
              }}
              onDeleted={(_deletedId, msg) => {
                setBanner(msg);
                void loadContacts();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
