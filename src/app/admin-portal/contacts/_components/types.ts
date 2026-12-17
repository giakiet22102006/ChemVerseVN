export type ContactStatus = "NEW" | "IN_PROGRESS" | "RESOLVED";

export interface ContactInquiryItem {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNote: string | null;
  replyMessage: string | null;
  repliedAt: string | null;
  repliedById: string | null;
  createdAt: string;
  updatedAt: string;
  repliedBy: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export interface LegacySimulatedInquiryItem {
  id: string;
  toEmail: string;
  subject: string;
  category: string;
  htmlContent: string;
  createdAt: string;
}

export interface ContactCounts {
  all: number;
  new: number;
  inProgress: number;
  resolved: number;
}

export const STATUS_BADGE_MAP: Record<
  ContactStatus,
  { label: string; className: string }
> = {
  NEW: {
    label: "Mới tiếp nhận",
    className: "bg-phenol-soft text-phenol-ink border-phenol/30",
  },
  IN_PROGRESS: {
    label: "Đang xử lý",
    className: "bg-warning-soft text-warning-ink border-warning/30",
  },
  RESOLVED: {
    label: "Đã giải quyết",
    className: "bg-success-soft text-success-ink border-success/30",
  },
};

export function formatContactDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
