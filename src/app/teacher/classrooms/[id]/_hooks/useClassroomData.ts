"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { AvailableExam, ClassroomDetailData, ToastState } from "../_types";

export function useClassroomData(classroomId: string) {
  const [detailData, setDetailData] = useState<ClassroomDetailData | null>(null);
  const [availableExams, setAvailableExams] = useState<AvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastState["tone"] = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 4000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      fetchAbortRef.current?.abort();
    };
  }, []);

  const fetchClassroom = useCallback(async () => {
    if (inFlightKeyRef.current === classroomId) return;
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    inFlightKeyRef.current = classroomId;

    setLoading(true);
    try {
      const [resDetail, resClassrooms] = await Promise.all([
        apiFetch<ClassroomDetailData>(`/api/classrooms/${classroomId}`, {
          signal: controller.signal,
        }),
        apiFetch<{ ok?: boolean; availableExams?: AvailableExam[] }>("/api/classrooms", {
          signal: controller.signal,
        }),
      ]);

      if (resDetail.aborted || resClassrooms.aborted) return;

      if (resDetail.data?.ok) {
        setDetailData(resDetail.data);
      } else if (resDetail.error || resDetail.data?.error) {
        showToast(
          resDetail.error || resDetail.data?.error || "Không thể tải dữ liệu lớp học.",
          "error"
        );
      }

      if (resClassrooms.data?.ok && Array.isArray(resClassrooms.data.availableExams)) {
        setAvailableExams(resClassrooms.data.availableExams);
      }
    } finally {
      if (inFlightKeyRef.current === classroomId) {
        inFlightKeyRef.current = null;
      }
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [classroomId, showToast]);

  useEffect(() => {
    void fetchClassroom();
  }, [fetchClassroom]);

  return {
    detailData,
    availableExams,
    loading,
    toast,
    showToast,
    dismissToast,
    fetchClassroom,
  };
}
