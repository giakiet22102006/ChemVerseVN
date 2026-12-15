"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  Eye,
  Maximize,
  Minimize,
  ShieldAlert,
  ShieldCheck,
  Video,
  X,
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
      className="fixed inset-0 pointer-events-none z-10 opacity-[0.04] select-none flex flex-wrap gap-20 p-8 justify-around items-center overflow-hidden rotate-[-15deg] no-print"
      aria-hidden="true"
    >
      {Array.from({ length: 18 }).map((_, i) => (
        <div key={i} className="text-center font-code font-bold text-sm text-ink">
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
    <div className="fixed bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 flex flex-col items-start gap-2 no-print">
      <div
        className={`bg-surface border shadow-sm transition-colors overflow-hidden ${
          violationsCount > 0 ? "border-phenol" : "border-line-strong"
        } ${
          cameraMinimized
            ? "w-auto max-w-[calc(100vw-2rem)] px-3 py-1.5 rounded-full"
            : "w-56 sm:w-64 max-w-[calc(100vw-2rem)] p-3 rounded-2xl"
        }`}
      >
        {cameraMinimized ? (
          <div className="flex items-center gap-2 whitespace-nowrap text-xs tabular-nums">
            <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
            <span className="font-semibold text-ink">Giám thị AI</span>
            <span
              className={
                violationsCount > 0 ? "text-phenol-ink font-semibold" : "text-success-ink font-semibold"
              }
            >
              {violationsCount}/{maxViolationsAllowed}
            </span>
            <span className="text-accent-ink font-semibold">{integrityScore}%</span>
            <div className="flex items-center gap-0.5 pl-1.5 border-l border-line">
              <button
                type="button"
                onClick={() => setCameraMinimized(false)}
                className="p-1 rounded-full text-ink-secondary hover:text-ink hover:bg-subtle cursor-pointer transition-colors"
                title="Mở rộng camera"
                aria-label="Mở rộng camera giám thị"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1 rounded-full text-ink-secondary hover:text-ink hover:bg-subtle cursor-pointer transition-colors"
                title={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                aria-label={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
              >
                {isFullscreen ? (
                  <Minimize className="w-3.5 h-3.5" />
                ) : (
                  <Maximize className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between pb-2 border-b border-line mb-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
              <span className="text-xs font-semibold text-ink">Giám thị AI</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1 rounded-md text-ink-secondary hover:text-ink hover:bg-subtle cursor-pointer transition-colors"
                title={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
                aria-label={isFullscreen ? "Thoát toàn màn hình" : "Bật toàn màn hình"}
              >
                {isFullscreen ? (
                  <Minimize className="w-3.5 h-3.5" />
                ) : (
                  <Maximize className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setCameraMinimized(true)}
                className="p-1 rounded-md text-ink-secondary hover:text-ink hover:bg-subtle cursor-pointer transition-colors"
                title="Thu gọn"
                aria-label="Thu gọn camera giám thị"
              >
                <Minimize className="w-3.5 h-3.5" />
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
          <div className="relative aspect-video rounded-xl overflow-hidden surface-optical border border-line-strong">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />

            <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-ink/80 text-[10px] font-code text-white font-semibold flex items-center gap-1">
              <Video className="w-3 h-3 text-success" />
              <span>LIVE</span>
            </div>

            {cameraError && (
              <div className="absolute inset-0 bg-optical/90 p-3 flex flex-col items-center justify-center text-center text-rose-200 text-xs space-y-1">
                <CameraOff className="w-5 h-5 text-phenol" />
                <span>{cameraError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs tabular-nums">
            <div
              className={`p-1.5 rounded-lg border text-center font-semibold ${
                violationsCount === 0
                  ? "bg-success-soft border-success/25 text-success-ink"
                  : "bg-phenol-soft border-phenol/30 text-phenol-ink"
              }`}
            >
              Vi phạm: {violationsCount}/{maxViolationsAllowed}
            </div>
            <div className="p-1.5 rounded-lg bg-subtle border border-line text-center text-ink-secondary">
              Tin cậy: <strong className="text-ink font-semibold">{integrityScore}%</strong>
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
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="proctor-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm animate-panel-in"
    >
      <div className="max-w-md w-full rounded-3xl p-6 sm:p-7 bg-surface border-2 border-phenol shadow-sm space-y-5 text-center">
        <div className="w-14 h-14 rounded-2xl bg-phenol-soft border border-phenol/30 flex items-center justify-center text-phenol mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-phenol-soft text-phenol-ink border border-phenol/30 tabular-nums">
            Cảnh báo giám sát (Lần {violationsCount}/{maxViolationsAllowed})
          </span>
          <h2 id="proctor-warning-title" className="font-display text-xl font-bold text-ink">
            Bạn vừa rời khỏi màn hình bài thi
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">{warningMessage}</p>
        </div>

        <div className="p-4 rounded-xl bg-subtle border border-line text-xs text-ink-secondary space-y-2 text-left">
          <div className="flex items-start gap-2">
            <Camera className="w-4 h-4 text-ink-muted shrink-0 mt-0.5" />
            <span>Hệ thống đã ghi nhận ảnh kiểm tra và mốc thời gian vi phạm.</span>
          </div>
          <div className="flex items-start gap-2 text-phenol-ink font-semibold">
            <AlertTriangle className="w-4 h-4 text-phenol shrink-0 mt-0.5" />
            <span className="tabular-nums">
              Nếu vi phạm đủ {maxViolationsAllowed} lần, bài thi sẽ tự động khóa và nộp ngay lập
              tức.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="w-full min-h-11 py-3 px-4 rounded-xl bg-phenol hover:bg-phenol-ink text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          Tôi đã hiểu và quay lại làm bài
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
    <div
      role="status"
      className="fixed top-20 left-4 right-4 sm:left-auto z-50 sm:max-w-sm rounded-2xl p-4 bg-warning-soft border-2 border-warning text-ink shadow-sm space-y-2 animate-panel-in no-print"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-warning-ink flex items-center gap-1.5 min-w-0">
          <AlertCircle className="w-4 h-4 text-warning shrink-0" />
          <span className="truncate">Lời nhắc từ giáo viên bộ môn</span>
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-lg text-ink-secondary hover:text-ink hover:bg-warning/15 cursor-pointer transition-colors"
          aria-label="Đóng thông báo giáo viên"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm text-ink leading-relaxed font-medium">&quot;{message}&quot;</p>
    </div>
  );
}
