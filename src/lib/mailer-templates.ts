/**
 * HTML email templates & URL/HTML escaping helpers for ChemVerse VN Mailer.
 */

/**
 * Escape ký tự HTML nhạy cảm trước khi chèn vào template email hoặc SimulatedEmail.
 */
export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Đảm bảo liên kết khóa khẩn cấp luôn mang tham số `&email=...` phục vụ trang xác nhận & khôi phục.
 */
export function appendEmailToEmergencyLockUrl(rawUrl: string, toEmail: string): string {
  const normalizedEmail = toEmail.toLowerCase().trim();
  if (!rawUrl || !normalizedEmail) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.has("email")) {
      return rawUrl;
    }
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}email=${encodeURIComponent(normalizedEmail)}`;
  } catch {
    if (/[?&]email=/.test(rawUrl)) {
      return rawUrl;
    }
    const separator = rawUrl.includes("?") ? "&" : "?";
    return `${rawUrl}${separator}email=${encodeURIComponent(normalizedEmail)}`;
  }
}

/**
 * Template HTML Hóa học (Molecular Lab UI) cho Email OTP Xác thực Đăng ký Gmail
 */
export function buildRegisterOtpEmailHtml(params: {
  fullName: string;
  email: string;
  otpCode: string;
  expiresInMinutes: number;
  roleLabel: string;
}): string {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeOtp = escapeHtml(params.otpCode);
  const safeRoleLabel = escapeHtml(params.roleLabel);

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:1px solid rgba(0,245,212,0.45);max-width:600px;margin:0 auto;">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:16px;margin-bottom:20px;">
      <div>
        <span style="display:inline-block;background:rgba(0,245,212,0.14);color:#00F5D4;border:1px solid rgba(0,245,212,0.4);padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;">
          MOLECULAR SECURITY LAB • CuSO₄·5H₂O
        </span>
        <h2 style="color:#FFFFFF;margin:10px 0 0 0;font-size:20px;">🧪 Xác Thực Tài Khoản Gmail — ChemVerse VN</h2>
      </div>
    </div>

    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;margin:0 0 12px 0;">
      Xin chào <strong style="color:#FFFFFF;">${safeName}</strong> (<span style="color:#00F5D4;">${safeRoleLabel}</span>),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;margin:0 0 18px 0;">
      Bạn vừa đăng ký tài khoản học tập Hóa học THPT trên <strong>ChemVerse VN</strong> với địa chỉ Gmail <strong>${safeEmail}</strong>. Vui lòng nhập mã xúc tác xác thực OTP 6 chữ số dưới đây để kích hoạt tài khoản:
    </p>

    <div style="text-align:center;margin:24px 0;">
      <div style="display:inline-block;background:#111827;border:2px solid #00F5D4;box-shadow:0 0 24px rgba(0,245,212,0.25);border-radius:14px;padding:16px 32px;">
        <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">MÃ XÁC THỰC OTP (SHA-256 PROTECTED)</div>
        <div style="font-family:'Courier New',monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:#00F5D4;">${safeOtp}</div>
      </div>
    </div>

    <div style="background:rgba(245,158,11,0.1);border-left:4px solid #F59E0B;padding:12px 16px;border-radius:8px;font-size:12.5px;color:#FDE68A;line-height:1.5;">
      <strong>⏱ Thời hạn hiệu lực:</strong> Mã OTP có hiệu lực trong vòng <strong>${params.expiresInMinutes} phút</strong> và chỉ cho phép nhập sai tối đa <strong>5 lần</strong>.<br/>
      Tuyệt đối không chia sẻ mã này cho bất kỳ ai để bảo vệ tài khoản học tập của bạn.
    </div>

    <p style="font-size:11px;color:#64748B;margin-top:20px;border-top:1px solid rgba(148,163,184,0.15);padding-top:12px;">
      ChemVerse VN — Nền tảng Học tập, Ôn tập & Luyện thi Môn Hóa học THPT (GDPT 2018 & Cấu trúc Đề thi 2025).
    </p>
  </div>
  `;
}

