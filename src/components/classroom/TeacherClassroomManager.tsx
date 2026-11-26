"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Megaphone,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Upload,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import {
  buildImportedCredentialsCsv,
  buildSampleRosterCsv,
  CsvImportRowIssue,
  ImportedCredentialRow,
} from "@/lib/csv-student-import";

interface CsvImportResponseState {
  summary: {
    totalRows: number;
    createdCount: number;
    linkedCount: number;
    skippedCount: number;
    errorCount: number;
  };
  credentials: ImportedCredentialRow[];
  skipped: CsvImportRowIssue[];
  errors: CsvImportRowIssue[];
}

interface ClassroomSummary {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  description: string;
  isActive: boolean;
  createdAt: string;
  stats: {
    totalMembers: number;
    approvedMembers: number;
    pendingMembers: number;
    assignmentCount: number;
    announcementCount: number;
  };
}

interface AvailableExam {
  id: string;
  code: string;
  title: string;
  grade: number;
  textbookSeries: string;
  durationMinutes: number;
  totalScore: number;
  questionCount: number;
}

export function TeacherClassroomManager() {
  const { user, isLoading: sessionLoading } = useSessionGuard();
  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [availableExams, setAvailableExams] = useState<AvailableExam[]>([]);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<any | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Sub-tab inside a selected classroom
  const [subTab, setSubTab] = useState<"STREAM" | "ASSIGNMENTS" | "MEMBERS" | "GRADEBOOK">("STREAM");

  // Create Classroom Modal / Form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState<number>(12);
  const [newClassSeries, setNewClassSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [newClassDesc, setNewClassDesc] = useState("");
  const [creatingClass, setCreatingClass] = useState(false);

  // Announcement Form state
  const [announcementContent, setAnnouncementContent] = useState("");
  const [announcementAttachment, setAnnouncementAttachment] = useState("");
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);

  // Assign Exam Form state
  const [selectedExamId, setSelectedExamId] = useState("");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentInstructions, setAssignmentInstructions] = useState(
    "Hoàn thành đầy đủ 3 phần của đề thi trong 50 phút. Lưu ý kiểm tra kỹ mệnh đề Đúng/Sai và làm tròn số thập phân theo yêu cầu."
  );

  const getLocalDateTimeString = (date: Date) => {
    const pad = (n: number) => n.toString().padStart(2, "0");
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [assignmentDueDate, setAssignmentDueDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400 * 1000);
    d.setHours(23, 59, 0, 0);
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [allowLate, setAllowLate] = useState(true);
  const [showAnswer, setShowAnswer] = useState(true);
  const [assignmentMaxAttempts, setAssignmentMaxAttempts] = useState<number>(1);
  const [assigningExam, setAssigningExam] = useState(false);

  // Add Student by Gmail state
  const [addStudentEmail, setAddStudentEmail] = useState("");
  const [addingStudent, setAddingStudent] = useState(false);

  // CSV Bulk Import Modal state
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [csvInputText, setCsvInputText] = useState("");
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvImportError, setCsvImportError] = useState<string | null>(null);
  const [csvImportResult, setCsvImportResult] = useState<CsvImportResponseState | null>(null);
  const [hasDownloadedCredentials, setHasDownloadedCredentials] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const fetchClassrooms = useCallback(async (keepSelection = true) => {
    setLoadingList(true);
    setLoadError(null);

    const requestClassrooms = async () => {
      const res = await fetch("/api/classrooms", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        let errMsg = `Không thể tải danh sách lớp học (HTTP ${res.status}).`;
        try {
          const errJson = await res.json();
          if (errJson?.error) errMsg = errJson.error;
        } catch {
          // ignore parse error
        }
        throw new Error(errMsg);
      }
      const json = await res.json();
      if (!json?.ok) {
        throw new Error(json?.error || "Không thể tải danh sách lớp học.");
      }
      return json;
    };

    try {
      let json;
      try {
        json = await requestClassrooms();
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 400));
        json = await requestClassrooms();
      }

      const list: ClassroomSummary[] = json.classrooms || [];
      setClassrooms(list);
      setAvailableExams(json.availableExams || []);
      if (json.availableExams?.length > 0) {
        const firstExam = json.availableExams[0];
        setSelectedExamId((prev) => prev || firstExam.id);
        setAssignmentTitle((prev) => prev || firstExam.title);
      }
      if (list.length > 0) {
        setSelectedClassroomId((prev) => (keepSelection && prev ? prev : list[0].id));
      }
      setLoadError(null);
    } catch (e: any) {
      console.error("Failed to load classrooms:", e);
      setLoadError(e?.message || "Không thể tải danh sách lớp học. Vui lòng thử lại.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  const fetchClassroomDetail = async (classroomId: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/classrooms/${classroomId}`, {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();
      if (json.ok) {
        setDetailData(json);
      }
    } catch (e) {
      console.error("Failed to load classroom detail:", e);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (sessionLoading) return;
    if (user?.id) {
      fetchClassrooms(false);
    } else {
      setLoadingList(false);
    }
  }, [sessionLoading, user?.id, fetchClassrooms]);

  useEffect(() => {
    if (selectedClassroomId) {
      fetchClassroomDetail(selectedClassroomId);
    }
  }, [selectedClassroomId]);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreatingClass(true);
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClassName.trim(),
          grade: newClassGrade,
          textbookSeries: newClassSeries,
          description: newClassDesc.trim(),
        }),
      });
      const json = await res.json();
      if (json.ok && json.classroom) {
        showToast(json.message || `Đã tạo lớp học mã ${json.classroom.classCode}`);
        setNewClassName("");
        setNewClassDesc("");
        setShowCreateForm(false);
        await fetchClassrooms(true);
        setSelectedClassroomId(json.classroom.id);
      } else {
        alert(json.error || "Không thể tạo lớp học.");
      }
    } finally {
      setCreatingClass(false);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroomId || !announcementContent.trim()) return;
    setPostingAnnouncement(true);
    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: announcementContent.trim(),
          attachmentUrl: announcementAttachment.trim() || null,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setAnnouncementContent("");
        setAnnouncementAttachment("");
        showToast("Đã đăng thông báo lên bảng tin lớp học.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      } else {
        alert(json.error || "Không thể đăng thông báo.");
      }
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!selectedClassroomId) return;
    try {
      const res = await fetch(
        `/api/classrooms/${selectedClassroomId}/announcements?announcementId=${announcementId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.ok) {
        showToast("Đã xóa thông báo.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssignExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroomId || !selectedExamId) return;
    setAssigningExam(true);
    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: selectedExamId,
          title: assignmentTitle.trim(),
          instructions: assignmentInstructions.trim(),
          dueDate: new Date(assignmentDueDate).toISOString(),
          allowLateSubmission: allowLate,
          showAnswerAfterSubmit: showAnswer,
          maxAttempts: Number(assignmentMaxAttempts),
          gradingMethod: "HIGHEST",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã giao đề kiểm tra cho lớp.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      } else {
        alert(json.error || "Không thể giao đề kiểm tra.");
      }
    } finally {
      setAssigningExam(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!selectedClassroomId) return;
    try {
      const res = await fetch(
        `/api/classrooms/${selectedClassroomId}/assignments?assignmentId=${assignmentId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.ok) {
        showToast("Đã xóa bài kiểm tra khỏi lớp.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApproveMember = async (memberId: string) => {
    if (!selectedClassroomId) return;
    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, status: "APPROVED" }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã duyệt học sinh vào lớp.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApproveAllPending = async () => {
    if (!selectedClassroomId) return;
    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_ALL" }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã duyệt toàn bộ học sinh chờ duyệt.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveMember = async (memberId: string, fullName: string) => {
    if (!selectedClassroomId) return;
    if (!confirm(`Xác nhận xóa học sinh "${fullName}" khỏi lớp học này?`)) return;
    try {
      const res = await fetch(
        `/api/classrooms/${selectedClassroomId}/members?memberId=${memberId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã xóa học sinh khỏi lớp.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddStudentByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroomId || !addStudentEmail.trim()) return;
    setAddingStudent(true);
    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: addStudentEmail.trim() }),
      });
      const json = await res.json();
      if (json.ok) {
        setAddStudentEmail("");
        showToast(json.message || "Đã thêm học sinh vào lớp.");
        fetchClassroomDetail(selectedClassroomId);
        fetchClassrooms(true);
      } else {
        alert(json.error || "Không tìm thấy học sinh.");
      }
    } finally {
      setAddingStudent(false);
    }
  };

  const triggerClientCsvDownload = (filename: string, csvContent: string) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleOpenCsvModal = () => {
    setCsvImportError(null);
    setCsvImportResult(null);
    setHasDownloadedCredentials(false);
    setShowCsvImportModal(true);
  };

  const handleCloseCsvModal = () => {
    if (
      csvImportResult &&
      csvImportResult.credentials.length > 0 &&
      !hasDownloadedCredentials &&
      !confirm(
        "Bạn chưa tải danh sách mật khẩu tạm (.csv). Mật khẩu chỉ được hiển thị duy nhất một lần — bạn có chắc chắn muốn đóng cửa sổ này?"
      )
    ) {
      return;
    }
    setShowCsvImportModal(false);
  };

  const handleDownloadSampleRosterCsv = () => {
    triggerClientCsvDownload("chemverse-danh-sach-lop-mau.csv", buildSampleRosterCsv());
  };

  const handleDownloadTempCredentialsCsv = () => {
    if (!csvImportResult || csvImportResult.credentials.length === 0) return;
    const code = detailData?.classroom?.classCode || "LOP";
    triggerClientCsvDownload(
      `chemverse-mat-khau-tam-${code}.csv`,
      buildImportedCredentialsCsv(csvImportResult.credentials)
    );
    setHasDownloadedCredentials(true);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setCsvImportError("Dung lượng file CSV vượt quá giới hạn 2MB.");
      e.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      setCsvFileName(file.name);
      setCsvInputText(text);
      setCsvImportError(null);
    } catch {
      setCsvImportError("Không thể đọc nội dung file đã chọn.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmitCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassroomId || !csvInputText.trim()) return;
    setImportingCsv(true);
    setCsvImportError(null);

    try {
      const res = await fetch(`/api/classrooms/${selectedClassroomId}/members/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: csvInputText }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setCsvImportError(json.error || "Không thể nhập danh sách CSV.");
        return;
      }

      setCsvImportResult({
        summary: json.summary,
        credentials: json.credentials || [],
        skipped: json.skipped || [],
        errors: json.errors || [],
      });
      setHasDownloadedCredentials(false);
      showToast(
        json.message ||
          `Đã nhập danh sách CSV: Tạo mới ${json.summary?.createdCount || 0}, ghép lớp ${json.summary?.linkedCount || 0}.`
      );
      fetchClassroomDetail(selectedClassroomId);
      fetchClassrooms(true);
    } catch {
      setCsvImportError("Lỗi kết nối máy chủ khi nhập danh sách CSV.");
    } finally {
      setImportingCsv(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDownloadCsv = () => {
    if (!selectedClassroomId) return;
    window.open(`/api/classrooms/${selectedClassroomId}/gradebook?format=csv`, "_blank");
  };

  const textbookLabel = (series: string) =>
    series === "KNTT"
      ? "Kết nối tri thức"
      : series === "CTST"
      ? "Chân trời sáng tạo"
      : "Cánh diều";

  return (
    <div className="space-y-6">
      {feedbackMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-slate-400 hover:text-white text-xs"
          >
            Đóng
          </button>
        </div>
      )}

      {/* TOP BAR: DANH SÁCH LỚP HỌC & NÚT TẠO LỚP MỚI */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#00F5D4]" />
            Quản Lý Lớp Học Trực Tuyến (Classroom Management)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tạo mã lớp 6 ký tự, duyệt học sinh, đăng bảng tin học liệu, giao đề thi THPT 2025 và xuất bảng điểm cả lớp
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              fetchClassrooms(true);
              if (selectedClassroomId) fetchClassroomDetail(selectedClassroomId);
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingList ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-[#00F5D4]/20 hover:brightness-110 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Lớp Học Mới</span>
          </button>
        </div>
      </div>

      {/* FORM TẠO LỚP HỌC MỚI */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateClassroom}
          className="p-6 rounded-2xl bg-slate-900/95 border border-[#00F5D4]/40 space-y-4 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#00F5D4] shrink-0" />
              Khởi Tạo Lớp Học Trực Tuyến Mới (Tự động sinh mã lớp 6 ký tự)
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs text-slate-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Thu gọn
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-1 space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">Tên lớp học *</label>
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="VD: Hóa 12A2 - Luyện đề THPT 2025"
                className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">Khối lớp (GDPT 2018)</label>
              <select
                value={newClassGrade}
                onChange={(e) => setNewClassGrade(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
              >
                <option value={12}>Khối 12 — Luyện thi Tốt nghiệp THPT</option>
                <option value={11}>Khối 11 — Hóa học Hữu cơ &amp; Cân bằng</option>
                <option value={10}>Khối 10 — Cấu tạo Nguyên tử &amp; Enthalpy</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">Bộ sách giáo khoa</label>
              <select
                value={newClassSeries}
                onChange={(e) => setNewClassSeries(e.target.value as any)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
              >
                <option value="KNTT">Kết nối tri thức với cuộc sống (KNTT)</option>
                <option value="CTST">Chân trời sáng tạo (CTST)</option>
                <option value="CD">Cánh diều (CD)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Mô tả &amp; Mục tiêu lớp học</label>
            <textarea
              rows={2}
              value={newClassDesc}
              onChange={(e) => setNewClassDesc(e.target.value)}
              placeholder="Mô tả trọng tâm ôn tập, lịch kiểm tra định kỳ và hướng dẫn cho học sinh..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creatingClass}
              className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 text-xs font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              {creatingClass ? "Đang tạo lớp..." : "Xác Nhận Tạo Lớp Học"}
            </button>
          </div>
        </form>
      )}

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchClassrooms(true)}
            className="px-3.5 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* DANH SÁCH THẺ LỚP HỌC CỦA GIÁO VIÊN */}
      {loadingList && classrooms.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2.5">
          <RefreshCw className="w-7 h-7 text-[#00F5D4] animate-spin mx-auto" />
          <div className="text-sm font-bold text-white">Đang tải danh sách lớp học...</div>
          <p className="text-xs text-slate-400">
            Hệ thống đang đồng bộ dữ liệu lớp học của bạn.
          </p>
        </div>
      ) : classrooms.length === 0 && !loadError ? (
        <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
          <GraduationCap className="w-9 h-9 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-white">Bạn chưa tạo lớp học nào</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Bấm nút &quot;Tạo Lớp Học Mới&quot; ở trên để khởi tạo lớp học và nhận mã lớp 6 ký tự cho học sinh.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classrooms.map((cls) => {
          const isSelected = cls.id === selectedClassroomId;
          return (
            <div
              key={cls.id}
              onClick={() => setSelectedClassroomId(cls.id)}
              className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between h-full gap-3 ${
                isSelected
                  ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/10"
                  : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold mb-1 whitespace-nowrap">
                      Lớp {cls.grade} • {cls.textbookSeries}
                    </span>
                    <h3 className="text-sm font-black text-white line-clamp-1">{cls.name}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyCode(cls.classCode);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-[#00F5D4]/40 text-[#00F5D4] font-mono text-xs font-black flex items-center gap-1.5 hover:bg-[#00F5D4]/10 shrink-0 whitespace-nowrap"
                    title="Sao chép mã lớp 6 ký tự"
                  >
                    <span>{cls.classCode}</span>
                    {copiedCode === cls.classCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2">{cls.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px] mt-auto">
                <div className="text-slate-300">
                  <span className="text-slate-400 block">Học sinh:</span>
                  <strong className="text-white">{cls.stats.approvedMembers}</strong> chính thức
                  {cls.stats.pendingMembers > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 whitespace-nowrap shrink-0 inline-block rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      +{cls.stats.pendingMembers} chờ
                    </span>
                  )}
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400 block">Bài kiểm tra:</span>
                  <strong className="text-[#00F5D4]">{cls.stats.assignmentCount}</strong> đề đã giao
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400 block">Bảng tin:</span>
                  <strong className="text-purple-300">{cls.stats.announcementCount}</strong> thông báo
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* KHU VỰC QUẢN TRỊ CHI TIẾT LỚP HỌC ĐANG CHỌN */}
      {selectedClassroomId && detailData?.classroom && (
        <div className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-6">
          {/* Header Lớp đang chọn */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold">
                  MÃ LỚP: {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-slate-400">
                  Khối {detailData.classroom.grade} • Bộ sách {textbookLabel(detailData.classroom.textbookSeries)}
                </span>
              </div>
              <h3 className="text-xl font-black text-white">{detailData.classroom.name}</h3>
              <p className="text-xs text-slate-300">{detailData.classroom.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(detailData.classroom.classCode)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {copiedCode === detailData.classroom.classCode
                    ? "Đã sao chép mã lớp!"
                    : `Sao chép mã: ${detailData.classroom.classCode}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất Bảng Điểm CSV</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs trong lớp học */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab("STREAM")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "STREAM"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Bảng Tin &amp; Tài Liệu ({detailData.announcements?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("ASSIGNMENTS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "ASSIGNMENTS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Giao Đề Kiểm Tra ({detailData.assignments?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("MEMBERS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "MEMBERS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Danh Sách Học Sinh ({detailData.members?.length || 0})</span>
              {detailData.gradebook?.pendingMembersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                  {detailData.gradebook.pendingMembersCount} chờ duyệt
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubTab("GRADEBOOK")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "GRADEBOOK"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bảng Điểm &amp; Xếp Hạng Lớp</span>
            </button>
          </div>

          {/* 1. SUB-TAB: BẢNG TIN & TÀI LIỆU LỚP HỌC */}
          {subTab === "STREAM" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handlePostAnnouncement}
                className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
              >
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#00F5D4]" />
                  Đăng Thông Báo / Học Liệu Mới
                </h4>

                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300 font-semibold">
                    Nội dung thông báo (hỗ trợ công thức Hóa học) *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={announcementContent}
                    onChange={(e) => setAnnouncementContent(e.target.value)}
                    placeholder="Nhập dặn dò ôn tập, lịch kiểm tra hoặc công thức trọng tâm cho học sinh..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs text-slate-300 font-semibold">
                    Đường dẫn tài liệu / Phòng thí nghiệm đính kèm (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={announcementAttachment}
                    onChange={(e) => setAnnouncementAttachment(e.target.value)}
                    placeholder="VD: /student/virtual-lab hoặc link tài liệu PDF/Drive"
                    className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={postingAnnouncement}
                  className="w-full h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
                >
                  {postingAnnouncement ? "Đang đăng..." : "Đăng Lên Bảng Tin Lớp"}
                </button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                {detailData.announcements?.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                    Chưa có thông báo nào trên bảng tin lớp học.
                  </div>
                ) : (
                  detailData.announcements?.map((ann: any) => (
                    <div
                      key={ann.id}
                      className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-purple-300">
                            {ann.author?.fullName || "Giáo viên bộ môn"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(ann.createdAt).toLocaleString("vi-VN")}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Xóa thông báo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                        <ChemFormula content={ann.content} />
                      </div>

                      {ann.attachmentUrl && (
                        <div className="pt-2">
                          <Link
                            href={ann.attachmentUrl}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00F5D4]/10 border border-[#00F5D4]/30 text-[#00F5D4] text-xs font-semibold hover:bg-[#00F5D4]/20 transition"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Mở Tài Liệu / Học Liệu Đính Kèm</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 2. SUB-TAB: GIAO ĐỀ KIỂM TRA CHO LỚP */}
          {subTab === "ASSIGNMENTS" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAssignExam}
                className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
              >
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#00F5D4]" />
                  Giao Đề Kiểm Tra Mới Cho Lớp
                </h4>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Chọn Đề Kiểm Tra *</label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => {
                      const exId = e.target.value;
                      setSelectedExamId(exId);
                      const found = availableExams.find((x) => x.id === exId);
                      if (found) setAssignmentTitle(found.title);
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    {availableExams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        [{ex.code}] {ex.title} ({ex.questionCount} câu)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Tiêu đề bài giao *</label>
                  <input
                    type="text"
                    required
                    value={assignmentTitle}
                    onChange={(e) => setAssignmentTitle(e.target.value)}
                    placeholder="VD: Bài kiểm tra định kỳ Chuyên đề Ester - Lipid"
                    className="w-full h-10 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>

                <div className="space-y-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                      <span>Hạn chót nộp bài (Due Date) *</span>
                    </label>
                    <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                      {assignmentDueDate ? new Date(assignmentDueDate).toLocaleString("vi-VN", {
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }) : ""}
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="datetime-local"
                      required
                      value={assignmentDueDate}
                      onChange={(e) => setAssignmentDueDate(e.target.value)}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as any).showPicker?.();
                        } catch {}
                      }}
                      style={{ colorScheme: "dark" }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer pr-10 font-mono hover:border-slate-500 transition"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        try {
                          input?.showPicker?.();
                        } catch {}
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F5D4] cursor-pointer"
                      title="Mở lịch chọn ngày giờ"
                    >
                      <Calendar className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                    <span className="text-slate-400 text-[10px] mr-0.5">Gợi ý nhanh:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 3 * 86400 * 1000);
                        d.setHours(23, 59, 0, 0);
                        setAssignmentDueDate(getLocalDateTimeString(d));
                      }}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                    >
                      +3 Ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 7 * 86400 * 1000);
                        d.setHours(23, 59, 0, 0);
                        setAssignmentDueDate(getLocalDateTimeString(d));
                      }}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                    >
                      +7 Ngày (1 tuần)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 14 * 86400 * 1000);
                        d.setHours(23, 59, 0, 0);
                        setAssignmentDueDate(getLocalDateTimeString(d));
                      }}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                    >
                      +14 Ngày (2 tuần)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(Date.now() + 30 * 86400 * 1000);
                        d.setHours(23, 59, 0, 0);
                        setAssignmentDueDate(getLocalDateTimeString(d));
                      }}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                    >
                      +1 Tháng
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Hướng dẫn làm bài</label>
                  <textarea
                    rows={3}
                    value={assignmentInstructions}
                    onChange={(e) => setAssignmentInstructions(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                </div>

                {/* Cấu hình số lần làm bài */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-xs font-bold text-slate-200">Số lần làm bài cho phép *</label>
                    <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                      {assignmentMaxAttempts === 1
                        ? "1 lần duy nhất"
                        : assignmentMaxAttempts === 0
                        ? "Không giới hạn"
                        : `Tối đa ${assignmentMaxAttempts} lần`}
                    </span>
                  </div>
                  <select
                    value={assignmentMaxAttempts}
                    onChange={(e) => setAssignmentMaxAttempts(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
                  >
                    <option value={1}>1 lần duy nhất (Thi chính thức — Khóa làm lại)</option>
                    <option value={2}>2 lần (Được làm lại 1 lần để cải thiện điểm)</option>
                    <option value={3}>3 lần (Tối đa 3 lượt thi)</option>
                    <option value={0}>Không giới hạn (Luyện tập tự do)</option>
                  </select>
                  <p className="text-[11px] text-slate-400">
                    ⚡ Hệ thống tự động lấy điểm của <strong>lần làm cao nhất</strong> vào Sổ điểm lớp.
                  </p>
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowLate}
                      onChange={(e) => setAllowLate(e.target.checked)}
                      className="rounded border-slate-700"
                    />
                    <span>Cho phép nộp bài sau hạn chót (có đánh dấu nộp muộn)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAnswer}
                      onChange={(e) => setShowAnswer(e.target.checked)}
                      className="rounded border-slate-700"
                    />
                    <span>Hiển thị đáp án &amp; giải thích chi tiết ngay sau khi nộp</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={assigningExam}
                  className="w-full py-2.5 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                >
                  {assigningExam ? "Đang giao bài..." : "Giao Đề Kiểm Tra Cho Lớp"}
                </button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                {detailData.assignments?.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                    Chưa có bài kiểm tra nào được giao cho lớp.
                  </div>
                ) : (
                  detailData.assignments?.map((asg: any) => (
                    <div
                      key={asg.id}
                      className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                              {asg.exam?.code}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {asg.exam?.questionCount} câu • {asg.exam?.durationMinutes} phút
                            </span>
                            {asg.maxAttempts === 1 ? (
                              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                                1 lần duy nhất
                              </span>
                            ) : asg.maxAttempts === 0 ? (
                              <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                                Làm lại tự do
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                                Tối đa {asg.maxAttempts} lượt thi
                              </span>
                            )}
                          </div>
                          <h5 className="text-sm font-bold text-white">{asg.title}</h5>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(asg.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Xóa bài tập đã giao"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-300">{asg.instructions}</p>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
                        <div className="flex items-center gap-4 text-slate-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#00F5D4]" />
                            Hạn nộp:{" "}
                            <strong className="text-slate-200">
                              {new Date(asg.dueDate).toLocaleString("vi-VN")}
                            </strong>
                          </span>
                          <span>
                            Đã làm:{" "}
                            <strong className="text-[#00F5D4]">
                              {asg.submittedStudentsCount}/{asg.totalStudentsCount}
                            </strong>{" "}
                            học sinh
                          </span>
                        </div>

                        <Link
                          href={`/student/exam/${asg.examId}`}
                          className="text-xs font-bold text-[#00F5D4] hover:underline flex items-center gap-1"
                        >
                          <span>Xem đề thi</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3. SUB-TAB: DUYỆT & QUẢN LÝ HỌC SINH TRONG LỚP */}
          {subTab === "MEMBERS" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                <form
                  onSubmit={handleAddStudentByEmail}
                  className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full sm:w-auto"
                >
                  <input
                    type="email"
                    value={addStudentEmail}
                    onChange={(e) => setAddStudentEmail(e.target.value)}
                    placeholder="Thêm học sinh bằng địa chỉ @gmail.com..."
                    className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addingStudent}
                    className="h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>Thêm Học Sinh</span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenCsvModal}
                    className="h-10 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-[#00F5D4]/40 text-[#00F5D4] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Nhập danh sách CSV</span>
                  </button>

                  {detailData.gradebook?.pendingMembersCount > 0 && (
                    <button
                      type="button"
                      onClick={handleApproveAllPending}
                      className="h-10 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>Duyệt Tất Cả ({detailData.gradebook.pendingMembersCount} học sinh chờ)</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-3 px-4 whitespace-nowrap">Họ và Tên Học Sinh</th>
                      <th className="py-3 px-4 whitespace-nowrap">Tài Khoản Gmail</th>
                      <th className="py-3 px-4 whitespace-nowrap">Khối / Bộ Sách</th>
                      <th className="py-3 px-4 whitespace-nowrap">Trạng Thái</th>
                      <th className="py-3 px-4 whitespace-nowrap">Tiến Độ Bài Tập</th>
                      <th className="py-3 px-4 whitespace-nowrap">Điểm TB Lớp</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                    {!detailData.members || detailData.members.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 px-4 text-center text-slate-400">
                          Chưa có học sinh nào trong lớp học này. Hãy chia sẻ mã lớp hoặc thêm học sinh bằng Gmail.
                        </td>
                      </tr>
                    ) : detailData.members.map((m: any) => (
                      <tr key={m.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-bold text-white whitespace-nowrap">{m.student.fullName}</td>
                        <td className="py-3 px-4 text-slate-300 font-mono whitespace-nowrap">{m.student.email}</td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                          Lớp {m.student.grade} • {m.student.textbookSeries}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {m.status === "APPROVED" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-3 h-3 shrink-0" /> Chính thức
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold whitespace-nowrap">
                              <Clock className="w-3 h-3 shrink-0" /> Chờ giáo viên duyệt
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                          {m.stats
                            ? `${m.stats.completedAssignments}/${m.stats.totalAssignments} bài (${m.stats.completionRate}%)`
                            : "0 bài"}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#00F5D4] whitespace-nowrap">
                          {m.stats ? `${m.stats.averageScore.toFixed(2)} đ` : "—"}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {m.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => handleApproveMember(m.id)}
                                className="px-3 py-1 rounded-lg bg-[#00F5D4] text-slate-950 font-bold text-[11px] hover:brightness-110 cursor-pointer whitespace-nowrap"
                              >
                                Duyệt vào lớp
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id, m.student.fullName)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Xóa khỏi lớp
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. SUB-TAB: BẢNG ĐIỂM CHI TIẾT & XẾP HẠNG CẢ LỚP */}
          {subTab === "GRADEBOOK" && detailData.gradebook && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Sĩ số lớp học</div>
                  <div className="text-xl font-black text-white mt-1">
                    {detailData.gradebook.approvedMembersCount} chính thức
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Điểm trung bình lớp</div>
                  <div className="text-xl font-black text-[#00F5D4] mt-1">
                    {detailData.gradebook.classAverageScore.toFixed(2)} / 10
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Điểm TB cao nhất</div>
                  <div className="text-xl font-black text-amber-400 mt-1">
                    {detailData.gradebook.highestStudentAverage.toFixed(2)} / 10
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Tỷ lệ hoàn thành bài giao</div>
                  <div className="text-xl font-black text-purple-300 mt-1">
                    {detailData.gradebook.overallCompletionRate}%
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-3 px-4 whitespace-nowrap">Hạng</th>
                      <th className="py-3 px-4 whitespace-nowrap">Học Sinh</th>
                      {detailData.gradebook.assignments.map((a: any, idx: number) => (
                        <th key={a.id} className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-200">Đề {idx + 1}: {a.examCode}</div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[160px]">{a.title}</div>
                        </th>
                      ))}
                      <th className="py-3 px-4 whitespace-nowrap">Hoàn Thành</th>
                      <th className="py-3 px-4 whitespace-nowrap">Điểm TB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                    {!detailData.gradebook.students || detailData.gradebook.students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4 + (detailData.gradebook.assignments?.length || 0)}
                          className="py-8 px-4 text-center text-slate-400"
                        >
                          Chưa có dữ liệu điểm số của học sinh trong lớp này.
                        </td>
                      </tr>
                    ) : detailData.gradebook.students.map((st: any) => (
                      <tr key={st.studentId} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-black text-amber-400 whitespace-nowrap">#{st.rank}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-white">{st.fullName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                        </td>
                        {st.assignmentGrades.map((ag: any) => (
                          <td key={ag.assignmentId} className="py-3 px-4 whitespace-nowrap">
                            {ag.submitted ? (
                              <div>
                                <span className="font-black text-[#00F5D4] text-sm whitespace-nowrap">
                                  {ag.totalScore?.toFixed(2)} đ
                                </span>
                                <span className="block text-[10px] text-slate-400 whitespace-nowrap">
                                  P1: {ag.part1Score} | P2: {ag.part2Score} | P3: {ag.part3Score}
                                </span>
                                {ag.isLate && (
                                  <span className="text-[10px] text-amber-400 font-semibold whitespace-nowrap">
                                    (Nộp muộn)
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-500 italic whitespace-nowrap">Chưa nộp</span>
                            )}
                          </td>
                        ))}
                        <td className="py-3 px-4 text-slate-300 font-semibold whitespace-nowrap">
                          {st.completedAssignments}/{st.totalAssignments} ({st.completionRate}%)
                        </td>
                        <td className="py-3 px-4 font-black text-base text-white whitespace-nowrap">
                          {st.averageScore.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL NHẬP DANH SÁCH HỌC SINH HÀNG LOẠT TỪ CSV */}
      {showCsvImportModal && selectedClassroomId && detailData?.classroom && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="csv-roster-import-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0A0F1D] border border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <h3
                  id="csv-roster-import-title"
                  className="text-base font-black text-white flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-5 h-5 text-[#00F5D4] shrink-0" />
                  <span>Nhập danh sách CSV — {detailData.classroom.name}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Khởi tạo và duyệt tối đa 200 học sinh/lần vào lớp mã{" "}
                  <span className="font-mono font-bold text-[#00F5D4]">
                    {detailData.classroom.classCode}
                  </span>
                  . Tự động nhận diện dấu phẩy (,) hoặc chấm phẩy (;) từ Excel.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseCsvModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Đóng cửa sổ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCsvImport} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSampleRosterCsv}
                    className="h-9 px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Download className="w-3.5 h-3.5 text-[#00F5D4]" />
                    <span>Tải file CSV mẫu</span>
                  </button>

                  <label className="h-9 px-3.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn file .csv / .txt</span>
                    <input
                      type="file"
                      accept=".csv,.txt,text/csv,text/plain"
                      onChange={handleCsvFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {csvFileName && (
                  <span className="text-[11px] font-mono text-emerald-300 truncate max-w-[220px]">
                    Đã nạp: {csvFileName}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Nội dung CSV (có thể dán trực tiếp từ Excel hoặc chỉnh sửa trước khi nhập)
                </label>
                <textarea
                  rows={7}
                  value={csvInputText}
                  onChange={(e) => setCsvInputText(e.target.value)}
                  placeholder={
                    "fullName,email,school,phoneNumber,password\nNguyễn Minh Khôi,khoi.nguyen12a1@gmail.com,THPT Chu Văn An,0912345678,\nTrần Bảo Trâm,tram.tnb@thpt-chuyen.edu.vn,THPT Chuyên,,"
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-[#00F5D4] focus:outline-none leading-relaxed"
                />
                <p className="text-[11px] text-slate-400">
                  Cột bắt buộc: <code className="text-slate-200">fullName</code> (hoặc{" "}
                  <code className="text-slate-200">ho_ten</code>) và{" "}
                  <code className="text-slate-200">email</code> (hỗ trợ cả{" "}
                  <code className="text-slate-200">@gmail.com</code> và email trường{" "}
                  <code className="text-slate-200">.edu.vn</code>). Để trống cột{" "}
                  <code className="text-slate-200">password</code> để hệ thống tự sinh mật khẩu tạm{" "}
                  <code className="text-slate-200">Chem@...</code>.
                </p>
              </div>

              {csvImportError && (
                <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{csvImportError}</span>
                </div>
              )}

              {csvImportResult && (
                <div className="space-y-4 p-4 rounded-2xl bg-slate-900/95 border border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
                    <span>
                      Kết quả xử lý ({csvImportResult.summary.totalRows} dòng dữ liệu):
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Tạo tài khoản mới</div>
                      <div className="text-lg font-black text-[#00F5D4] mt-0.5">
                        {csvImportResult.summary.createdCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Ghép HS đã có TK</div>
                      <div className="text-lg font-black text-emerald-400 mt-0.5">
                        {csvImportResult.summary.linkedCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Bỏ qua (GV / trùng)</div>
                      <div className="text-lg font-black text-amber-300 mt-0.5">
                        {csvImportResult.summary.skippedCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Lỗi định dạng</div>
                      <div className="text-lg font-black text-rose-400 mt-0.5">
                        {csvImportResult.summary.errorCount}
                      </div>
                    </div>
                  </div>

                  {csvImportResult.credentials.length > 0 && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 max-w-md">
                          <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>Lưu ngay mật khẩu tạm thời (chỉ hiển thị 1 lần duy nhất)</span>
                          </div>
                          <p className="text-[11px] text-amber-100/80 leading-relaxed">
                            Hệ thống đã băm mật khẩu một chiều (bcrypt). Vui lòng tải file CSV mật
                            khẩu tạm dưới đây để phát cho học sinh đăng nhập và đổi mật khẩu.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleDownloadTempCredentialsCsv}
                          className="h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:brightness-110 transition cursor-pointer shrink-0"
                        >
                          <Download className="w-4 h-4 shrink-0" />
                          <span>Tải danh sách mật khẩu tạm (.csv)</span>
                        </button>
                      </div>

                      <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-2 px-3">Họ và Tên</th>
                              <th className="py-2 px-3">Email</th>
                              <th className="py-2 px-3">Mật khẩu tạm</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {csvImportResult.credentials.map((cred) => (
                              <tr key={cred.email}>
                                <td className="py-2 px-3 text-white font-semibold">
                                  {cred.fullName}
                                </td>
                                <td className="py-2 px-3 text-slate-300 font-mono">{cred.email}</td>
                                <td className="py-2 px-3 text-[#00F5D4] font-mono font-bold">
                                  {cred.tempPassword}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {(csvImportResult.skipped.length > 0 || csvImportResult.errors.length > 0) && (
                    <div className="max-h-36 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-[11px]">
                      {csvImportResult.skipped.map((item, idx) => (
                        <div key={`skip-${idx}`} className="text-amber-300">
                          • Dòng {item.rowNumber} ({item.email || item.fullName}): Bỏ qua —{" "}
                          {item.reason}
                        </div>
                      ))}
                      {csvImportResult.errors.map((item, idx) => (
                        <div key={`err-${idx}`} className="text-rose-300">
                          • Dòng {item.rowNumber} ({item.email || item.fullName || "trống"}): Lỗi —{" "}
                          {item.reason}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseCsvModal}
                  className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer transition"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={importingCsv || !csvInputText.trim()}
                  className="h-10 px-5 rounded-xl bg-[#00F5D4] text-slate-950 text-xs font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {importingCsv ? "Đang nhập danh sách..." : "Thực Hiện Nhập CSV"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
