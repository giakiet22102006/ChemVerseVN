"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ClassroomTab, ProctorSession, ToastState } from "../_types";
import { getErrorMessage } from "../_utils";

interface UseProctoringOptions {
  classroomId: string;
  activeTab: ClassroomTab;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
}

export function useProctoring({
  classroomId,
  activeTab,
  showToast,
}: UseProctoringOptions) {
  const [proctorSessions, setProctorSessions] = useState<ProctorSession[]>([]);
  const [proctorLoading, setProctorLoading] = useState(false);
  const [autoRefreshProctor, setAutoRefreshProctor] = useState(true);
  const [proctorFilter, setProctorFilter] = useState<"ACTIVE" | "ALL">("ACTIVE");
  const [selectedSessionForDetail, setSelectedSessionForDetail] =
    useState<ProctorSession | null>(null);
  const [warningModalSession, setWarningModalSession] =
    useState<ProctorSession | null>(null);
  const [customWarningMessage, setCustomWarningMessage] = useState("");
  const [sendingWarning, setSendingWarning] = useState(false);
  const [disqualifying, setDisqualifying] = useState(false);

  // Deduplicate sessions per student (1 student = 1 camera card)
  const uniqueProctorSessions = useMemo(() => {
    const map = new Map<string, ProctorSession>();
    for (const s of proctorSessions) {
      if (!map.has(s.studentId)) {
        map.set(s.studentId, s);
      }
    }
    return Array.from(map.values());
  }, [proctorSessions]);

  const activeProctorSessions = useMemo(() => {
    return uniqueProctorSessions.filter((s) => s.status === "ACTIVE");
  }, [uniqueProctorSessions]);

  const displayedProctorSessions = useMemo(() => {
    return proctorFilter === "ACTIVE" ? activeProctorSessions : uniqueProctorSessions;
  }, [proctorFilter, activeProctorSessions, uniqueProctorSessions]);

  const fetchProctorSessions = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setProctorLoading(true);
      try {
        const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          cache: "no-store",
        });
        const json = (await res.json()) as {
          ok?: boolean;
          sessions?: ProctorSession[];
          error?: string;
        };
        if (json.ok) {
          setProctorSessions(json.sessions || []);
          if (showSpinner) {
            showToast("Đã đồng bộ dữ liệu phòng thi trực tiếp!");
          }
        } else if (showSpinner && json.error) {
          showToast(json.error, "error");
        }
      } catch (err: unknown) {
        if (showSpinner) {
          showToast(
            getErrorMessage(err, "Không thể tải thông tin phòng giám sát."),
            "error"
          );
        }
      } finally {
        if (showSpinner) setProctorLoading(false);
      }
    },
    [classroomId, showToast]
  );

  useEffect(() => {
    void fetchProctorSessions();
  }, [fetchProctorSessions]);

  useEffect(() => {
    if (activeTab !== "PROCTOR" || !autoRefreshProctor) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      void fetchProctorSessions();
    }, 8_000);
    return () => clearInterval(interval);
  }, [activeTab, autoRefreshProctor, fetchProctorSessions]);

  const handleClearProctorSessions = useCallback(async () => {
    if (
      !confirm(
        "Thầy/Cô có chắc chắn muốn dọn dẹp và xóa các camera/phiên giám sát cũ của lớp này không?"
      )
    ) {
      return;
    }
    setProctorLoading(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (json.ok) {
        setProctorSessions([]);
        showToast("Đã dọn dẹp sạch danh sách phòng giám sát!");
      } else {
        showToast("Lỗi: " + (json.error || "Không thể dọn dẹp"), "error");
      }
    } catch (err: unknown) {
      showToast(
        "Lỗi kết nối: " + getErrorMessage(err, "Không thể dọn dẹp phòng giám sát."),
        "error"
      );
    } finally {
      setProctorLoading(false);
    }
  }, [classroomId, showToast]);

  const handleSendWarning = useCallback(
    async (sessionId: string, message: string) => {
      setSendingWarning(true);
      try {
        const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            action: "WARNING",
            message:
              message.trim() ||
              "Thầy cô đang quan sát! Đề nghị em tập trung làm bài, không chuyển tab hay nhìn ra ngoài.",
          }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (json.ok) {
          showToast("Đã gửi cảnh báo trực tiếp lên màn hình học sinh!");
          setWarningModalSession(null);
          setCustomWarningMessage("");
          void fetchProctorSessions();
        } else {
          showToast(json.error || "Không thể gửi cảnh báo.", "error");
        }
      } catch (err: unknown) {
        showToast(
          getErrorMessage(err, "Lỗi kết nối khi gửi cảnh báo."),
          "error"
        );
      } finally {
        setSendingWarning(false);
      }
    },
    [classroomId, fetchProctorSessions, showToast]
  );

  const handleForceSubmit = useCallback(
    async (sessionId: string, studentName: string) => {
      if (
        !confirm(
          `XÁC NHẬN: Bạn có chắc chắn muốn ĐÌNH CHỈ THI và ép nộp bài ngay lập tức đối với học sinh "${studentName}"?`
        )
      ) {
        return;
      }
      setDisqualifying(true);
      try {
        const res = await fetch(`/api/classrooms/${classroomId}/proctoring`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            action: "FORCE_SUBMIT",
            message:
              "Giáo viên đã đình chỉ bài thi của bạn do vi phạm nội quy giám sát thi trực tuyến.",
          }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (json.ok) {
          showToast(`Đã đình chỉ bài làm của học sinh ${studentName}.`);
          void fetchProctorSessions();
        } else {
          showToast(json.error || "Không thể đình chỉ.", "error");
        }
      } catch (err: unknown) {
        showToast(
          getErrorMessage(err, "Lỗi kết nối khi đình chỉ bài thi."),
          "error"
        );
      } finally {
        setDisqualifying(false);
      }
    },
    [classroomId, fetchProctorSessions, showToast]
  );

  return {
    proctorLoading,
    autoRefreshProctor,
    setAutoRefreshProctor,
    proctorFilter,
    setProctorFilter,
    uniqueProctorSessions,
    activeProctorSessions,
    displayedProctorSessions,
    selectedSessionForDetail,
    setSelectedSessionForDetail,
    warningModalSession,
    setWarningModalSession,
    customWarningMessage,
    setCustomWarningMessage,
    sendingWarning,
    disqualifying,
    fetchProctorSessions,
    handleClearProctorSessions,
    handleSendWarning,
    handleForceSubmit,
  };
}
