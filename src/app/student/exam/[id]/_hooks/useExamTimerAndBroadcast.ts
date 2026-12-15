"use client";

import { useEffect, useRef } from "react";

interface UseExamTimerAndBroadcastOptions {
  examId: string;
  inActiveExam: boolean;
  timerRunning: boolean;
  timeLeftSeconds: number;
  setTimeLeftSeconds: (seconds: number) => void;
  setTimerRunning: (running: boolean) => void;
  onTimeExpired: () => void;
}

export function useExamTimerAndBroadcast({
  examId,
  inActiveExam,
  timerRunning,
  timeLeftSeconds,
  setTimeLeftSeconds,
  setTimerRunning,
  onTimeExpired,
}: UseExamTimerAndBroadcastOptions) {
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeLeftRef = useRef(timeLeftSeconds);
  const onTimeExpiredRef = useRef(onTimeExpired);

  timeLeftRef.current = timeLeftSeconds;
  onTimeExpiredRef.current = onTimeExpired;

  // Broadcast active exam state for FloatingChemCopilot, SimulatedGmailWidget, Footer & StudentLayout
  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    document.body.dataset.inActiveExam = inActiveExam ? "true" : "false";
    window.dispatchEvent(
      new CustomEvent("chemverse:exam-state", { detail: { inActiveExam, examId } })
    );
  }, [inActiveExam, examId]);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        delete document.body.dataset.inActiveExam;
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("chemverse:exam-state", { detail: { inActiveExam: false, examId } })
        );
      }
    };
  }, [examId]);

  // Warn before accidental page leave during active exam
  useEffect(() => {
    if (!inActiveExam) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [inActiveExam]);

  // Countdown timer with auto-submit
  useEffect(() => {
    if (!inActiveExam || !timerRunning) return;

    timerRef.current = setInterval(() => {
      const currentLeft = timeLeftRef.current;
      if (currentLeft <= 1) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setTimeLeftSeconds(0);
        setTimerRunning(false);
        onTimeExpiredRef.current();
        return;
      }
      setTimeLeftSeconds(currentLeft - 1);
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [inActiveExam, timerRunning, setTimeLeftSeconds, setTimerRunning]);
}
