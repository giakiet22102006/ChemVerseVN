"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ExamProctorGuardProps, ProctorViolationLogItem } from "./proctor/types";
import { useProctorCamera } from "./proctor/useProctorCamera";
import { useProctorEvents } from "./proctor/useProctorEvents";
import {
  ProctorCameraWidget,
  ProctorTeacherMessage,
  ProctorWarningModal,
  ProctorWatermark,
} from "./proctor/ProctorOverlays";

export type { ExamProctorGuardProps, ProctorViolationLogItem };

export function ExamProctorGuard({
  examId,
  examCode,
  classroomId,
  assignmentId,
  studentName = "Học sinh",
  studentEmail = "student@gmail.com",
  currentQuestionNumber,
  totalQuestions,
  timeLeftSeconds,
  onViolation,
  onForceSubmit,
  maxViolationsAllowed = 3,
}: ExamProctorGuardProps) {
  const { videoRef, canvasRef, streamActive, cameraError, captureSnapshot } = useProctorCamera();
  const [cameraMinimized, setCameraMinimized] = useState(true);

  const [violationsCount, setViolationsCount] = useState(0);
  const [integrityScore, setIntegrityScore] = useState(100);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [teacherMessage, setTeacherMessage] = useState<string | null>(null);

  const violationsLogRef = useRef<ProctorViolationLogItem[]>([]);
  const latestStateRef = useRef({
    currentQuestionNumber,
    totalQuestions,
    timeLeftSeconds,
    violationsCount,
    integrityScore,
    streamActive,
  });

  latestStateRef.current = {
    currentQuestionNumber,
    totalQuestions,
    timeLeftSeconds,
    violationsCount,
    integrityScore,
    streamActive,
  };

  const violationsCountRef = useRef(0);
  const lastViolationTimestampRef = useRef<number>(0);
  const lastSnapshotUploadedAtRef = useRef<number>(0);
  const hasSentSessionStartRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const forceSubmittedRef = useRef(false);
  const isSendingRef = useRef(false);
  const lastSyncErrorRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const forceSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    return () => {
      controller.abort();
      if (forceSubmitTimerRef.current) {
        clearTimeout(forceSubmitTimerRef.current);
        forceSubmitTimerRef.current = null;
      }
    };
  }, []);

  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  const onForceSubmitRef = useRef(onForceSubmit);
  onForceSubmitRef.current = onForceSubmit;

  const ackTeacherAction = useCallback(
    async (sessionId?: string | null) => {
      if (!classroomId) return;
      try {
        await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          signal: abortControllerRef.current?.signal,
          body: JSON.stringify({
            sessionId: sessionId || sessionIdRef.current || undefined,
            action: "ACK_TEACHER_ACTION",
          }),
        });
      } catch (err) {
        lastSyncErrorRef.current = err instanceof Error ? err.message : "Ack failed";
      }
    },
    [classroomId]
  );

  const sendProctorEvent = useCallback(
    async (
      violationType?: string,
      violationDetail?: string,
      options?: { skipSnapshot?: boolean }
    ) => {
      if (!classroomId || forceSubmittedRef.current) return;
      if (isSendingRef.current && !violationType) return;

      isSendingRef.current = true;
      const current = latestStateRef.current;
      const isInitialStart = !hasSentSessionStartRef.current;
      if (isInitialStart) {
        hasSentSessionStartRef.current = true;
      }

      const nowMs = Date.now();
      const shouldAttachSnapshot =
        !options?.skipSnapshot &&
        (isInitialStart ||
          Boolean(violationType) ||
          nowMs - lastSnapshotUploadedAtRef.current >= 20_000);
      const snapshot = shouldAttachSnapshot ? captureSnapshot() : null;
      if (snapshot) {
        lastSnapshotUploadedAtRef.current = nowMs;
      }

      try {
        const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortControllerRef.current?.signal,
          body: JSON.stringify({
            examId,
            assignmentId: assignmentId || undefined,
            eventType: isInitialStart ? "SESSION_START" : violationType || "HEARTBEAT",
            currentQuestion: current.currentQuestionNumber,
            totalQuestions: current.totalQuestions,
            timeLeftSeconds: current.timeLeftSeconds,
            violationsCount: current.violationsCount,
            integrityScore: current.integrityScore,
            cameraActive: current.streamActive,
            snapshotBase64: snapshot,
            violationType,
            violationDetail,
            violationDetails: violationDetail,
          }),
        });

        const data = await res.json();
        if (data.ok) {
          lastSyncErrorRef.current = null;
          if (data.sessionId) {
            sessionIdRef.current = data.sessionId;
          }

          if (data.teacherAction === "WARNING") {
            await ackTeacherAction(data.sessionId);
            setTeacherMessage(
              data.teacherMessage ||
                "Thầy cô đang quan sát! Đề nghị em tập trung làm bài nghiêm túc."
            );
          } else if (data.teacherAction === "FORCE_SUBMIT" && !forceSubmittedRef.current) {
            forceSubmittedRef.current = true;
            await ackTeacherAction(data.sessionId);
            setTeacherMessage(
              data.teacherMessage ||
                "Giáo viên đã phát lệnh đình chỉ và thu bài thi ngay lập tức!"
            );
            onForceSubmitRef.current();
          }
        }
      } catch (err) {
        lastSyncErrorRef.current = err instanceof Error ? err.message : "Heartbeat failed";
      } finally {
        isSendingRef.current = false;
      }
    },
    [classroomId, examId, assignmentId, captureSnapshot, ackTeacherAction]
  );

  const triggerViolation = useCallback(
    (type: string, detail: string) => {
      if (forceSubmittedRef.current) return;

      const now = Date.now();
      if (now - lastViolationTimestampRef.current < 1500) return;
      lastViolationTimestampRef.current = now;

      const newCount = violationsCountRef.current + 1;
      violationsCountRef.current = newCount;
      const newScore = Math.max(0, 100 - newCount * 25);

      latestStateRef.current.violationsCount = newCount;
      latestStateRef.current.integrityScore = newScore;

      setViolationsCount(newCount);
      setIntegrityScore(newScore);

      const logItem: ProctorViolationLogItem = {
        type,
        timestamp: new Date().toISOString(),
        detail,
        details: detail,
      };
      violationsLogRef.current.push(logItem);

      if (onViolationRef.current) {
        onViolationRef.current(newCount, newScore, [...violationsLogRef.current]);
      }

      setWarningMessage(detail);
      setShowWarningModal(true);
      void sendProctorEvent(type, detail);

      if (newCount >= maxViolationsAllowed && !forceSubmittedRef.current) {
        forceSubmittedRef.current = true;
        if (forceSubmitTimerRef.current) clearTimeout(forceSubmitTimerRef.current);
        forceSubmitTimerRef.current = setTimeout(() => {
          forceSubmitTimerRef.current = null;
          onForceSubmitRef.current();
        }, 2500);
      }
    },
    [sendProctorEvent, maxViolationsAllowed]
  );

  const { isFullscreen, toggleFullscreen } = useProctorEvents({
    violationsCountRef,
    triggerViolation,
  });

  // Gửi snapshot ngay khi camera sẵn sàng
  useEffect(() => {
    if (streamActive && classroomId) {
      const timer = setTimeout(() => {
        void sendProctorEvent();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [streamActive, classroomId, sendProctorEvent]);

  // Cập nhật (có debounce) khi thí sinh chuyển câu hỏi — không đính kèm ảnh snapshot
  const lastQuestionRef = useRef(currentQuestionNumber);
  useEffect(() => {
    if (classroomId && lastQuestionRef.current !== currentQuestionNumber) {
      lastQuestionRef.current = currentQuestionNumber;
      const timer = setTimeout(() => {
        void sendProctorEvent(undefined, undefined, { skipSnapshot: true });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [currentQuestionNumber, classroomId, sendProctorEvent]);

  // Định kỳ gửi heartbeat (mỗi 15 giây; ảnh snapshot chỉ đính kèm tối đa mỗi 20 giây)
  useEffect(() => {
    if (!classroomId) return;
    void sendProctorEvent();

    const timer = setInterval(() => {
      void sendProctorEvent();
    }, 15_000);

    return () => clearInterval(timer);
  }, [classroomId, sendProctorEvent]);

  // Báo cáo khi học sinh rời khỏi bài thi
  useEffect(() => {
    if (!classroomId) return;

    const reportStudentLeave = () => {
      if (forceSubmittedRef.current) return;

      const payload = JSON.stringify({
        examId,
        status: "OFFLINE",
        cameraActive: false,
      });

      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon(`/api/classrooms/${classroomId}/proctoring`, blob);
        } else {
          fetch(`/api/classrooms/${classroomId}/proctoring`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
          }).catch(() => {
            lastSyncErrorRef.current = "Leave beacon failed";
          });
        }
      } catch (err) {
        lastSyncErrorRef.current = err instanceof Error ? err.message : "Leave beacon error";
      }
    };

    window.addEventListener("pagehide", reportStudentLeave);
    return () => {
      window.removeEventListener("pagehide", reportStudentLeave);
      reportStudentLeave();
    };
  }, [classroomId, examId]);

  return (
    <>
      <canvas ref={canvasRef} className="hidden" />

      <ProctorWatermark
        studentName={studentName}
        studentEmail={studentEmail}
        examCode={examCode}
      />

      <ProctorCameraWidget
        videoRef={videoRef}
        cameraMinimized={cameraMinimized}
        setCameraMinimized={setCameraMinimized}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
        cameraError={cameraError}
        violationsCount={violationsCount}
        maxViolationsAllowed={maxViolationsAllowed}
        integrityScore={integrityScore}
      />

      {showWarningModal && (
        <ProctorWarningModal
          violationsCount={violationsCount}
          maxViolationsAllowed={maxViolationsAllowed}
          warningMessage={warningMessage}
          onDismiss={() => setShowWarningModal(false)}
        />
      )}

      {teacherMessage && (
        <ProctorTeacherMessage
          message={teacherMessage}
          onDismiss={() => setTeacherMessage(null)}
        />
      )}
    </>
  );
}
