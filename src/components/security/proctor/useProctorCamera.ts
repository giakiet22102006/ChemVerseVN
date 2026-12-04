"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useProctorCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const streamActiveRef = useRef(false);
  streamActiveRef.current = streamActive;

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
            videoRef.current?.play().catch(() => {
              // Autoplay may be deferred by browser policy
            });
            setStreamActive(true);
          };
        } else {
          setStreamActive(true);
        }
        setCameraError(null);
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.name === "NotFoundError"
            ? "Không tìm thấy thiết bị Camera trên máy tính này."
            : "Chưa cấp quyền Camera. Hãy cho phép camera để đảm bảo bài thi hợp lệ!";
        setCameraError(message);
        setStreamActive(false);
      }
    }

    void startCamera();

    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const captureSnapshot = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current || !streamActiveRef.current) {
      return null;
    }

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx || video.videoWidth === 0) return null;

      canvas.width = 240;
      canvas.height = 180;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, canvas.height - 24, canvas.width, 24);
      ctx.fillStyle = "#00F5D4";
      ctx.font = "bold 10px monospace";
      ctx.fillText(new Date().toLocaleTimeString("vi-VN"), 8, canvas.height - 8);

      return canvas.toDataURL("image/jpeg", 0.45);
    } catch {
      return null;
    }
  }, []);

  return {
    videoRef,
    canvasRef,
    streamActive,
    cameraError,
    captureSnapshot,
  };
}
