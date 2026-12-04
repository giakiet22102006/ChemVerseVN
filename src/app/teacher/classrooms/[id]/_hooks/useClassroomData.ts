"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AvailableExam, ClassroomDetailData, ToastState } from "../_types";
import { getErrorMessage } from "../_utils";

export function useClassroomData(classroomId: string) {
  const [detailData, setDetailData] = useState<ClassroomDetailData | null>(null);
  const [availableExams, setAvailableExams] = useState<AvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    };
  }, []);

  const fetchClassroom = useCallback(async () => {
    setLoading(true);
    try {
      const [resDetail, resClassrooms] = await Promise.all([
        fetch(`/api/classrooms/${classroomId}`, { cache: "no-store" }),
        fetch("/api/classrooms", { cache: "no-store" }),
      ]);
      const jsonDetail = (await resDetail.json()) as ClassroomDetailData;
      const jsonClassrooms = (await resClassrooms.json()) as {
        ok?: boolean;
        availableExams?: AvailableExam[];
      };

      if (jsonDetail.ok) {
        setDetailData(jsonDetail);
      } else if (jsonDetail.error) {
        showToast(jsonDetail.error, "error");
      }

      if (jsonClassrooms.ok && Array.isArray(jsonClassrooms.availableExams)) {
        setAvailableExams(jsonClassrooms.availableExams);
      }
    } catch (err: unknown) {
      showToast(
        getErrorMessage(err, "Không thể tải dữ liệu lớp học. Vui lòng thử lại."),
        "error"
      );
    } finally {
      setLoading(false);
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
