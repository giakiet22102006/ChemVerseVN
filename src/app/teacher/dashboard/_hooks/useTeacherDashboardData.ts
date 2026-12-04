import { useCallback, useEffect, useState } from "react";
import {
  AnalyticsData,
  TeacherExamSummary,
  TeacherOverviewResponse,
  TeacherTab,
  getErrorMessage,
} from "../_types";

export function useTeacherDashboardData(activeTab: TeacherTab) {
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [filterGrade, setFilterGrade] = useState<number | undefined>(undefined);

  const [myExams, setMyExams] = useState<TeacherExamSummary[]>([]);
  const [loadingMyExams, setLoadingMyExams] = useState(false);
  const [myExamsError, setMyExamsError] = useState<string | null>(null);

  const fetchMyExams = useCallback(async () => {
    setLoadingMyExams(true);
    setMyExamsError(null);
    try {
      const res = await fetch("/api/teacher/my-exams");
      const json: { ok?: boolean; exams?: TeacherExamSummary[]; error?: string } =
        await res.json();
      if (json.ok) {
        setMyExams(Array.isArray(json.exams) ? json.exams : []);
      } else {
        setMyExamsError(json.error || "Không thể tải danh sách đề thi.");
      }
    } catch (err: unknown) {
      setMyExamsError(`Lỗi tải danh sách đề thi: ${getErrorMessage(err)}`);
    } finally {
      setLoadingMyExams(false);
    }
  }, []);

  const fetchAnalytics = useCallback(async (grade?: number) => {
    setLoadingAnalytics(true);
    setAnalyticsError(null);
    const url = grade
      ? `/api/teacher/analytics?grade=${grade}`
      : "/api/teacher/analytics";
    try {
      const res = await fetch(url, { cache: "no-store" });
      const json: AnalyticsData & { error?: string } = await res.json();
      if (json.ok) {
        setAnalytics(json);
      } else {
        setAnalyticsError(json.error || "Không thể tải dữ liệu phân tích lớp học.");
      }
    } catch (err: unknown) {
      setAnalyticsError(`Lỗi tải bản đồ nhiệt: ${getErrorMessage(err)}`);
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/teacher/overview", { cache: "no-store" });
        const json: TeacherOverviewResponse & { error?: string } = await res.json();
        if (!cancelled) {
          if (json.ok) {
            setData(json);
          } else {
            setOverviewError(json.error || "Không thể tải tổng quan giảng dạy.");
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setOverviewError(`Lỗi kết nối máy chủ: ${getErrorMessage(err)}`);
        }
      } finally {
        if (!cancelled) {
          setLoadingOverview(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    fetchAnalytics(filterGrade);
  }, [fetchAnalytics, filterGrade]);

  useEffect(() => {
    if (activeTab === "UPLOAD_EXAM" || activeTab === "AI_GENERATOR") {
      fetchMyExams();
    }
  }, [activeTab, fetchMyExams]);

  return {
    data,
    loadingOverview,
    overviewError,
    analytics,
    loadingAnalytics,
    analyticsError,
    filterGrade,
    setFilterGrade,
    fetchAnalytics,
    myExams,
    setMyExams,
    loadingMyExams,
    myExamsError,
    fetchMyExams,
  };
}
