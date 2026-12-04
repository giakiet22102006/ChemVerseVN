"use client";

import { useEffect, useState } from "react";

interface UseProctorEventsOptions {
  violationsCountRef: React.MutableRefObject<number>;
  triggerViolation: (type: string, detail: string) => void;
}

export function useProctorEvents({
  violationsCountRef,
  triggerViolation,
}: UseProctorEventsOptions) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 1. Bắt sự kiện rời khỏi Tab / Thu nhỏ cửa sổ
  useEffect(() => {
    let hiddenStartTime = 0;
    let windowBlurStartTime = 0;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenStartTime = Date.now();
        windowBlurStartTime = 0;
      } else if (hiddenStartTime > 0) {
        const durationSec = Math.max(1, Math.round((Date.now() - hiddenStartTime) / 1000));
        hiddenStartTime = 0;
        windowBlurStartTime = 0;
        triggerViolation(
          "TAB_SWITCH",
          `Học sinh vừa chuyển sang tab khác hoặc thu nhỏ cửa sổ trong ${durationSec} giây.`
        );
      }
    };

    const handleWindowBlur = () => {
      if (!document.hidden) {
        windowBlurStartTime = Date.now();
      }
    };

    const handleWindowFocus = () => {
      if (windowBlurStartTime > 0 && !document.hidden) {
        const durationSec = Math.round((Date.now() - windowBlurStartTime) / 1000);
        windowBlurStartTime = 0;
        if (durationSec >= 2) {
          triggerViolation(
            "WINDOW_BLUR",
            `Màn hình bài thi bị mất tiêu điểm (mở ứng dụng ngoài hoặc chia đôi màn hình) trong ${durationSec}s.`
          );
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [triggerViolation]);

  // 2. Chặn Chuột Phải, Copy, Paste, Cắt và các Phím tắt gian lận
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleCopyCutPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerViolation(
        "COPY_PASTE_ATTEMPT",
        "Phát hiện hành vi sao chép / dán nội dung đề bài thi."
      );
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey &&
          e.shiftKey &&
          (e.key === "I" || e.key === "i" || e.key === "C" || e.key === "c")) ||
        (e.ctrlKey && (e.key === "u" || e.key === "U"))
      ) {
        e.preventDefault();
        triggerViolation(
          "DEVTOOLS_ATTEMPT",
          "Cố gắng mở công cụ nhà phát triển F12 để can thiệp bài thi."
        );
        return false;
      }

      if (e.ctrlKey && (e.key === "c" || e.key === "C" || e.key === "v" || e.key === "V")) {
        e.preventDefault();
        triggerViolation("SHORTCUT_COPY", "Sử dụng phím tắt sao chép đề bài.");
        return false;
      }
    };

    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("copy", handleCopyCutPaste);
    window.addEventListener("paste", handleCopyCutPaste);
    window.addEventListener("cut", handleCopyCutPaste);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("copy", handleCopyCutPaste);
      window.removeEventListener("paste", handleCopyCutPaste);
      window.removeEventListener("cut", handleCopyCutPaste);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [triggerViolation]);

  // 3. Fullscreen Detection
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && violationsCountRef.current > 0) {
        triggerViolation(
          "FULLSCREEN_EXIT",
          "Học sinh thoát khỏi chế độ toàn màn hình khi đang làm bài."
        );
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [triggerViolation, violationsCountRef]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        // Fullscreen request denied by browser
      });
    } else {
      document.exitFullscreen().catch(() => {
        // Fullscreen exit failed
      });
    }
  };

  return { isFullscreen, toggleFullscreen };
}
