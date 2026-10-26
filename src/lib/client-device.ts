"use client";

/**
 * Thu thập thông tin phần cứng & trình duyệt phía Client để tạo Device Fingerprint
 * gửi lên `/api/auth/login` phục vụ cơ chế Single-Device Session Guard.
 */
export interface ClientDeviceInfo {
  fingerprint: string;
  deviceName: string;
  browser: string;
  os: string;
}

export function collectClientDeviceInfo(): ClientDeviceInfo {
  if (typeof window === "undefined") {
    return {
      fingerprint: "SSR-UNKNOWN",
      deviceName: "Unknown Device",
      browser: "Unknown Browser",
      os: "Unknown OS",
    };
  }

  const ua = navigator.userAgent || "";

  // Nhận diện Hệ điều hành
  let os = "Desktop OS";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10/11";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  // Nhận diện Trình duyệt
  let browser = "Web Browser";
  const edg = ua.match(/Edg\/(\d+)/i);
  const opr = ua.match(/OPR\/(\d+)/i);
  const chr = ua.match(/Chrome\/(\d+)/i);
  const ff = ua.match(/Firefox\/(\d+)/i);
  const saf = ua.match(/Version\/(\d+(?:\.\d+)?).*Safari/i);

  if (edg) browser = `Microsoft Edge ${edg[1]}`;
  else if (opr) browser = `Opera ${opr[1]}`;
  else if (chr) browser = `Google Chrome ${chr[1]}`;
  else if (ff) browser = `Mozilla Firefox ${ff[1]}`;
  else if (saf) browser = `Apple Safari ${saf[1]}`;

  const screenSpec = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh";
  const cores = navigator.hardwareConcurrency || 4;

  // Lưu mã định danh profile trình duyệt vào localStorage để phân biệt rõ ràng
  // giữa Trình duyệt chính, Cửa sổ Ẩn danh (Incognito) và Trình duyệt khác trên cùng 1 máy khi test!
  let profileToken = "ephemeral";
  try {
    const existing = window.localStorage.getItem("chemverse_device_instance_id");
    if (existing) {
      profileToken = existing;
    } else {
      const generated = Math.random().toString(36).slice(2, 10).toUpperCase();
      window.localStorage.setItem("chemverse_device_instance_id", generated);
      profileToken = generated;
    }
  } catch {
    profileToken = "incognito";
  }

  const fingerprint = `${os}|${browser}|${screenSpec}|${cores}C|${tz}|ID:${profileToken}`;
  const deviceName = `${os} — ${browser} (${screenSpec})`;

  return {
    fingerprint,
    deviceName,
    browser,
    os,
  };
}

/**
 * Phát sự kiện nội bộ thông báo cho widget Hộp thư Gmail Giả lập In-App cập nhật ngay lập tức.
 */
export function notifySimulatedGmailRefresh(email?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("chemverse:mail-dispatched", {
        detail: { email: email?.trim().toLowerCase() },
      })
    );
  }
}

export function triggerOpenSimulatedGmail(email?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("chemverse:open-gmail", {
        detail: { email: email?.trim().toLowerCase() },
      })
    );
  }
}
