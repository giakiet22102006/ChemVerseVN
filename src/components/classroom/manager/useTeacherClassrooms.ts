"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import {
  AvailableExam,
  ClassroomDetailResponse,
  ClassroomSummary,
  extractErrorMessage,
} from "./types";

interface ClassroomsListApiResponse {
  ok?: boolean;
  error?: string;
  classrooms?: ClassroomSummary[];
  availableExams?: AvailableExam[];
}

export function useTeacherClassrooms() {
  const { user, isLoading: sessionLoading } = useSessionGuard();
  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [availableExams, setAvailableExams] = useState<AvailableExam[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<ClassroomDetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailAbortRef = useRef<AbortController | null>(null);
  const detailInFlightIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      detailAbortRef.current?.abort();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedbackMsg(null), 4000);
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorMsg(msg);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => setErrorMsg(null), 5000);
  }, []);

  const fetchClassrooms = useCallback(async (keepSelection = true) => {
    setLoadingList(true);
    setLoadError(null);

    const requestClassrooms = async (): Promise<ClassroomsListApiResponse> => {
      const res = await fetch("/api/classrooms", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        let errMsg = `Không thể tải danh sách lớp học (HTTP ${res.status}).`;
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        if (errJson?.error) {
          errMsg = errJson.error;
        }
        throw new Error(errMsg);
      }
      const json = (await res.json()) as ClassroomsListApiResponse;
      if (!json?.ok) {
        throw new Error(json?.error || "Không thể tải danh sách lớp học.");
      }
      return json;
    };

    try {
      let json: ClassroomsListApiResponse;
      try {
        json = await requestClassrooms();
      } catch (firstErr: unknown) {
        // Retry once after a short delay for transient network/cold-start hiccups
        await new Promise((resolve) => setTimeout(resolve, 400));
        try {
          json = await requestClassrooms();
        } catch (retryErr: unknown) {
          throw retryErr instanceof Error ? retryErr : firstErr;
        }
      }

      const list: ClassroomSummary[] = json.classrooms || [];
      setClassrooms(list);
      setAvailableExams(json.availableExams || []);
      if (list.length > 0) {
        setSelectedClassroomId((prev) => (keepSelection && prev ? prev : list[0].id));
      }
      setLoadError(null);
    } catch (err: unknown) {
      setLoadError(
        extractErrorMessage(err, "Không thể tải danh sách lớp học. Vui lòng thử lại.")
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  const fetchClassroomDetail = useCallback(
    async (classroomId: string, force = false) => {
      if (!force && detailInFlightIdRef.current === classroomId) return;
      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;
      detailInFlightIdRef.current = classroomId;

      setLoadingDetail(true);
      try {
        const res = await fetch(`/api/classrooms/${classroomId}`, {
          cache: "no-store",
          credentials: "include",
          signal: controller.signal,
        });
        const json = (await res.json()) as ClassroomDetailResponse;
        if (controller.signal.aborted) return;
        if (res.ok && json.ok) {
          setDetailData(json);
        } else {
          showError(json.error || "Không thể tải chi tiết lớp học.");
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        showError(extractErrorMessage(err, "Lỗi kết nối khi tải chi tiết lớp học."));
      } finally {
        if (detailInFlightIdRef.current === classroomId) {
          detailInFlightIdRef.current = null;
        }
        if (!controller.signal.aborted) {
          setLoadingDetail(false);
        }
      }
    },
    [showError]
  );

  useEffect(() => {
    if (sessionLoading) return;
    if (user?.id) {
      void fetchClassrooms(false);
    } else {
      setLoadingList(false);
    }
  }, [sessionLoading, user?.id, fetchClassrooms]);

  useEffect(() => {
    if (selectedClassroomId) {
      void fetchClassroomDetail(selectedClassroomId);
    }
  }, [selectedClassroomId, fetchClassroomDetail]);

  const refreshSelectedClassroom = useCallback(() => {
    void fetchClassrooms(true);
    if (selectedClassroomId) {
      void fetchClassroomDetail(selectedClassroomId, true);
    }
  }, [fetchClassrooms, fetchClassroomDetail, selectedClassroomId]);

  const handleCopyCode = useCallback(
    (code: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).catch(() => {
          showError("Không thể sao chép mã lớp vào bộ nhớ tạm.");
        });
      }
      setCopiedCode(code);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCode(null), 2000);
    },
    [showError]
  );

  const handleDownloadCsv = useCallback(() => {
    if (!selectedClassroomId) return;
    window.open(`/api/classrooms/${selectedClassroomId}/gradebook?format=csv`, "_blank");
  }, [selectedClassroomId]);

  return {
    classrooms,
    availableExams,
    selectedClassroomId,
    setSelectedClassroomId,
    detailData,
    loadingList,
    loadError,
    loadingDetail,
    copiedCode,
    feedbackMsg,
    setFeedbackMsg,
    errorMsg,
    setErrorMsg,
    showToast,
    showError,
    fetchClassrooms,
    fetchClassroomDetail,
    refreshSelectedClassroom,
    handleCopyCode,
    handleDownloadCsv,
  };
}