/**
 * Template HTML Hóa học cho Email Khôi phục Mật khẩu (Forgot Password / Emergency Reset)
 */
export function buildPasswordResetOtpEmailHtml(params: {
  fullName: string;
  email: string;
  otpCode: string;
  expiresInMinutes: number;
  isEmergency?: boolean;
}): string {
  const accent = params.isEmergency ? "#FF2A85" : "#8B5CF6";
  const badgeText = params.isEmergency
    ? "EMERGENCY ACCOUNT LOCK • KHÔI PHỤC KHẨN CẤP"
    : "PASSWORD RECOVERY LAB • KMnO₄ PROTOCOL";
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeOtp = escapeHtml(params.otpCode);

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:1px solid ${accent};max-width:600px;margin:0 auto;">
    <span style="display:inline-block;background:rgba(139,92,246,0.16);color:${accent};border:1px solid ${accent};padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;">
      ${badgeText}
    </span>
    <h2 style="color:#FFFFFF;margin:12px 0 12px 0;font-size:20px;">
      ${params.isEmergency ? "🚨 Tài Khoản Đã Khóa Bảo Vệ — Mã Đổi Mật Khẩu Khẩn Cấp" : "🔐 Mã Khôi Phục Mật Khẩu Gmail — ChemVerse VN"}
    </h2>

    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      Xin chào <strong style="color:#FFFFFF;">${safeName}</strong> (${safeEmail}),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      ${
        params.isEmergency
          ? "Hệ thống đã lập tức <strong>khóa tạm thời tài khoản và ngắt kết nối toàn bộ thiết bị đang đăng nhập</strong> theo yêu cầu bảo mật khẩn cấp của bạn. Hãy sử dụng mã OTP 6 chữ số dưới đây để đặt mật khẩu mới và mở khóa tài khoản:"
          : "Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản ChemVerse VN của bạn. Sử dụng mã khôi phục 6 chữ số dưới đây:"
      }
    </p>

    <div style="text-align:center;margin:24px 0;">
      <div style="display:inline-block;background:#111827;border:2px solid ${accent};border-radius:14px;padding:16px 32px;">
        <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">MÃ KHÔI PHỤC 6 SỐ</div>
        <div style="font-family:'Courier New',monospace;font-size:34px;font-weight:900;letter-spacing:10px;color:${accent};">${safeOtp}</div>
      </div>
    </div>

    <div style="background:rgba(255,42,133,0.1);border-left:4px solid #FF2A85;padding:12px 16px;border-radius:8px;font-size:12.5px;color:#FECDD3;line-height:1.5;">
      <strong>🛡 Cơ chế Chống Brute-Force:</strong> Mã có thời hạn <strong>${params.expiresInMinutes} phút</strong> và tự động hủy nếu nhập sai quá <strong>5 lần</strong>. Ngay khi đổi mật khẩu thành công, toàn bộ thiết bị đang đăng nhập sẽ bị đăng xuất tức thời.
    </div>
  </div>
  `;
}

/**
 * Template HTML Cảnh báo Đăng nhập Thiết bị Mới + Nút Khóa Tài Khoản & Đổi Mật Khẩu Khẩn Cấp
 */
export function buildNewDeviceAlertEmailHtml(params: {
  fullName: string;
  email: string;
  newDevice: string;
  browser: string;
  os: string;
  ipAddress: string;
  revokedDevice?: string;
  loginTime: string;
  emergencyLockUrl: string;
}): string {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeNewDevice = escapeHtml(params.newDevice);
  const safeBrowser = escapeHtml(params.browser);
  const safeOs = escapeHtml(params.os);
  const safeIp = escapeHtml(params.ipAddress);
  const safeLoginTime = escapeHtml(params.loginTime);
  const safeRevokedDevice = params.revokedDevice ? escapeHtml(params.revokedDevice) : "";
  const safeLockUrl = escapeHtml(appendEmailToEmergencyLockUrl(params.emergencyLockUrl, params.email));

  return `
  <div style="font-family:'Segoe UI',Inter,Roboto,sans-serif;background-color:#0A0F1D;color:#F1F5F9;padding:28px;border-radius:16px;border:2px solid #FF2A85;max-width:620px;margin:0 auto;">
    <span style="display:inline-block;background:rgba(255,42,133,0.18);color:#FF2A85;border:1px solid rgba(255,42,133,0.5);padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:1px;">
      PHENOLPHTHALEIN RED ALERT • SINGLE-DEVICE SESSION GUARD
    </span>

    <h2 style="color:#FF2A85;margin:12px 0;font-size:20px;">
      🚨 CẢNH BÁO BẢO MẬT: Phát Hiện Đăng Nhập Từ Thiết Bị Mới!
    </h2>

    <p style="font-size:14px;line-height:1.6;color:#E2E8F0;">
      Xin chào <strong>${safeName}</strong> (<strong>${safeEmail}</strong>),
    </p>
    <p style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      Tài khoản ChemVerse VN của bạn vừa được đăng nhập thành công trên một thiết bị khác. Theo chính sách <strong>Single-Device Session Guard</strong> (chỉ cho phép 1 thiết bị hoạt động tại một thời điểm), phiên làm việc cũ đã bị ngắt kết nối ngay lập tức:
    </p>

    <div style="background:#111827;border:1px solid rgba(255,42,133,0.35);border-left:4px solid #FF2A85;border-radius:10px;padding:16px 20px;margin:18px 0;font-size:13px;line-height:1.8;">
      <div><strong style="color:#94A3B8;">• Thiết bị vừa đăng nhập:</strong> <span style="color:#FFFFFF;font-weight:700;">${safeNewDevice}</span></div>
      <div><strong style="color:#94A3B8;">• Trình duyệt / Hệ điều hành:</strong> <span style="color:#00F5D4;">${safeBrowser} (${safeOs})</span></div>
      <div><strong style="color:#94A3B8;">• Địa chỉ IP ghi nhận:</strong> <span style="color:#F59E0B;font-family:monospace;">${safeIp}</span></div>
      <div><strong style="color:#94A3B8;">• Thời gian đăng nhập:</strong> <span style="color:#FFFFFF;">${safeLoginTime}</span></div>
      ${
        safeRevokedDevice
          ? `<div><strong style="color:#94A3B8;">• Phiên cũ đã bị ngắt:</strong> <span style="color:#FDA4AF;">${safeRevokedDevice}</span></div>`
          : ""
      }
    </div>

    <div style="background:rgba(255,42,133,0.12);border:1px solid rgba(255,42,133,0.4);border-radius:12px;padding:18px;text-align:center;margin:22px 0;">
      <p style="margin:0 0 14px 0;font-size:13.5px;color:#FFE4E6;">
        <strong>Không phải bạn thực hiện đăng nhập này?</strong><br/>
        Nếu bạn nghi ngờ mật khẩu bị lộ, hãy nhấn nút dưới đây để lập tức khóa phiên kẻ xâm nhập và đổi mật khẩu khẩn cấp:
      </p>
      <a href="${safeLockUrl}" style="display:inline-block;background:linear-gradient(90deg,#FF2A85,#E11D48);color:#FFFFFF;font-weight:800;font-size:13.5px;text-decoration:none;padding:12px 24px;border-radius:10px;box-shadow:0 6px 20px rgba(255,42,133,0.4);">
        🔒 Khóa tài khoản &amp; Đổi mật khẩu khẩn cấp
      </a>
    </div>

    <p style="font-size:11.5px;color:#64748B;margin-top:16px;">
      Nếu chính bạn vừa chuyển sang thiết bị mới để học tập, bạn có thể yên tâm bỏ qua cảnh báo này.
    </p>
  </div>
  `;
}
