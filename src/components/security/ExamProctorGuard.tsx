"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera,
  CameraOff,
  ShieldAlert,
  AlertTriangle,
  Eye,
  CheckCircle2,
  Maximize,
  Minimize,
  Volume2,
  AlertCircle,
  Video,
  XCircle,
} from "lucide-react";

interface ExamProctorGuardProps {
  examId: string;
  examCode: string;
  classroomId?: string | null;
  studentName?: string;
  studentEmail?: string;
  currentQuestionNumber: number;
  totalQuestions: number;
  timeLeftSeconds: number;
  onViolation?: (violationsCount: number, integrityScore: number, log: any[]) => void;
  onForceSubmit: () => void;
  maxViolationsAllowed?: number;
}

export function ExamProctorGuard({
  examId,
  examCode,
  classroomId,
  studentName = "Học sinh",
  studentEmail = "student@gmail.com",
  currentQuestionNumber,
  totalQuestions,
  timeLeftSeconds,
  onViolation,
  onForceSubmit,
  maxViolationsAllowed = 3,
}: ExamProctorGuardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraMinimized, setCameraMinimized] = useState(true);

  // Violations & Integrity
  const [violationsCount, setViolationsCount] = useState(0);
  const [integrityScore, setIntegrityScore] = useState(100);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [teacherMessage, setTeacherMessage] = useState<string | null>(null);

  // Violations log
  const violationsLogRef = useRef<Array<{ type: string; timestamp: string; detail: string }>>([]);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Tham chiếu giữ trạng thái realtime mới nhất (tránh làm re-create hàm heartbeat mỗi giây)
  const latestStateRef = useRef({
    currentQuestionNumber,
    totalQuestions,
    timeLeftSeconds,
    violationsCount,
    integrityScore,
    streamActive,
  });

  useEffect(() => {
    latestStateRef.current = {
      currentQuestionNumber,
      totalQuestions,
      timeLeftSeconds,
      violationsCount,
      integrityScore,
      streamActive,
    };
  }, [
    currentQuestionNumber,
    totalQuestions,
    timeLeftSeconds,
    violationsCount,
    integrityScore,
    streamActive,
  ]);

  const isSendingRef = useRef(false);

  // 1. Khởi động Camera Giám thị
  useEffect(() => {
    let mediaStream: MediaStream | null = null;

    async function startCamera() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Trình duyệt không hỗ trợ truy cập Webcam.");
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320 },
            height: { ideal: 240 },
            frameRate: { ideal: 15 },
          },
          audio: false,
        });

        mediaStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(() => {});
            setStreamActive(true);
          };
        } else {
          setStreamActive(true);
        }
        setCameraError(null);
      } catch (err: any) {
        console.warn("Camera access denied or unavailable:", err);
        setCameraError("Chưa cấp quyền Camera. Hãy cho phép camera để đảm bảo bài thi hợp lệ!");
        setStreamActive(false);
      }
    }

    startCamera();

    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 2. Chụp ảnh Snapshot nén từ Camera
  const captureSnapshot = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current || !streamActive) return null;

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx || video.videoWidth === 0) return null;

      canvas.width = 240;
      canvas.height = 180;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Thêm timestamp và tên học sinh lên ảnh snapshot
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, canvas.height - 24, canvas.width, 24);
      ctx.fillStyle = "#00F5D4";
      ctx.font = "bold 10px monospace";
      ctx.fillText(new Date().toLocaleTimeString("vi-VN"), 8, canvas.height - 8);

      return canvas.toDataURL("image/jpeg", 0.45);
    } catch {
      return null;
    }
  }, [streamActive]);

  // 3. Gửi heartbeat / vi phạm về Server
  const sendProctorEvent = useCallback(
    async (violationType?: string, violationDetail?: string) => {
      if (!classroomId) return;

      // Chặn gửi đồng thời nhiều heartbeat trùng lặp (trừ khi có vi phạm khẩn cấp)
      if (isSendingRef.current && !violationType) {
        return;
      }

      isSendingRef.current = true;
      const snapshot = captureSnapshot();
      const current = latestStateRef.current;

      try {
        const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            examId,
            currentQuestion: current.currentQuestionNumber,
            totalQuestions: current.totalQuestions,
            timeLeftSeconds: current.timeLeftSeconds,
            violationsCount: current.violationsCount,
            integrityScore: current.integrityScore,
            cameraActive: current.streamActive,
            snapshotBase64: snapshot,
            violationType,
            violationDetail,
          }),
        });

        const data = await res.json();
        if (data.ok) {
          if (data.teacherAction === "WARNING" && data.teacherMessage) {
            setTeacherMessage(data.teacherMessage);
          } else if (data.teacherAction === "FORCE_SUBMIT") {
            alert("Giáo viên đã phát lệnh đình chỉ bài thi của bạn do phát hiện vi phạm quy chế!");
            onForceSubmit();
          }
        }
      } catch (e) {
        console.error("Proctor event error:", e);
      } finally {
        isSendingRef.current = false;
      }
    },
    [classroomId, examId, captureSnapshot, onForceSubmit]
  );

  // 4. Ghi nhận vi phạm
  const triggerViolation = useCallback(
    (type: string, detail: string) => {
      const newCount = violationsCount + 1;
      const newScore = Math.max(0, 100 - newCount * 25);

      setViolationsCount(newCount);
      setIntegrityScore(newScore);

      const logItem = {
        type,
        timestamp: new Date().toLocaleTimeString("vi-VN"),
        detail,
      };
      violationsLogRef.current.push(logItem);

      if (onViolation) {
        onViolation(newCount, newScore, violationsLogRef.current);
      }

      setWarningMessage(detail);
      setShowWarningModal(true);

      // Gửi sự kiện vi phạm về Server kèm ảnh chụp ngay lập tức
      sendProctorEvent(type, detail);

      // Tự động đình chỉ bài thi nếu vượt quá số lần cho phép
      if (newCount >= maxViolationsAllowed) {
        setTimeout(() => {
          alert(`Bạn đã vi phạm quy chế thi ${newCount} lần (quá giới hạn ${maxViolationsAllowed} lần). Hệ thống tự động thu bài!`);
          onForceSubmit();
        }, 3000);
      }
    },
    [violationsCount, onViolation, sendProctorEvent, maxViolationsAllowed, onForceSubmit]
  );

  // 5. Bắt sự kiện rời khỏi Tab / Thu nhỏ cửa sổ
  useEffect(() => {
    let blurStartTime = 0;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        blurStartTime = Date.now();
      } else {
        const durationSec = Math.round((Date.now() - blurStartTime) / 1000);
        triggerViolation(
          "TAB_SWITCH",
          `Học sinh vừa chuyển sang tab khác hoặc thu nhỏ cửa sổ trong ${durationSec} giây.`
        );
      }
    };

    const handleWindowBlur = () => {
      blurStartTime = Date.now();
    };

    const handleWindowFocus = () => {
      if (blurStartTime > 0) {
        const durationSec = Math.round((Date.now() - blurStartTime) / 1000);
        if (durationSec >= 2) {
          triggerViolation(
            "WINDOW_BLUR",
            `Màn hình bài thi bị mất tiêu điểm (mở ứng dụng ngoài hoặc chia đôi màn hình) trong ${durationSec}s.`
          );
        }
        blurStartTime = 0;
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

  // 6. Chặn Chuột Phải, Copy, Paste, Cắt và các Phím tắt gian lận
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleCopyCutPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerViolation("COPY_PASTE_ATTEMPT", "Phát hiện hành vi sao chép / dán nội dung đề bài thi.");
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Chặn F12, Ctrl+Shift+I, Ctrl+U (DevTools)
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "C" || e.key === "c")) ||
        (e.ctrlKey && (e.key === "u" || e.key === "U"))
      ) {
        e.preventDefault();
        triggerViolation("DEVTOOLS_ATTEMPT", "Cố gắng mở công cụ nhà phát triển F12 để can thiệp bài thi.");
        return false;
      }

      // Chặn Ctrl+C, Ctrl+V, Ctrl+A trên đề thi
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

  // 7. Fullscreen Detection
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && violationsCount > 0) {
        triggerViolation("FULLSCREEN_EXIT", "Học sinh thoát khỏi chế độ toàn màn hình khi đang làm bài.");
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [violationsCount, triggerViolation]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // 8. Gửi snapshot ngay khi camera sẵn sàng
  useEffect(() => {
    if (streamActive && classroomId) {
      const timer = setTimeout(() => {
        sendProctorEvent();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [streamActive, classroomId, sendProctorEvent]);

  // 9. Cập nhật khi thí sinh chuyển câu hỏi (chỉ gửi khi số câu thực sự thay đổi)
  const lastQuestionRef = useRef(currentQuestionNumber);
  useEffect(() => {
    if (classroomId && lastQuestionRef.current !== currentQuestionNumber) {
      lastQuestionRef.current = currentQuestionNumber;
      sendProctorEvent();
    }
  }, [currentQuestionNumber, classroomId, sendProctorEvent]);

  // 10. Định kỳ gửi heartbeat & ảnh chụp snapshot trực tiếp (mỗi 6 giây)
  useEffect(() => {
    if (!classroomId) return;
    // Gửi ngay 1 nhịp tim ban đầu
    sendProctorEvent();

    const timer = setInterval(() => {
      sendProctorEvent();
    }, 6000);

    return () => clearInterval(timer);
  }, [classroomId, sendProctorEvent]);

  // 11. Báo cáo khi học sinh rời khỏi bài thi (đóng tab, chuyển trang, hoặc kết thúc)
  useEffect(() => {
    if (!classroomId) return;

    const reportStudentLeave = () => {
      const payload = JSON.stringify({
        examId,
        status: "OFFLINE",
        cameraActive: false,
      });

      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon(`/api/classrooms/${classroomId}/proctoring`, payload);
        } else {
          fetch(`/api/classrooms/${classroomId}/proctoring`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {}
    };

    window.addEventListener("beforeunload", reportStudentLeave);
    window.addEventListener("pagehide", reportStudentLeave);

    return () => {
      window.removeEventListener("beforeunload", reportStudentLeave);
      window.removeEventListener("pagehide", reportStudentLeave);
      reportStudentLeave();
    };
  }, [classroomId, examId]);

  return (
    <>
      {/* Hidden Canvas phục vụ chụp ảnh Snapshot */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Dynamic Digital Watermark (Chống chụp ảnh bằng điện thoại) */}
      <div
        className="fixed inset-0 pointer-events-none z-10 opacity-[0.035] select-none flex flex-wrap gap-20 p-8 justify-around items-center overflow-hidden rotate-[-15deg]"
        aria-hidden="true"
      >
        {Array.from({ length: 18 }).map((_, i) => (
          <div key={i} className="text-center font-mono font-black text-sm text-white">
            <div>{studentName}</div>
            <div>{studentEmail}</div>
            <div>{examCode} • {new Date().toLocaleDateString("vi-VN")}</div>
          </div>
        ))}
      </div>

      {/* Floating Picture-in-Picture Webcam Widget */}
      <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2">
        <div
          className={`lab-glass-card border shadow-2xl transition-all duration-300 overflow-hidden bg-slate-950/90 ${
            violationsCount > 0
              ? "border-rose-500/60 shadow-rose-950/40"
              : "border-emerald-500/40 shadow-emerald-950/20"
          } ${
            cameraMinimized
              ? "w-auto max-w-[calc(100vw-1.5rem)] px-3 py-1.5 rounded-full"
              : "w-56 sm:w-64 max-w-[calc(100vw-1.5rem)] p-3 rounded-2xl"
          }`}
        >
          {/* Header / Compact Pill */}
          {cameraMinimized ? (
            <div className="flex items-center gap-2 whitespace-nowrap text-[10px] font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="font-bold text-slate-200 uppercase tracking-wider">
                Giám Thị AI
              </span>
              <span className={violationsCount > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                {violationsCount}/{maxViolationsAllowed}
              </span>
              <span className="text-[#00F5D4] font-bold">{integrityScore}%</span>
              <div className="flex items-center gap-0.5 pl-1 border-l border-slate-800">
                <button
                  type="button"
                  onClick={() => setCameraMinimized(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  title="Mở rộng camera"
                  aria-label="Mở rộng camera giám thị"
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  title={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                  aria-label={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                >
                  {isFullscreen ? <Minimize className="w-3 h-3" /> : <Maximize className="w-3 h-3" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-mono font-bold text-slate-200 uppercase tracking-wider">
                  Giám Thị AI
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 text-[10px] cursor-pointer"
                  title={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                  aria-label={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                >
                  {isFullscreen ? <Minimize className="w-3 h-3" /> : <Maximize className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMinimized(true)}
                  className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 text-[10px] cursor-pointer"
                  title="Thu gọn"
                  aria-label="Thu gọn camera giám thị"
                >
                  <Minimize className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Camera View Box — luôn giữ mounted trong DOM để webcam stream & captureSnapshot hoạt động khi thu gọn */}
          <div
            className={
              cameraMinimized
                ? "w-0 h-0 opacity-0 pointer-events-none absolute overflow-hidden"
                : "space-y-2"
            }
            aria-hidden={cameraMinimized}
          >
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover transform -scale-x-100"
              />

              {/* Overlay Badge */}
              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-md text-[9px] font-mono text-emerald-300 font-bold flex items-center gap-1 border border-emerald-500/30">
                <Video className="w-2.5 h-2.5 text-emerald-400" />
                <span>LIVE</span>
              </div>

              {cameraError && (
                <div className="absolute inset-0 bg-slate-950/80 p-3 flex flex-col items-center justify-center text-center text-rose-300 text-[11px] space-y-1">
                  <CameraOff className="w-5 h-5 text-rose-400" />
                  <span>{cameraError}</span>
                </div>
              )}
            </div>

            {/* Status Pills */}
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
              <div
                className={`p-1.5 rounded-lg border text-center ${
                  violationsCount === 0
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-300 font-bold animate-pulse"
                }`}
              >
                Vi phạm: {violationsCount}/{maxViolationsAllowed}
              </div>
              <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-center text-slate-300">
                Tin cậy: <strong className="text-white">{integrityScore}%</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Warning Modal khi học sinh rời khỏi tab */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-md w-full rounded-3xl p-6 sm:p-7 bg-gradient-to-b from-rose-950/90 to-slate-950 border-2 border-rose-500 shadow-2xl shadow-rose-950/60 space-y-5 text-center">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto animate-bounce">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 uppercase tracking-wider">
                Cảnh Báo Gian Lận Thi Cử (Lần {violationsCount}/{maxViolationsAllowed})
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                BẠN VỪA RỜI KHỎI MÀN HÌNH BÀI THI!
              </h2>
              <p className="text-xs sm:text-sm text-rose-200/90 leading-relaxed">
                {warningMessage}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-rose-500/30 text-xs text-slate-300 space-y-1">
              <div>📸 Hệ thống đã chụp ảnh khuôn mặt và ghi lại mốc thời gian vi phạm.</div>
              <div className="text-rose-400 font-bold">
                ⚠️ Nếu vi phạm đủ {maxViolationsAllowed} lần, bài thi sẽ bị TỰ ĐỘNG KHÓA VÀ NỘP NGAY LẬP TỨC!
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowWarningModal(false)}
              className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm transition cursor-pointer shadow-lg shadow-rose-600/30"
            >
              Tôi Đã Hiểu Và Cam Kết Quay Lại Làm Bài
            </button>
          </div>
        </div>
      )}

      {/* Teacher Custom Message Popup */}
      {teacherMessage && (
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl p-4 bg-amber-950/90 border-2 border-amber-500 text-white shadow-2xl space-y-2 animate-in slide-in-from-top-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              LỜI NHẮC TỪ GIÁO VIÊN BỘ MÔN
            </span>
            <button
              onClick={() => setTeacherMessage(null)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          <p className="text-xs text-amber-100 leading-relaxed font-medium">
            "{teacherMessage}"
          </p>
        </div>
      )}
    </>
  );
}
