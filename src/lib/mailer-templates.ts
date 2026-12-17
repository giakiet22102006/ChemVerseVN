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
 * Template HTML Vibrant Lab Studio (Light Theme) cho Email OTP Xác thực Đăng ký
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
  <div style="font-family:'Be Vietnam Pro','Segoe UI',Inter,Roboto,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;max-width:620px;margin:0 auto;">
    <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:28px;">
      <div style="border-bottom:1px solid #E2E8F0;padding-bottom:16px;margin-bottom:20px;">
        <span style="display:inline-block;background-color:#EFF6FF;color:#2563EB;border:1px solid #BFDBFE;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;">
          CHEMVERSE VN • XÁC THỰC TÀI KHOẢN
        </span>
        <h2 style="color:#0F172A;margin:10px 0 0 0;font-size:20px;line-height:1.35;">Xác thực email đăng ký — ChemVerse VN</h2>
      </div>

      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 12px 0;">
        Xin chào <strong style="color:#0F172A;">${safeName}</strong> (<span style="color:#2563EB;font-weight:600;">${safeRoleLabel}</span>),
      </p>
      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 18px 0;">
        Bạn vừa đăng ký tài khoản học tập Hóa học THPT trên <strong style="color:#0F172A;">ChemVerse VN</strong> với địa chỉ email <strong style="color:#0F172A;">${safeEmail}</strong>. Vui lòng nhập mã xác thực OTP 6 chữ số dưới đây để kích hoạt tài khoản:
      </p>

      <div style="text-align:center;margin:24px 0;">
        <div style="display:inline-block;background-color:#F8FAFC;border:2px solid #2563EB;border-radius:14px;padding:16px 32px;">
          <div style="font-size:11px;color:#64748B;letter-spacing:1.2px;margin-bottom:6px;font-weight:600;">MÃ XÁC THỰC OTP (SHA-256)</div>
          <div style="font-family:'JetBrains Mono','Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#2563EB;">${safeOtp}</div>
        </div>
      </div>

      <div style="background-color:#FFFBEB;border:1px solid #FDE68A;border-left:4px solid #D97706;padding:12px 16px;border-radius:10px;font-size:13px;color:#475569;line-height:1.55;">
        <strong style="color:#0F172A;">Thời hạn hiệu lực:</strong> Mã OTP có hiệu lực trong vòng <strong style="color:#0F172A;">${params.expiresInMinutes} phút</strong> và chỉ cho phép nhập sai tối đa <strong style="color:#0F172A;">5 lần</strong>.<br/>
        Tuyệt đối không chia sẻ mã này cho bất kỳ ai để bảo vệ tài khoản học tập của bạn.
      </div>

      <p style="font-size:12px;color:#64748B;margin:20px 0 0 0;border-top:1px solid #E2E8F0;padding-top:12px;">
        ChemVerse VN — Nền tảng Học tập, Ôn tập &amp; Luyện thi Môn Hóa học THPT (GDPT 2018 &amp; Cấu trúc Đề thi 2025).
      </p>
    </div>
  </div>
  `;
}

/**
 * Template HTML Vibrant Lab Studio (Light Theme) cho Email Khôi phục Mật khẩu
 */
export function buildPasswordResetOtpEmailHtml(params: {
  fullName: string;
  email: string;
  otpCode: string;
  expiresInMinutes: number;
  isEmergency?: boolean;
}): string {
  const accent = params.isEmergency ? "#E11D48" : "#2563EB";
  const softBg = params.isEmergency ? "#FFF1F2" : "#EFF6FF";
  const softBorder = params.isEmergency ? "#FECDD3" : "#BFDBFE";
  const badgeText = params.isEmergency
    ? "KHÓA KHẨN CẤP • KHÔI PHỤC TÀI KHOẢN"
    : "CHEMVERSE VN • KHÔI PHỤC MẬT KHẨU";
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeOtp = escapeHtml(params.otpCode);

  return `
  <div style="font-family:'Be Vietnam Pro','Segoe UI',Inter,Roboto,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;max-width:620px;margin:0 auto;">
    <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-top:4px solid ${accent};border-radius:16px;padding:28px;">
      <span style="display:inline-block;background-color:${softBg};color:${accent};border:1px solid ${softBorder};padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;">
        ${badgeText}
      </span>
      <h2 style="color:#0F172A;margin:12px 0;font-size:20px;line-height:1.35;">
        ${params.isEmergency ? "Tài khoản đã khóa bảo vệ — Mã đổi mật khẩu khẩn cấp" : "Mã khôi phục mật khẩu — ChemVerse VN"}
      </h2>

      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 12px 0;">
        Xin chào <strong style="color:#0F172A;">${safeName}</strong> (${safeEmail}),
      </p>
      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 18px 0;">
        ${
          params.isEmergency
            ? "Hệ thống đã lập tức <strong style=\"color:#0F172A;\">khóa tạm thời tài khoản và ngắt kết nối toàn bộ thiết bị đang đăng nhập</strong> theo yêu cầu bảo mật khẩn cấp của bạn. Hãy sử dụng mã OTP 6 chữ số dưới đây để đặt mật khẩu mới và mở khóa tài khoản:"
            : "Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản ChemVerse VN của bạn. Sử dụng mã khôi phục 6 chữ số dưới đây:"
        }
      </p>

      <div style="text-align:center;margin:24px 0;">
        <div style="display:inline-block;background-color:#F8FAFC;border:2px solid ${accent};border-radius:14px;padding:16px 32px;">
          <div style="font-size:11px;color:#64748B;letter-spacing:1.2px;margin-bottom:6px;font-weight:600;">MÃ KHÔI PHỤC 6 SỐ</div>
          <div style="font-family:'JetBrains Mono','Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:${accent};">${safeOtp}</div>
        </div>
      </div>

      <div style="background-color:#FFF1F2;border:1px solid #FECDD3;border-left:4px solid #E11D48;padding:12px 16px;border-radius:10px;font-size:13px;color:#475569;line-height:1.55;">
        <strong style="color:#0F172A;">Cơ chế chống Brute-Force:</strong> Mã có thời hạn <strong style="color:#0F172A;">${params.expiresInMinutes} phút</strong> và tự động hủy nếu nhập sai quá <strong style="color:#0F172A;">5 lần</strong>. Ngay khi đổi mật khẩu thành công, toàn bộ thiết bị đang đăng nhập sẽ bị đăng xuất tức thời.
      </div>

      <p style="font-size:12px;color:#64748B;margin:20px 0 0 0;border-top:1px solid #E2E8F0;padding-top:12px;">
        ChemVerse VN — Nền tảng Học tập, Ôn tập &amp; Luyện thi Môn Hóa học THPT (GDPT 2018 &amp; Cấu trúc Đề thi 2025).
      </p>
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
  <div style="font-family:'Be Vietnam Pro','Segoe UI',Inter,Roboto,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;max-width:620px;margin:0 auto;">
    <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-top:4px solid #E11D48;border-radius:16px;padding:28px;">
      <span style="display:inline-block;background-color:#FFF1F2;color:#E11D48;border:1px solid #FECDD3;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;">
        CẢNH BÁO BẢO MẬT • SINGLE-DEVICE SESSION GUARD
      </span>

      <h2 style="color:#E11D48;margin:12px 0;font-size:20px;line-height:1.35;">
        Phát hiện đăng nhập từ thiết bị mới
      </h2>

      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 12px 0;">
        Xin chào <strong style="color:#0F172A;">${safeName}</strong> (<strong style="color:#0F172A;">${safeEmail}</strong>),
      </p>
      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 18px 0;">
        Tài khoản ChemVerse VN của bạn vừa được đăng nhập thành công trên một thiết bị khác. Theo chính sách <strong style="color:#0F172A;">Single-Device Session Guard</strong> (chỉ cho phép 1 thiết bị hoạt động tại một thời điểm), phiên làm việc cũ đã bị ngắt kết nối ngay lập tức:
      </p>

      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #E11D48;border-radius:10px;padding:16px 20px;margin:18px 0;font-size:13px;line-height:1.8;color:#475569;">
        <div><strong style="color:#64748B;">Thiết bị vừa đăng nhập:</strong> <span style="color:#0F172A;font-weight:700;">${safeNewDevice}</span></div>
        <div><strong style="color:#64748B;">Trình duyệt / Hệ điều hành:</strong> <span style="color:#2563EB;font-weight:600;">${safeBrowser} (${safeOs})</span></div>
        <div><strong style="color:#64748B;">Địa chỉ IP ghi nhận:</strong> <span style="color:#0F172A;font-family:'JetBrains Mono','Courier New',monospace;">${safeIp}</span></div>
        <div><strong style="color:#64748B;">Thời gian đăng nhập:</strong> <span style="color:#0F172A;">${safeLoginTime}</span></div>
        ${
          safeRevokedDevice
            ? `<div><strong style="color:#64748B;">Phiên cũ đã bị ngắt:</strong> <span style="color:#E11D48;font-weight:600;">${safeRevokedDevice}</span></div>`
            : ""
        }
      </div>

      <div style="background-color:#FFF1F2;border:1px solid #FECDD3;border-radius:12px;padding:18px;text-align:center;margin:22px 0;">
        <p style="margin:0 0 14px 0;font-size:13.5px;color:#475569;line-height:1.55;">
          <strong style="color:#0F172A;">Không phải bạn thực hiện đăng nhập này?</strong><br/>
          Nếu bạn nghi ngờ mật khẩu bị lộ, hãy nhấn nút dưới đây để lập tức khóa phiên kẻ xâm nhập và đổi mật khẩu khẩn cấp:
        </p>
        <a href="${safeLockUrl}" style="display:inline-block;background-color:#E11D48;color:#FFFFFF;font-weight:700;font-size:13.5px;text-decoration:none;padding:12px 24px;border-radius:10px;">
          Khóa tài khoản &amp; Đổi mật khẩu khẩn cấp
        </a>
      </div>

      <p style="font-size:12px;color:#64748B;margin:16px 0 0 0;border-top:1px solid #E2E8F0;padding-top:12px;">
        Nếu chính bạn vừa chuyển sang thiết bị mới để học tập, bạn có thể yên tâm bỏ qua cảnh báo này.
      </p>
    </div>
  </div>
  `;
}

/**
 * Template HTML Vibrant Lab Studio (Light Theme) cho Biểu mẫu Liên hệ (/api/contact)
 */
export function buildContactInquiryEmailHtml(params: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  receivedAt: string;
}): string {
  const safeFullName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeSubject = escapeHtml(params.subject);
  const safeMessage = escapeHtml(params.message).replace(/\r?\n/g, "<br/>");
  const safeReceivedAt = escapeHtml(params.receivedAt);

  return `
  <div style="font-family:'Be Vietnam Pro','Segoe UI',Inter,Roboto,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;max-width:620px;margin:0 auto;">
    <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:28px;">
      <span style="display:inline-block;background-color:#EFF6FF;color:#2563EB;border:1px solid #BFDBFE;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;">
        CHEMVERSE VN • YÊU CẦU LIÊN HỆ
      </span>
      <h2 style="color:#0F172A;margin:12px 0;font-size:18px;line-height:1.4;">${safeSubject}</h2>
      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;margin-bottom:14px;font-size:13px;line-height:1.7;color:#475569;">
        <div><strong style="color:#64748B;">Người gửi:</strong> <span style="color:#0F172A;font-weight:600;">${safeFullName}</span></div>
        <div><strong style="color:#64748B;">Email phản hồi:</strong> <span style="color:#2563EB;font-weight:600;">${safeEmail}</span></div>
        <div><strong style="color:#64748B;">Thời gian tiếp nhận:</strong> <span style="color:#475569;">${safeReceivedAt}</span></div>
      </div>
      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #2563EB;padding:14px 16px;border-radius:8px;font-size:13.5px;line-height:1.65;color:#0F172A;">
        ${safeMessage}
      </div>
    </div>
  </div>
  `;
}

/**
 * Template HTML Vibrant Lab Studio (Light Theme) cho Email Phản hồi Liên hệ từ Quản trị viên
 */
export function buildContactReplyEmailHtml(params: {
  fullName: string;
  subject: string;
  originalMessage: string;
  replyMessage: string;
  adminName: string;
  repliedAt: string;
}): string {
  const safeFullName = escapeHtml(params.fullName);
  const safeSubject = escapeHtml(params.subject);
  const safeOriginalMessage = escapeHtml(params.originalMessage).replace(/\r?\n/g, "<br/>");
  const safeReplyMessage = escapeHtml(params.replyMessage).replace(/\r?\n/g, "<br/>");
  const safeAdminName = escapeHtml(params.adminName);
  const safeRepliedAt = escapeHtml(params.repliedAt);

  return `
  <div style="font-family:'Be Vietnam Pro','Segoe UI',Inter,Roboto,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;max-width:620px;margin:0 auto;">
    <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-top:4px solid #1D4ED8;border-radius:16px;padding:28px;">
      <div style="border-bottom:1px solid #E2E8F0;padding-bottom:16px;margin-bottom:20px;">
        <span style="display:inline-block;background-color:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;">
          CHEMVERSE VN • PHẢN HỒI HỖ TRỢ
        </span>
        <h2 style="color:#0F172A;margin:10px 0 0 0;font-size:19px;line-height:1.4;">Re: ${safeSubject}</h2>
      </div>

      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 14px 0;">
        Xin chào <strong style="color:#0F172A;">${safeFullName}</strong>,
      </p>
      <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 16px 0;">
        Đội ngũ quản trị <strong style="color:#0F172A;">ChemVerse VN</strong> đã tiếp nhận và phản hồi yêu cầu liên hệ của bạn như sau:
      </p>

      <div style="background-color:#EFF6FF;border:1px solid #BFDBFE;border-left:4px solid #1D4ED8;padding:16px 18px;border-radius:10px;font-size:14px;line-height:1.65;color:#0F172A;margin:16px 0;">
        ${safeReplyMessage}
      </div>

      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px 16px;margin:16px 0;font-size:12.5px;line-height:1.65;color:#64748B;">
        <div><strong style="color:#475569;">Người phản hồi:</strong> <span style="color:#0F172A;font-weight:600;">${safeAdminName}</span></div>
        <div><strong style="color:#475569;">Thời gian phản hồi:</strong> <span style="color:#475569;">${safeRepliedAt}</span></div>
      </div>

      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;margin-top:18px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.6px;color:#64748B;margin-bottom:8px;">
          NỘI DUNG LIÊN HỆ BAN ĐẦU CỦA BẠN
        </div>
        <div style="font-size:13px;line-height:1.6;color:#475569;">
          ${safeOriginalMessage}
        </div>
      </div>

      <p style="font-size:12px;color:#64748B;margin:20px 0 0 0;border-top:1px solid #E2E8F0;padding-top:12px;">
        ChemVerse VN — Nền tảng Học tập, Ôn tập &amp; Luyện thi Môn Hóa học THPT (GDPT 2018 &amp; Cấu trúc Đề thi 2025).
      </p>
    </div>
  </div>
  `;
}
