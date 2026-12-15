export interface SimulatedEmailItem {
  id: string;
  userId: string | null;
  toEmail: string;
  subject: string;
  category:
    | "REGISTER_OTP"
    | "RESET_PASSWORD_OTP"
    | "SECURITY_NEW_DEVICE_ALERT"
    | "CONTACT_INQUIRY"
    | string;
  otpCodeDisplay: string | null;
  htmlContent: string;
  deviceMetaJson: string | null;
  isRead: boolean;
  createdAt: string;
}

export type EmailCategoryFilter = "ALL" | "OTP" | "SECURITY";

export function categoryLabel(category: string): string {
  if (category === "REGISTER_OTP") return "OTP đăng ký";
  if (category === "RESET_PASSWORD_OTP") return "OTP đặt lại mật khẩu";
  if (category === "CONTACT_INQUIRY") return "Liên hệ";
  return category;
}

export function parseEmergencyUrl(mail: SimulatedEmailItem | null): string | null {
  if (!mail?.deviceMetaJson) return null;
  try {
    const parsed = JSON.parse(mail.deviceMetaJson) as { emergencyLockUrl?: string };
    if (!parsed.emergencyLockUrl) return null;
    const u = new URL(parsed.emergencyLockUrl);
    if (!u.searchParams.has("email") && mail.toEmail) {
      u.searchParams.set("email", mail.toEmail);
    }
    return `${u.pathname}${u.search}`;
  } catch {
    return null;
  }
}
