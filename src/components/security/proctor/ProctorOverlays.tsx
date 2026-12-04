"use client";

import React from "react";
import {
  AlertCircle,
  CameraOff,
  Eye,
  Maximize,
  Minimize,
  ShieldAlert,
  Video,
} from "lucide-react";

interface ProctorWatermarkProps {
  studentName: string;
  studentEmail: string;
  examCode: string;
}

export function ProctorWatermark({
  studentName,
  studentEmail,
  examCode,
}: ProctorWatermarkProps) {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-10 opacity-[0.035] select-none flex flex-wrap gap-20 p-8 justify-around items-center overflow-hidden rotate-[-15deg]"
      aria-hidden="true"
    >
      {Array.from({ length: 18 }).map((_, i) => (
        <div key={i} className="text-center font-mono font-black text-sm text-white">
          <div>{studentName}</div>
          <div>{studentEmail}</div>
          <div>
            {examCode} • {new Date().toLocaleDateString("vi-VN")}
          </div>
        </div>
      ))}
    </div>
  );
}

interface ProctorCameraWidgetProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraMinimized: boolean;
  setCameraMinimized: (minimized: boolean) => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  cameraError: string | null;
  violationsCount: number;
  maxViolationsAllowed: number;
  integrityScore: number;
}

export function ProctorCameraWidget({
  videoRef,
  cameraMinimized,
  setCameraMinimized,
  isFullscreen,
  toggleFullscreen,
  cameraError,
  violationsCount,
  maxViolationsAllowed,
  integrityScore,
}: ProctorCameraWidgetProps) {
  return (
    <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 flex flex-col items-start gap-2">
      <div
        className={`lab-glass-card border shadow-2xl transition-all duration-300 overflow-hidden bg-slate-950/90 ${
          violationsCount > 0
            ? "border-rose-500/60 shadow-rose-950/40"
            : "border-emerald-500/40 shadow-emerald-950/20"
        } ${
          cameraMinimized
            ? "w-auto max-w-[calc(100vw-2rem)] px-3 py-1.5 rounded-full"
            : "w-56 sm:w-64 max-w-[calc(100vw-2rem)] p-3 rounded-2xl"
        }`}
      >
        {cameraMinimized ? (
          <div className="flex items-center gap-2 whitespace-nowrap text-[10px] font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="font-bold text-slate-200 uppercase tracking-wider">
              Giám Thị AI
            </span>
            <span
              className={
                violationsCount > 0 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"
              }
            >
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
  );
}

interface ProctorWarningModalProps {
  violationsCount: number;
  maxViolationsAllowed: number;
  warningMessage: string;
  onDismiss: () => void;
}

export function ProctorWarningModal({
  violationsCount,
  maxViolationsAllowed,
  warningMessage,
  onDismiss,
}: ProctorWarningModalProps) {
  return (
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
          onClick={onDismiss}
          className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm transition cursor-pointer shadow-lg shadow-rose-600/30"
        >
          Tôi Đã Hiểu Và Cam Kết Quay Lại Làm Bài
        </button>
      </div>
    </div>
  );
}

interface ProctorTeacherMessageProps {
  message: string;
  onDismiss: () => void;
}

export function ProctorTeacherMessage({ message, onDismiss }: ProctorTeacherMessageProps) {
  return (
    <div className="fixed top-20 left-4 right-4 sm:left-auto z-50 sm:max-w-sm rounded-2xl p-4 bg-amber-950/90 border-2 border-amber-500 text-white shadow-2xl space-y-2 animate-in slide-in-from-top-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5 min-w-0">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="truncate">LỜI NHẮC TỪ GIÁO VIÊN BỘ MÔN</span>
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-white cursor-pointer"
          aria-label="Đóng thông báo giáo viên"
        >
          ✕
        </button>
      </div>
      <p className="text-xs text-amber-100 leading-relaxed font-medium">&quot;{message}&quot;</p>
    </div>
  );
}
