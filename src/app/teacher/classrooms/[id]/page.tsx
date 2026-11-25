"use client";

import React, { use, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  TrendingDown,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Camera,
  CameraOff,
  Video,
  Shield,
  ShieldAlert,
  Eye,
  AlertOctagon,
  MessageSquare,
  Radio,
  Maximize2,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

export default function TeacherClassroomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [detailData, setDetailData] = useState<any | null>(null);
  const [availableExams, setAvailableExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "STREAM" | "ASSIGNMENTS" | "MEMBERS" | "GRADEBOOK" | "PROCTOR"
  >("STREAM");

  const [copiedCode, setCopiedCode] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Classroom AI Advisor State
  interface ClassroomAiActionChip {
    label: string;
    href: string;
    type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
  }
  interface ClassroomAiMessage {
    id: string;
    sender: "user" | "ai" | string;
    content: string;
    actions?: ClassroomAiActionChip[];
    toolsUsed?: string[];
  }
  const [classroomAiOpen, setClassroomAiOpen] = useState(true);
  const [classroomAiConversationId, setClassroomAiConversationId] = useState<string | null>(null);
  const [classroomAiMessages, setClassroomAiMessages] = useState<ClassroomAiMessage[]>([]);
  const [classroomAiInput, setClassroomAiInput] = useState("");
  const [classroomAiLoading, setClassroomAiLoading] = useState(false);
  const [classroomAiHistoryLoading, setClassroomAiHistoryLoading] = useState(false);
  const [classroomAiError, setClassroomAiError] = useState<string | null>(null);

  const CLASSROOM_AI_QUICK_PROMPTS = [
    "Phân tích phổ điểm & lỗ hổng của lớp này",
    "Nháp thông báo nhắc nhở học sinh chưa làm bài / điểm thấp",
  ];

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setClassroomAiHistoryLoading(true);
    (async () => {
      try {
        const res = await fetch(
          `/api/teacher/ai-assistant?contextType=classroom&contextId=${encodeURIComponent(id)}`
        );
        const json = await res.json();
        if (cancelled || !json?.ok) return;

        const matched =
          json.conversation?.contextType === "classroom" && json.conversation?.contextId === id
            ? json.conversation
            : Array.isArray(json.conversations)
            ? json.conversations.find(
                (c: any) => c.contextType === "classroom" && c.contextId === id
              )
            : null;

        if (matched?.id) {
          if (matched.id === json.conversation?.id && Array.isArray(json.messages)) {
            setClassroomAiConversationId(matched.id);
            setClassroomAiMessages(json.messages);
          } else {
            const detailRes = await fetch(
              `/api/teacher/ai-assistant?conversationId=${encodeURIComponent(matched.id)}`
            );
            const detailJson = await detailRes.json();
            if (!cancelled && detailJson?.ok) {
              setClassroomAiConversationId(matched.id);
              setClassroomAiMessages(Array.isArray(detailJson.messages) ? detailJson.messages : []);
            }
          }
        }
      } catch {
        // Bỏ qua lỗi nạp lịch sử nền
      } finally {
        if (!cancelled) setClassroomAiHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSendClassroomAi = async (promptText?: string) => {
    const text = (promptText ?? classroomAiInput).trim();
    if (!text || classroomAiLoading) return;

    setClassroomAiOpen(true);
    setClassroomAiError(null);
    if (!promptText) setClassroomAiInput("");

    const optimisticId = `tmp-cls-user-${Date.now()}`;
    setClassroomAiMessages((prev) => [
      ...prev,
      { id: optimisticId, sender: "user", content: text },
    ]);
    setClassroomAiLoading(true);

    try {
      const res = await fetch("/api/teacher/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: classroomAiConversationId,
          message: text,
          pageContext: {
            route: `/teacher/classrooms/${id}`,
            entityType: "classroom",
            entityId: id,
            title: detailData?.classroom?.name,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setClassroomAiError(json?.error || "Không thể kết nối AI Cố Vấn Lớp Học.");
        return;
      }

      if (json.conversationId) {
        setClassroomAiConversationId(json.conversationId);
      }
      setClassroomAiMessages((prev) => [
        ...prev,
        {
          id: `cls-ai-${Date.now()}`,
          sender: "ai",
          content: json.replyText || "",
          actions: Array.isArray(json.actions) ? json.actions : [],
          toolsUsed: Array.isArray(json.toolsUsed) ? json.toolsUsed : [],
        },
      ]);
    } catch {
      setClassroomAiError("Lỗi mạng khi gọi AI Cố Vấn Lớp Học.");
    } finally {
      setClassroomAiLoading(false);
    }
  };

  // Live Proctor Surveillance State
  const [proctorSessions, setProctorSessions] = useState<any[]>([]);
  const [proctorLoading, setProctorLoading] = useState(false);
  const [autoRefreshProctor, setAutoRefreshProctor] = useState(true);
  const [selectedSessionForDetail, setSelectedSessionForDetail] = useState<any | null>(null);
  const [warningModalSession, setWarningModalSession] = useState<any | null>(null);
  const [customWarningMessage, setCustomWarningMessage] = useState("");
  const [sendingWarning, setSendingWarning] = useState(false);
  const [disqualifying, setDisqualifying] = useState(false);

  // Khử trùng lặp phiên theo từng học sinh (đảm bảo 1 học sinh = đúng 1 thẻ camera)
  const uniqueProctorSessions = useMemo(() => {
    const map = new Map<string, any>();
    for (const s of proctorSessions) {
      if (!map.has(s.studentId)) {
        map.set(s.studentId, s);
      }
    }
    return Array.from(map.values());
  }, [proctorSessions]);

  // Bộ lọc hiển thị: Chỉ học sinh đang thi (ACTIVE) hoặc tất cả
  const [proctorFilter, setProctorFilter] = useState<"ACTIVE" | "ALL">("ACTIVE");

  const activeProctorSessions = useMemo(() => {
    return uniqueProctorSessions.filter((s) => s.status === "ACTIVE");
  }, [uniqueProctorSessions]);

  const displayedProctorSessions = useMemo(() => {
    return proctorFilter === "ACTIVE" ? activeProctorSessions : uniqueProctorSessions;
  }, [proctorFilter, activeProctorSessions, uniqueProctorSessions]);

  // Announcement Form State
  const [announcementContent, setAnnouncementContent] = useState("");
  const [announcementAttachment, setAnnouncementAttachment] = useState("");
  const [postingAnn, setPostingAnn] = useState(false);

  // Assign Exam Form State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [assignTitle, setAssignTitle] = useState("");
  const [assignInstructions, setAssignInstructions] = useState(
    "Các em làm bài nghiêm túc theo cấu trúc chuẩn THPT 2025. Chú ý các câu hỏi Đúng/Sai chùm 4 mệnh đề ở Phần II."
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

  const [assignDueDate, setAssignDueDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400 * 1000);
    d.setHours(23, 59, 0, 0);
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [allowLate, setAllowLate] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);
  const [assignMaxAttempts, setAssignMaxAttempts] = useState<number>(1);
  const [assignGradingMethod, setAssignGradingMethod] = useState<"HIGHEST" | "LATEST">("HIGHEST");
  const [assigning, setAssigning] = useState(false);

  // Edit Due Date Modal State
  const [editDueDateModalAssignment, setEditDueDateModalAssignment] = useState<any | null>(null);
  const [newDueDate, setNewDueDate] = useState<string>("");
  const [editMaxAttempts, setEditMaxAttempts] = useState<number>(1);
  const [editGradingMethod, setEditGradingMethod] = useState<"HIGHEST" | "LATEST">("HIGHEST");
  const [savingDueDate, setSavingDueDate] = useState<boolean>(false);

  // Add Student State
  const [studentEmail, setStudentEmail] = useState("");
  const [addingStudent, setAddingStudent] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const fetchClassroom = async () => {
    setLoading(true);
    try {
      const [resDetail, resClassrooms] = await Promise.all([
        fetch(`/api/classrooms/${id}`, { cache: "no-store" }),
        fetch("/api/classrooms", { cache: "no-store" }),
      ]);
      const jsonDetail = await resDetail.json();
      const jsonClassrooms = await resClassrooms.json();

      if (jsonDetail.ok) {
        setDetailData(jsonDetail);
      }
      if (jsonClassrooms.ok && jsonClassrooms.availableExams) {
        setAvailableExams(jsonClassrooms.availableExams);
        if (jsonClassrooms.availableExams.length > 0 && !selectedExamId) {
          setSelectedExamId(jsonClassrooms.availableExams[0].id);
          setAssignTitle(jsonClassrooms.availableExams[0].title);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchProctorSessions = async (showSpinner = false) => {
    if (showSpinner) setProctorLoading(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/proctoring`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setProctorSessions(json.sessions || []);
        if (showSpinner) {
          showToast("Đã đồng bộ dữ liệu phòng thi trực tiếp!");
        }
      }
    } catch (e) {
      console.error("Lỗi tải thông tin phòng giám sát:", e);
    } finally {
      if (showSpinner) setProctorLoading(false);
    }
  };

  const handleClearProctorSessions = async () => {
    if (!confirm("Thầy/Cô có chắc chắn muốn dọn dẹp và xóa các camera/phiên giám sát cũ của lớp này không?")) return;
    setProctorLoading(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/proctoring`, { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        setProctorSessions([]);
        showToast("Đã dọn dẹp sạch danh sách phòng giám sát!");
      } else {
        alert("Lỗi: " + (json.error || "Không thể dọn dẹp"));
      }
    } catch (e: any) {
      alert("Lỗi kết nối: " + e.message);
    } finally {
      setProctorLoading(false);
    }
  };

  useEffect(() => {
    fetchClassroom();
    fetchProctorSessions();
  }, [id]);

  // Periodic poll for proctoring sessions when tab is PROCTOR and autoRefresh is true
  useEffect(() => {
    if (activeTab !== "PROCTOR" || !autoRefreshProctor) return;
    const interval = setInterval(() => {
      fetchProctorSessions();
    }, 5000);
    return () => clearInterval(interval);
  }, [id, activeTab, autoRefreshProctor]);

  const handleSendWarning = async (sessionId: string, message: string) => {
    setSendingWarning(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/proctoring`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          action: "WARNING",
          message: message.trim() || "Thầy cô đang quan sát! Đề nghị em tập trung làm bài, không chuyển tab hay nhìn ra ngoài.",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast("Đã gửi cảnh báo trực tiếp lên màn hình học sinh!");
        setWarningModalSession(null);
        setCustomWarningMessage("");
        fetchProctorSessions();
      } else {
        alert(json.error || "Không thể gửi cảnh báo.");
      }
    } finally {
      setSendingWarning(false);
    }
  };

  const handleForceSubmit = async (sessionId: string, studentName: string) => {
    if (!confirm(`XÁC NHẬN: Bạn có chắc chắn muốn ĐÌNH CHỈ THI và ép nộp bài ngay lập tức đối với học sinh "${studentName}"?`)) return;
    setDisqualifying(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/proctoring`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          action: "FORCE_SUBMIT",
          message: "Giáo viên đã đình chỉ bài thi của bạn do vi phạm nội quy giám sát thi trực tuyến.",
        }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(`Đã đình chỉ bài làm của học sinh ${studentName}.`);
        fetchProctorSessions();
      } else {
        alert(json.error || "Không thể đình chỉ.");
      }
    } finally {
      setDisqualifying(false);
    }
  };

  const handleCopyCode = () => {
    if (!detailData?.classroom?.classCode) return;
    navigator.clipboard.writeText(detailData.classroom.classCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementContent.trim()) return;
    setPostingAnn(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/announcements`, {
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
        showToast("Đã đăng thông báo thành công lên bảng tin lớp.");
        fetchClassroom();
      } else {
        alert(json.error || "Không thể đăng thông báo.");
      }
    } finally {
      setPostingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    if (!confirm("Xóa thông báo này khỏi bảng tin?")) return;
    try {
      const res = await fetch(
        `/api/classrooms/${id}/announcements?announcementId=${annId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.ok) {
        showToast("Đã xóa thông báo.");
        fetchClassroom();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssignExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;
    setAssigning(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: selectedExamId,
          title: assignTitle.trim(),
          instructions: assignInstructions.trim(),
          dueDate: new Date(assignDueDate).toISOString(),
          allowLateSubmission: allowLate,
          showAnswerAfterSubmit: showAnswers,
          maxAttempts: Number(assignMaxAttempts),
          gradingMethod: assignGradingMethod,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setShowAssignModal(false);
        showToast(json.message || "Đã giao đề kiểm tra cho lớp.");
        fetchClassroom();
      } else {
        alert(json.error || "Không thể giao đề thi.");
      }
    } finally {
      setAssigning(false);
    }
  };

  const handleDeleteAssignment = async (asgId: string) => {
    if (!confirm("Xác nhận thu hồi đề kiểm tra này khỏi lớp?")) return;
    try {
      const res = await fetch(
        `/api/classrooms/${id}/assignments?assignmentId=${asgId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (json.ok) {
        showToast("Đã xóa bài kiểm tra.");
        fetchClassroom();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateDueDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDueDateModalAssignment || !newDueDate) return;
    setSavingDueDate(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/assignments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: editDueDateModalAssignment.id,
          dueDate: new Date(newDueDate).toISOString(),
          maxAttempts: Number(editMaxAttempts),
          gradingMethod: editGradingMethod,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast("Đã cập nhật hạn nộp bài kiểm tra thành công!");
        setEditDueDateModalAssignment(null);
        fetchClassroom();
      } else {
        alert(json.error || "Không thể cập nhật hạn nộp.");
      }
    } catch {
      alert("Lỗi kết nối khi cập nhật hạn nộp.");
    } finally {
      setSavingDueDate(false);
    }
  };

  const handleApproveStudent = async (memberId: string) => {
    try {
      const res = await fetch(`/api/classrooms/${id}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, status: "APPROVED" }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã duyệt học sinh vào lớp.");
        fetchClassroom();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApproveAll = async () => {
    try {
      const res = await fetch(`/api/classrooms/${id}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_ALL" }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã duyệt toàn bộ học sinh chờ duyệt.");
        fetchClassroom();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveMember = async (memberId: string, studentName: string) => {
    if (!confirm(`Xác nhận xóa học sinh "${studentName}" khỏi lớp học này?`)) return;
    try {
      const res = await fetch(`/api/classrooms/${id}/members?memberId=${memberId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.ok) {
        showToast(json.message || "Đã xóa học sinh khỏi lớp.");
        fetchClassroom();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setAddingStudent(true);
    try {
      const res = await fetch(`/api/classrooms/${id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: studentEmail.trim() }),
      });
      const json = await res.json();
      if (json.ok) {
        setStudentEmail("");
        showToast(json.message || "Đã thêm học sinh vào lớp.");
        fetchClassroom();
      } else {
        alert(json.error || "Không tìm thấy học sinh với email này.");
      }
    } finally {
      setAddingStudent(false);
    }
  };

  const handleDownloadCsv = () => {
    window.open(`/api/classrooms/${id}/gradebook?format=csv`, "_blank");
  };

  if (loading && !detailData) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-400 text-sm">
        <div className="w-10 h-10 border-2 border-[#00F5D4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang tải thông tin lớp học trực tuyến...
      </main>
    );
  }

  const cls = detailData?.classroom;
  const gradebook = detailData?.gradebook;
  const misconceptions = detailData?.misconceptions || [];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6 overflow-x-hidden">
      {/* Toast */}
      {toastMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00F5D4]" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-slate-400 hover:text-white text-xs"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/teacher/classrooms"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Danh Sách Lớp Học Của Tôi</span>
        </Link>
      </div>

      {/* CLASSROOM HERO BANNER */}
      {cls && (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold flex items-center gap-1.5">
                  MÃ LỚP: {cls.classCode}
                </span>
                <span className="text-xs text-purple-300 font-semibold">
                  Khối {cls.grade} • Bộ sách {cls.textbookSeries}
                </span>
                <span className="text-xs text-slate-400">
                  Phụ trách: {cls.teacher?.fullName}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{cls.name}</h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {cls.description || "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
              </p>
            </div>

            {/* Actions: Copy Code & Export CSV */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#00F5D4]/50 text-[#00F5D4] text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer transition"
                title="Sao chép mã lớp 6 ký tự để gửi cho học sinh"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? "Đã sao chép mã!" : `Sao chép mã lớp: ${cls.classCode}`}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Download className="w-4 h-4" />
                <span>Xuất Bảng Điểm CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("GRADEBOOK");
                  setClassroomAiOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00F5D4]/20 to-purple-500/20 hover:from-[#00F5D4]/30 hover:to-purple-500/30 border border-[#00F5D4]/50 text-[#00F5D4] text-xs font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>AI Cố Vấn Lớp Học</span>
              </button>
            </div>
          </div>

          {/* Quick Classroom KPI Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Sĩ số chính thức</span>
              <strong className="text-xl font-black text-white">
                {gradebook?.approvedMembersCount || 0} học sinh
              </strong>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Chờ phê duyệt</span>
              <strong className="text-xl font-black text-amber-400">
                {gradebook?.pendingMembersCount || 0} yêu cầu
              </strong>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Điểm trung bình lớp</span>
              <strong className="text-xl font-black text-[#00F5D4]">
                {gradebook?.classAverageScore?.toFixed(2) || "0.00"} / 10
              </strong>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
              <span className="text-[11px] text-slate-400 block">Tỷ lệ nộp bài tập</span>
              <strong className="text-xl font-black text-purple-300">
                {gradebook?.overallCompletionRate || 0}%
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* 4 MAIN TABS */}
      <section className="space-y-6 min-w-0">
        <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap border-b border-slate-800/90 pb-3 scrollbar-none w-full max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("STREAM")}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "STREAM"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>1. Bảng Tin &amp; Học Liệu ({detailData?.announcements?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ASSIGNMENTS")}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "ASSIGNMENTS"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <FileCheck2 className="w-4 h-4 shrink-0" />
            <span>2. Bài Tập &amp; Kiểm Tra ({detailData?.assignments?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("MEMBERS")}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "MEMBERS"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>3. Thành Viên Lớp ({detailData?.members?.length || 0})</span>
            {gradebook?.pendingMembersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                {gradebook.pendingMembersCount} chờ
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("GRADEBOOK")}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "GRADEBOOK"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>4. Bảng Điểm &amp; Phân Tích Lỗ Hổng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("PROCTOR")}
            className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === "PROCTOR"
                ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            <Video className="w-4 h-4 shrink-0 text-rose-400" />
            <span>5. Giám Sát Thi Trực Tiếp &amp; Camera</span>
            {activeProctorSessions.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
                {activeProctorSessions.length} đang thi
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: BẢNG TIN & HỌC LIỆU */}
        {activeTab === "STREAM" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150 min-w-0">
            {/* Form đăng tin */}
            <form
              onSubmit={handlePostAnnouncement}
              className="lg:col-span-1 min-w-0 p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 h-fit"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-[#00F5D4]" />
                Đăng Thông Báo / Tài Liệu Mới
              </h3>

              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300 font-semibold">
                  Nội dung thông báo (hỗ trợ công thức Hóa học KaTeX) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={announcementContent}
                  onChange={(e) => setAnnouncementContent(e.target.value)}
                  placeholder="Ví dụ: Ôn kỹ phản ứng xà phòng hóa Tristearin: $\ce{(C17H35COO)3C3H5 + 3NaOH -> 3C17H35COONa + C3H5(OH)3}$"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300 font-semibold">
                  Đính kèm liên kết học liệu / Thí nghiệm ảo
                </label>
                <input
                  type="text"
                  value={announcementAttachment}
                  onChange={(e) => setAnnouncementAttachment(e.target.value)}
                  placeholder="VD: /student/virtual-lab hoặc /student/reaction-chains"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={postingAnn}
                className="w-full h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
              >
                {postingAnn ? "Đang gửi..." : "Đăng Lên Bảng Tin Lớp"}
              </button>
            </form>

            {/* Danh sách thông báo */}
            <div className="lg:col-span-2 min-w-0 space-y-4">
              {detailData?.announcements?.length === 0 ? (
                <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                  Chưa có thông báo nào trên bảng tin lớp học này.
                </div>
              ) : (
                detailData?.announcements?.map((ann: any) => (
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
                        title="Xóa thông báo này"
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
                          <span>Mở Tài Liệu / Thí Nghiệm Đính Kèm</span>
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

        {/* TAB 2: BÀI TẬP & KIỂM TRA */}
        {activeTab === "ASSIGNMENTS" && (
          <div className="space-y-4 animate-in fade-in duration-150 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 shrink-0 text-[#00F5D4]" />
                Các Bài Kiểm Tra &amp; Đề Thi Đã Giao ({detailData?.assignments?.length || 0})
              </h3>

              <button
                type="button"
                onClick={() => setShowAssignModal(true)}
                className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:brightness-110 cursor-pointer shadow-md shadow-[#00F5D4]/20 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Giao Đề Kiểm Tra Mới</span>
              </button>
            </div>

            {detailData?.assignments?.length === 0 ? (
              <div className="p-10 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
                Lớp học chưa được giao bài kiểm tra nào. Bấm &quot;Giao Đề Kiểm Tra Mới&quot; để chọn đề từ ngân hàng.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {detailData?.assignments?.map((asg: any) => (
                  <div
                    key={asg.id}
                    className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                            {asg.exam?.code}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {asg.exam?.questionCount} câu • {asg.exam?.durationMinutes} phút
                          </span>
                          {asg.maxAttempts === 1 ? (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                              Chỉ làm 1 lần duy nhất
                            </span>
                          ) : asg.maxAttempts === 0 ? (
                            <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                              Làm lại tự do ({asg.gradingMethod === "LATEST" ? "Lấy điểm lần cuối" : "Lấy điểm cao nhất"})
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                              Tối đa {asg.maxAttempts} lượt thi ({asg.gradingMethod === "LATEST" ? "Lấy điểm lần cuối" : "Lấy điểm cao nhất"})
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-white">{asg.title}</h4>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteAssignment(asg.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                        title="Thu hồi bài tập đã giao"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-300">{asg.instructions}</p>

                    {/* Progress Bar & Submissions Count */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>Học sinh đã nộp bài:</span>
                        <strong className="text-white">
                          {asg.submittedStudentsCount} / {asg.totalStudentsCount} học sinh
                        </strong>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-400 to-[#00F5D4]"
                          style={{
                            width: `${
                              asg.totalStudentsCount > 0
                                ? Math.round(
                                    (asg.submittedStudentsCount / asg.totalStudentsCount) * 100
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                        <span>
                          Hạn chót:{" "}
                          <strong className="text-slate-200">
                            {new Date(asg.dueDate).toLocaleString("vi-VN")}
                          </strong>
                        </span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditDueDateModalAssignment(asg);
                            setNewDueDate(getLocalDateTimeString(new Date(asg.dueDate)));
                            setEditMaxAttempts(asg.maxAttempts ?? 1);
                            setEditGradingMethod(asg.gradingMethod === "LATEST" ? "LATEST" : "HIGHEST");
                          }}
                          className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#00F5D4] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer border border-[#00F5D4]/30 whitespace-nowrap"
                          title="Gia hạn hoặc đổi số lần làm bài"
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>Gia hạn / Thiết lập</span>
                        </button>

                        <Link
                          href={`/student/exam/${asg.examId}?classroomId=${detailData?.classroom?.id || id}`}
                          className="h-7 px-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 hover:text-white transition whitespace-nowrap"
                        >
                          <span>Xem đề</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: THÀNH VIÊN LỚP */}
        {activeTab === "MEMBERS" && (
          <div className="space-y-5 animate-in fade-in duration-150 min-w-0">
            {/* Top Bar thêm học sinh & duyệt tất cả */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 min-w-0">
              <form
                onSubmit={handleAddStudent}
                className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full sm:w-auto"
              >
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Thêm học sinh qua địa chỉ @gmail.com..."
                  className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={addingStudent}
                  className="h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{addingStudent ? "Đang thêm..." : "Thêm Vào Lớp"}</span>
                </button>
              </form>

              {gradebook?.pendingMembersCount > 0 && (
                <button
                  type="button"
                  onClick={handleApproveAll}
                  className="h-10 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer hover:brightness-110 shrink-0 whitespace-nowrap"
                >
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>Duyệt Tất Cả ({gradebook.pendingMembersCount} học sinh chờ)</span>
                </button>
              )}
            </div>

            {/* Table danh sách học sinh */}
            <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                    <th className="py-3 px-4 whitespace-nowrap">Họ và Tên Học Sinh</th>
                    <th className="py-3 px-4 whitespace-nowrap">Email Gmail</th>
                    <th className="py-3 px-4 whitespace-nowrap">Khối / Sách</th>
                    <th className="py-3 px-4 whitespace-nowrap">Trạng Thái</th>
                    <th className="py-3 px-4 whitespace-nowrap">Tiến Độ Làm Bài</th>
                    <th className="py-3 px-4 whitespace-nowrap">Điểm TB Lớp</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                  {!detailData?.members || detailData.members.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 px-4 text-center text-slate-400">
                        Chưa có học sinh nào trong lớp học này. Hãy chia sẻ mã lớp hoặc thêm học sinh bằng Gmail.
                      </td>
                    </tr>
                  ) : detailData.members.map((m: any) => (
                    <tr key={m.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-bold text-white whitespace-nowrap">{m.student.fullName}</td>
                      <td className="py-3.5 px-4 text-slate-300 font-mono whitespace-nowrap">{m.student.email}</td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                        Lớp {m.student.grade} • {m.student.textbookSeries}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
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
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                        {m.stats
                          ? `${m.stats.completedAssignments}/${m.stats.totalAssignments} đề (${m.stats.completionRate}%)`
                          : "0 đề"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#00F5D4] whitespace-nowrap">
                        {m.stats ? `${m.stats.averageScore.toFixed(2)} đ` : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {m.status === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleApproveStudent(m.id)}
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

        {/* TAB 4: BẢNG ĐIỂM & PHÂN TÍCH LỖ HỔNG CỦA LỚP */}
        {activeTab === "GRADEBOOK" && gradebook && (
          <div className="space-y-6 animate-in fade-in duration-150 min-w-0">
            {/* Top Gradebook Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Sĩ số hoàn thành</div>
                <div className="text-xl font-black text-white mt-1">
                  {gradebook.approvedMembersCount} học sinh
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Điểm trung bình lớp</div>
                <div className="text-xl font-black text-[#00F5D4] mt-1">
                  {gradebook.classAverageScore.toFixed(2)} / 10
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Điểm cao nhất lớp</div>
                <div className="text-xl font-black text-amber-400 mt-1">
                  {gradebook.highestStudentAverage.toFixed(2)} / 10
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Tỷ lệ nộp đề giao</div>
                <div className="text-xl font-black text-purple-300 mt-1">
                  {gradebook.overallCompletionRate}%
                </div>
              </div>
            </div>

            {/* AI CỐ VẤN LỚP HỌC PANEL */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-950/40 border border-[#00F5D4]/30 overflow-hidden shadow-lg shadow-cyan-950/20">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-slate-950/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4]">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      AI Cố Vấn Lớp Học
                      {cls?.name && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/30">
                          {cls.name}
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Phân tích phổ điểm, lỗ hổng học sinh & soạn thông báo nhắc nhở cho riêng lớp này
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {classroomAiMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setClassroomAiConversationId(null);
                        setClassroomAiMessages([]);
                        setClassroomAiError(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3 shrink-0" />
                      <span>Cuộc trò chuyện mới</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setClassroomAiOpen((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {classroomAiOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                        <span>Thu gọn</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        <span>Mở cố vấn</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {classroomAiOpen && (
                <div className="p-4 space-y-3">
                  {/* 2 quick prompts */}
                  <div className="flex flex-wrap gap-2">
                    {CLASSROOM_AI_QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={classroomAiLoading}
                        onClick={() => handleSendClassroomAi(q)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-[#00F5D4]/15 hover:border-[#00F5D4]/50 hover:text-[#00F5D4] border border-slate-700 text-xs text-slate-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 text-left"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                        <span>{q}</span>
                      </button>
                    ))}
                  </div>

                  {classroomAiHistoryLoading && classroomAiMessages.length === 0 && (
                    <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                      <span>Đang tải lịch sử cố vấn lớp học...</span>
                    </div>
                  )}

                  {classroomAiMessages.length > 0 && (
                    <div className="max-h-80 overflow-y-auto space-y-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80">
                      {classroomAiMessages.map((msg) => {
                        const isUser = msg.sender === "user";
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                          >
                            <div
                              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                                isUser
                                  ? "bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-cyan-100"
                                  : "bg-slate-900/95 border border-slate-800 text-slate-200"
                              }`}
                            >
                              {isUser ? (
                                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                              ) : (
                                <div className="space-y-2">
                                  <ChemFormula
                                    content={msg.content}
                                    className="text-xs text-slate-200 leading-relaxed"
                                  />
                                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1 pt-1">
                                      <span className="text-[10px] text-slate-500">Đã tra cứu:</span>
                                      {msg.toolsUsed.map((t, i) => (
                                        <span
                                          key={`${t}-${i}`}
                                          className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 border border-slate-700"
                                        >
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {msg.actions && msg.actions.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-800/80">
                                      {msg.actions.map((act, idx) => (
                                        <Link
                                          key={`${act.href}-${idx}`}
                                          href={act.href}
                                          className="px-2.5 py-1 rounded-full bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-[11px] font-semibold flex items-center gap-1 transition"
                                        >
                                          <span>{act.label}</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </Link>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {classroomAiLoading && (
                        <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                          <span>AI Cố Vấn đang phân tích bảng điểm lớp...</span>
                        </div>
                      )}
                    </div>
                  )}

                  {classroomAiLoading && classroomAiMessages.length === 0 && (
                    <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00F5D4]" />
                      <span>AI Cố Vấn đang phân tích bảng điểm lớp...</span>
                    </div>
                  )}

                  {classroomAiError && (
                    <div className="px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
                      {classroomAiError}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendClassroomAi();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={classroomAiInput}
                      onChange={(e) => setClassroomAiInput(e.target.value)}
                      placeholder="Hỏi AI Cố Vấn về phổ điểm, học sinh cần kèm hoặc nháp thông báo..."
                      disabled={classroomAiLoading}
                      className="flex-1 min-w-0 h-9 px-3.5 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-[#00F5D4] focus:outline-none text-xs text-white placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={classroomAiLoading || !classroomAiInput.trim()}
                      className="h-9 px-4 rounded-xl bg-[#00F5D4] hover:bg-[#00e0c2] disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition shrink-0 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      <span>Hỏi AI</span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* BẢNG ĐIỂM CHI TIẾT TỪNG HỌC SINH */}
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 shrink-0 text-[#00F5D4]" />
                  Bảng Điểm Tổng Hợp Toàn Bộ Đề Kiểm Tra Trong Lớp
                </h3>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Xuất File CSV (Excel)</span>
                </button>
              </div>

              <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-3 px-4 whitespace-nowrap">Hạng</th>
                      <th className="py-3 px-4 whitespace-nowrap">Học Sinh</th>
                      {gradebook.assignments.map((a: any, idx: number) => (
                        <th key={a.id} className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-200">Đề {idx + 1}: {a.examCode}</div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[150px]">{a.title}</div>
                        </th>
                      ))}
                      <th className="py-3 px-4 whitespace-nowrap">Đã Nộp</th>
                      <th className="py-3 px-4 whitespace-nowrap">Điểm TB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-slate-900/60">
                    {!gradebook.students || gradebook.students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4 + (gradebook.assignments?.length || 0)}
                          className="py-8 px-4 text-center text-slate-400"
                        >
                          Chưa có dữ liệu điểm số của học sinh trong lớp này.
                        </td>
                      </tr>
                    ) : gradebook.students.map((st: any) => (
                      <tr key={st.studentId} className="hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 font-black text-amber-400 whitespace-nowrap">#{st.rank}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-white">{st.fullName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{st.email}</div>
                        </td>
                        {st.assignmentGrades.map((ag: any) => (
                          <td key={ag.assignmentId} className="py-3.5 px-4 whitespace-nowrap">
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
                        <td className="py-3.5 px-4 text-slate-300 font-semibold whitespace-nowrap">
                          {st.completedAssignments}/{st.totalAssignments} ({st.completionRate}%)
                        </td>
                        <td className="py-3.5 px-4 font-black text-sm text-white whitespace-nowrap">
                          {st.averageScore.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PHÂN TÍCH LỖ HỔNG KIẾN THỨC CỦA LỚP */}
            <div className="p-6 rounded-3xl bg-slate-900/90 border border-[#FF2A85]/35 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Flame className="w-5 h-5 text-[#FF2A85]" />
                    Phân Tích Lỗ Hổng Kiến Thức &amp; Bẫy Lý Thuyết Của Lớp Này
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Thống kê tự động các câu hỏi và mệnh đề Đúng/Sai mà học sinh trong lớp làm sai nhiều nhất
                  </p>
                </div>
                <span className="text-xs font-mono text-purple-300">
                  {misconceptions.length} bẫy lý thuyết trọng tâm
                </span>
              </div>

              {misconceptions.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
                  Chưa có đủ dữ liệu bài nộp để tổng hợp bẫy sai của lớp.
                </div>
              ) : (
                <div className="space-y-3">
                  {misconceptions.map((item: any, idx: number) => {
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2 hover:border-[#FF2A85]/50 transition"
                      >
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#FF2A85]/20 text-[#FF2A85] text-[10px] font-bold">
                              TỶ LỆ SAI: {item.errorRate}% ({item.wrongCount}/{item.totalAttempts} học sinh)
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              [{item.examCode}] Câu {item.questionNumber}
                              {item.subKey ? ` (Mệnh đề ${item.subKey})` : ""}
                            </span>
                          </div>

                          <span className="text-[11px] font-semibold text-purple-300">
                            {item.misconceptionCategory}
                          </span>
                        </div>

                        {item.statementText ? (
                          <div className="text-xs text-slate-200">
                            <strong className="text-slate-400">Mệnh đề: </strong>
                            <ChemFormula content={item.statementText} />
                            <span className="ml-2 font-bold text-xs">
                              (Đáp án chuẩn: {item.isTrue ? "ĐÚNG" : "SAI"})
                            </span>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-200 line-clamp-2">
                            <ChemFormula content={item.stem} />
                          </div>
                        )}

                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-amber-300/90 leading-relaxed">
                          ⚠️ <strong>Phân tích bẫy sai &amp; Hướng dẫn sư phạm: </strong>
                          {item.trapExplanation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: GIÁM SÁT THI TRỰC TIẾP & CAMERA (LIVE PROCTOR) */}
        {activeTab === "PROCTOR" && (
          <div className="space-y-6 animate-in fade-in duration-150 min-w-0">
            {/* Control Bar & Live Stats */}
            <div className="lab-glass-card rounded-3xl p-5 sm:p-6 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                  <Video className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-black text-white">
                      Phòng Giám Sát Trực Tiếp (Live Proctoring Center)
                    </h2>
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-mono font-bold">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      AI &amp; CAMERA ĐANG QUAN SÁT
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Ảnh chụp webcam cập nhật tự động định kỳ 20–25s và chụp tức thời khi phát hiện chuyển tab, thoát toàn màn hình hoặc copy/paste.
                  </p>
                </div>
              </div>

              {/* Action toggles */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Bộ lọc Đang thi / Lịch sử */}
                <div className="h-9 inline-flex items-center gap-1 bg-slate-900 p-0.5 px-1 rounded-xl border border-slate-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setProctorFilter("ACTIVE")}
                    className={`h-8 px-3 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                      proctorFilter === "ACTIVE"
                        ? "bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                    <span>Đang thi ({activeProctorSessions.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProctorFilter("ALL")}
                    className={`h-8 px-3 rounded-lg transition cursor-pointer inline-flex items-center whitespace-nowrap ${
                      proctorFilter === "ALL"
                        ? "bg-slate-800 text-white font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span>Tất cả ({uniqueProctorSessions.length})</span>
                  </button>
                </div>

                <label className="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 inline-flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={autoRefreshProctor}
                    onChange={(e) => setAutoRefreshProctor(e.target.checked)}
                    className="rounded border-slate-700 text-rose-500 focus:ring-rose-500 shrink-0"
                  />
                  <span>Tự động (5s)</span>
                </label>

                <button
                  type="button"
                  onClick={() => fetchProctorSessions(true)}
                  disabled={proctorLoading}
                  className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50 whitespace-nowrap"
                  title="Tải lại ngay lập tức dữ liệu camera và phòng thi"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] shrink-0 ${proctorLoading ? "animate-spin" : ""}`} />
                  <span>Làm mới</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearProctorSessions}
                  disabled={proctorLoading || uniqueProctorSessions.length === 0}
                  className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-rose-950/40 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-40 whitespace-nowrap"
                  title="Dọn dẹp và xóa các camera/phiên giám sát cũ của lớp"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Dọn dẹp</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 text-xs">Tổng học sinh đang thi</span>
                <div className="text-2xl font-black text-white mt-1">
                  {activeProctorSessions.length}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 text-xs">Camera đang mở</span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {activeProctorSessions.filter((s) => s.cameraActive).length} / {activeProctorSessions.length || 0}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 text-xs">Phát hiện dấu hiệu gian lận</span>
                <div className="text-2xl font-black text-rose-400 mt-1">
                  {activeProctorSessions.filter((s) => (s.violationsCount || 0) > 0).length} em
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 text-xs">Điểm trung thực TB</span>
                <div className="text-2xl font-black text-[#00F5D4] mt-1">
                  {activeProctorSessions.length > 0
                    ? Math.round(
                        activeProctorSessions.reduce((acc, s) => acc + (s.integrityScore || 100), 0) /
                          activeProctorSessions.length
                      )
                    : 100}
                  %
                </div>
              </div>
            </div>

            {/* Live Camera Grid */}
            {displayedProctorSessions.length === 0 ? (
              <div className="p-12 rounded-3xl bg-slate-900/50 border border-dashed border-slate-800 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-slate-800/80 flex items-center justify-center mx-auto text-slate-500">
                  <CameraOff className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-300">
                    {proctorFilter === "ACTIVE"
                      ? "Chưa có học sinh nào đang làm bài thi"
                      : "Chưa có dữ liệu giám sát phòng thi"}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    {proctorFilter === "ACTIVE"
                      ? "Hiện tại không có học sinh nào trong lớp đang mở đề thi. Khi học sinh truy cập vào làm đề, webcam và hệ thống chống gian lận AI sẽ tự động xuất hiện tại đây."
                      : "Lớp học chưa có phiên giám sát nào được lưu lại."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {displayedProctorSessions.map((session) => {
                  const isViolated = (session.violationsCount || 0) > 0;
                  const isHighRisk = (session.violationsCount || 0) >= 2 || (session.integrityScore || 100) < 60;
                  const formatCountdown = (secs: number) => {
                    const m = Math.floor(secs / 60);
                    const s = secs % 60;
                    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
                  };

                  return (
                    <div
                      key={session.id}
                      className={`group rounded-2xl overflow-hidden bg-slate-950 border transition-all duration-200 flex flex-col justify-between ${
                        isHighRisk
                          ? "border-rose-500/80 shadow-lg shadow-rose-500/10 ring-1 ring-rose-500/50"
                          : isViolated
                          ? "border-amber-500/60"
                          : "border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      {/* Card Header */}
                      <div className="p-3 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate" title={session.studentName}>
                            {session.studentName}
                          </h4>
                          <span className="text-[10px] text-slate-400 block truncate">
                            {session.studentEmail}
                          </span>
                        </div>

                        {session.cameraActive ? (
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                            Cam Bật
                          </span>
                        ) : (
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                            Cam Tắt
                          </span>
                        )}
                      </div>

                      {/* Card Video/Snapshot Feed */}
                      <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                        {session.latestSnapshot ? (
                          <img
                            src={session.latestSnapshot}
                            alt={session.studentName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4 space-y-1">
                            <Camera className="w-8 h-8 text-slate-600 mx-auto" />
                            <span className="text-[10px] text-slate-500 block">
                              Chờ tín hiệu webcam...
                            </span>
                          </div>
                        )}

                        {/* Top Overlay: Progress & Time Left */}
                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono font-bold text-white pointer-events-none">
                          <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/10">
                            Câu {session.currentQuestion || 1}/{session.totalQuestions || 28}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/10 text-[#00F5D4]">
                            {formatCountdown(session.timeLeftSeconds || 0)}
                          </span>
                        </div>

                        {/* High Risk Ribbon */}
                        {isHighRisk && (
                          <div className="absolute inset-x-0 bottom-0 py-1 bg-rose-600/90 backdrop-blur-sm text-center text-[10px] font-bold text-white flex items-center justify-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            CẢNH BÁO: NGUY CƠ GIAN LẬN CAO
                          </div>
                        )}
                      </div>

                      {/* Card Footer Metrics & Actions */}
                      <div className="p-3 bg-slate-900/60 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 text-[10px]">Vi phạm:</span>
                            <span
                              className={`px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded text-[11px] font-bold ${
                                session.violationsCount > 0
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                  : "text-slate-300"
                              }`}
                            >
                              {session.violationsCount || 0} lần
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 text-[10px]">Trung thực:</span>
                            <span
                              className={`font-bold ${
                                (session.integrityScore || 100) >= 80
                                  ? "text-emerald-400"
                                  : (session.integrityScore || 100) >= 50
                                  ? "text-amber-400"
                                  : "text-rose-400"
                              }`}
                            >
                              {session.integrityScore ?? 100}%
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => setSelectedSessionForDetail(session)}
                            className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                            title="Xem chi tiết ảnh webcam phóng to và nhật ký vi phạm"
                          >
                            <Eye className="w-3 h-3 text-[#00F5D4]" />
                            <span>Nhật ký</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setWarningModalSession(session);
                              setCustomWarningMessage(
                                "Thầy cô đang quan sát! Đề nghị em tập trung làm bài, không chuyển tab hay nhìn ra ngoài."
                              );
                            }}
                            className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                            title="Gửi nhắc nhở trực tiếp đến màn hình học sinh"
                          >
                            <MessageSquare className="w-3 h-3 text-amber-400" />
                            <span>Nhắc nhở</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleForceSubmit(session.id, session.studentName)}
                            className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                            title="Đình chỉ thi &amp; ép nộp bài ngay"
                          >
                            <ShieldAlert className="w-3 h-3 text-rose-500" />
                            <span>Đình chỉ</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* MODAL GIAO ĐỀ KIỂM TRA MỚI CHO LỚP */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-lg w-full p-6 sm:p-7 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[#00F5D4]" />
                Giao Đề Kiểm Tra Cho Lớp {cls?.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignExam} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Chọn đề kiểm tra từ Ngân hàng đề thi *
                </label>
                <select
                  value={selectedExamId}
                  onChange={(e) => {
                    const exId = e.target.value;
                    setSelectedExamId(exId);
                    const found = availableExams.find((x) => x.id === exId);
                    if (found) setAssignTitle(found.title);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                >
                  {availableExams.map((ex) => {
                    const dateStr = ex.createdAt
                      ? new Date(ex.createdAt).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "";
                    const tag = ex.isAiGenerated ? "[AI]" : "[Gốc]";
                    return (
                      <option key={ex.id} value={ex.id}>
                        {tag} [{ex.code}] {ex.title} {dateStr ? `• ${dateStr}` : ""} ({ex.questionCount || 28} câu - {ex.durationMinutes}p)
                      </option>
                    );
                  })}
                </select>

                {selectedExamId && (() => {
                  const selectedEx = availableExams.find((x) => x.id === selectedExamId);
                  if (!selectedEx) return null;
                  const dateStr = selectedEx.createdAt
                    ? new Date(selectedEx.createdAt).toLocaleString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : "";
                  return (
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                      <div className="flex items-center justify-between text-[#00F5D4] font-bold">
                        <span>Mã đề: {selectedEx.code}</span>
                        <span>{selectedEx.isAiGenerated ? "🤖 Tạo bằng AI" : "📄 Đề tự tải lên / Hệ thống"}</span>
                      </div>
                      <div className="text-white font-semibold line-clamp-1">{selectedEx.title}</div>
                      <div className="text-slate-400 flex items-center justify-between text-[10px]">
                        <span>Khối {selectedEx.grade} • {selectedEx.questionCount || 28} câu ({selectedEx.durationMinutes} phút)</span>
                        {dateStr && <span>Khởi tạo: {dateStr}</span>}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Tiêu đề bài kiểm tra giao cho lớp *
                </label>
                <input
                  type="text"
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="VD: Bài kiểm tra định kỳ lần 1 - Khối 12"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <div className="space-y-2 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                    <span>Hạn chót nộp bài (Due Date) *</span>
                  </label>
                  <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                    {assignDueDate ? new Date(assignDueDate).toLocaleString("vi-VN", {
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
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                    onClick={(e) => {
                      try {
                        (e.currentTarget as any).showPicker?.();
                      } catch {}
                    }}
                    style={{ colorScheme: "dark" }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer pr-10 font-mono hover:border-slate-500 transition"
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
                    title="Nhấp để mở lịch chọn ngày giờ"
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  <span className="text-slate-400 text-[10px] mr-0.5">Chọn nhanh:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + 3 * 86400 * 1000);
                      d.setHours(23, 59, 0, 0);
                      setAssignDueDate(getLocalDateTimeString(d));
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                  >
                    +3 Ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + 7 * 86400 * 1000);
                      d.setHours(23, 59, 0, 0);
                      setAssignDueDate(getLocalDateTimeString(d));
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                  >
                    +7 Ngày (1 tuần)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + 14 * 86400 * 1000);
                      d.setHours(23, 59, 0, 0);
                      setAssignDueDate(getLocalDateTimeString(d));
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                  >
                    +14 Ngày (2 tuần)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + 30 * 86400 * 1000);
                      d.setHours(23, 59, 0, 0);
                      setAssignDueDate(getLocalDateTimeString(d));
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                  >
                    +1 Tháng
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Dặn dò học sinh khi làm bài
                </label>
                <textarea
                  rows={3}
                  value={assignInstructions}
                  onChange={(e) => setAssignInstructions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              {/* Số lần làm bài cho phép & Quy tắc tính điểm */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                    <span>Số lần làm bài cho phép *</span>
                  </label>
                  <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                    {assignMaxAttempts === 1
                      ? "1 lần duy nhất (Khóa sau khi nộp)"
                      : assignMaxAttempts === 0
                      ? "Không giới hạn số lần"
                      : `Tối đa ${assignMaxAttempts} lượt thi`}
                  </span>
                </div>
                <select
                  value={assignMaxAttempts}
                  onChange={(e) => setAssignMaxAttempts(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
                >
                  <option value={1}>1 lần duy nhất (Thi chính thức — Khóa làm lại)</option>
                  <option value={2}>2 lần (Được làm lại 1 lần để cải thiện điểm)</option>
                  <option value={3}>3 lần (Tối đa 3 lượt làm bài)</option>
                  <option value={0}>Không giới hạn (Luyện tập / Ôn tập tự do)</option>
                </select>
                <div className="pt-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Quy tắc tính điểm vào Sổ điểm:
                  </label>
                  <select
                    value={assignGradingMethod}
                    onChange={(e) => setAssignGradingMethod(e.target.value as "HIGHEST" | "LATEST")}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
                  >
                    <option value="HIGHEST">Lấy điểm cao nhất (HIGHEST)</option>
                    <option value="LATEST">Lấy điểm lần nộp gần nhất (LATEST)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-300 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowLate}
                    onChange={(e) => setAllowLate(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  <span>Cho phép nộp bài sau hạn chót (hệ thống sẽ đánh dấu nộp muộn)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAnswers}
                    onChange={(e) => setShowAnswers(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  <span>Cho phép học sinh xem lời giải chi tiết &amp; bẫy sai ngay sau khi nộp</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                >
                  {assigning ? "Đang giao..." : "Xác Nhận Giao Đề"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GIA HẠN / ĐỔI HẠN NỘP BÀI KIỂM TRA */}
      {editDueDateModalAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-[#00F5D4]">
                <Clock className="w-5 h-5" />
                <h3 className="text-base font-bold text-white">Gia Hạn / Sửa Hạn Nộp Bài</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditDueDateModalAssignment(null)}
                className="text-slate-400 hover:text-white cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateDueDate} className="space-y-4">
              <div>
                <span className="text-xs text-slate-400 block mb-0.5">Bài kiểm tra:</span>
                <div className="text-xs font-bold text-white">
                  {editDueDateModalAssignment.title}
                </div>
              </div>

              <div className="space-y-2 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label className="text-xs font-bold text-slate-200 flex flex-wrap items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
                    <span>Hạn nộp mới *</span>
                  </label>
                  <span className="text-[11px] font-mono text-[#00F5D4] font-bold">
                    {newDueDate ? new Date(newDueDate).toLocaleString("vi-VN", {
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
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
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
                      setNewDueDate(getLocalDateTimeString(d));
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
                      setNewDueDate(getLocalDateTimeString(d));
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
                      setNewDueDate(getLocalDateTimeString(d));
                    }}
                    className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-[#00F5D4] text-[10px] font-bold cursor-pointer transition"
                  >
                    +14 Ngày (2 tuần)
                  </button>
                </div>
              </div>

              {/* Cấu hình số lần làm bài */}
              <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <label className="text-xs font-bold text-slate-200 block">
                  Số lần làm bài cho phép:
                </label>
                <select
                  value={editMaxAttempts}
                  onChange={(e) => setEditMaxAttempts(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
                >
                  <option value={1}>1 lần duy nhất (Thi chính thức — Khóa làm lại)</option>
                  <option value={2}>2 lần (Được làm lại 1 lần để cải thiện điểm)</option>
                  <option value={3}>3 lần (Tối đa 3 lượt làm bài)</option>
                  <option value={0}>Không giới hạn (Luyện tập tự do)</option>
                </select>
                <div className="pt-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 block">
                    Cách tính điểm vào Sổ điểm:
                  </label>
                  <select
                    value={editGradingMethod}
                    onChange={(e) => setEditGradingMethod(e.target.value as "HIGHEST" | "LATEST")}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-[#00F5D4] focus:outline-none cursor-pointer"
                  >
                    <option value="HIGHEST">Lấy điểm cao nhất (HIGHEST)</option>
                    <option value="LATEST">Lấy điểm lần nộp cuối (LATEST)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditDueDateModalAssignment(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingDueDate}
                  className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                >
                  {savingDueDate ? "Đang lưu..." : "Lưu Thiết Lập"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT CAMERA & NHẬT KÝ VI PHẠM */}
      {selectedSessionForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-3xl w-full p-6 sm:p-7 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-[#00F5D4]">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Chi Tiết Giám Sát: {selectedSessionForDetail.studentName}
                  </h3>
                  <span className="text-xs text-slate-400">
                    {selectedSessionForDetail.studentEmail} • Đang ở câu {selectedSessionForDetail.currentQuestion || 1}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionForDetail(null)}
                className="text-slate-400 hover:text-white text-lg p-1"
              >
                ✕
              </button>
            </div>

            {/* Split: Large Image & Event Log */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Image Preview */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300 block">
                  Ảnh Chụp Webcam Gần Nhất
                </span>
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
                  {selectedSessionForDetail.latestSnapshot ? (
                    <img
                      src={selectedSessionForDetail.latestSnapshot}
                      alt={selectedSessionForDetail.studentName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-slate-500 text-xs text-center p-4">
                      <CameraOff className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                      Học sinh chưa cấp quyền hoặc camera đang bị tắt
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-black/70 text-[10px] font-mono text-slate-300 backdrop-blur-sm">
                    Cập nhật: {new Date(selectedSessionForDetail.updatedAt).toLocaleTimeString("vi-VN")}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 block">Vi phạm ghi nhận</span>
                    <strong className="text-sm font-bold text-rose-400">
                      {selectedSessionForDetail.violationsCount || 0} lần
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 block">Điểm trung thực</span>
                    <strong className="text-sm font-bold text-[#00F5D4]">
                      {selectedSessionForDetail.integrityScore ?? 100}%
                    </strong>
                  </div>
                </div>
              </div>

              {/* Event Logs Timeline */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-300 block">
                  Nhật Ký Hành Vi Phòng Thi (Auditing Trail)
                </span>
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 h-64 overflow-y-auto space-y-2 text-xs">
                  {(!selectedSessionForDetail.eventsLog || selectedSessionForDetail.eventsLog.length === 0) ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                      Chưa ghi nhận sự kiện vi phạm nào. Học sinh làm bài nghiêm túc.
                    </div>
                  ) : (
                    selectedSessionForDetail.eventsLog.map((ev: any, idx: number) => {
                      const isWarn = ev.type?.includes("TAB") || ev.type?.includes("BLUR") || ev.type?.includes("FULLSCREEN");
                      return (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                                isWarn
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {ev.type || "VIOLATION"}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString("vi-VN") : ""}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-tight">
                            {ev.detail || ev.details || "Phát hiện hành vi rời màn hình bài thi."}
                          </p>
                          {ev.durationSeconds && (
                            <span className="text-[10px] text-rose-300 font-mono block">
                              Thời gian rời tab: {ev.durationSeconds}s
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const session = selectedSessionForDetail;
                    setSelectedSessionForDetail(null);
                    setWarningModalSession(session);
                    setCustomWarningMessage(
                      "Thầy cô đang quan sát! Đề nghị em tập trung làm bài, không chuyển tab hay nhìn ra ngoài."
                    );
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Gửi Nhắc Nhở Trực Tiếp
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleForceSubmit(selectedSessionForDetail.id, selectedSessionForDetail.studentName);
                    setSelectedSessionForDetail(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Đình Chỉ Bài Thi
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSessionForDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL GỬI CẢNH BÁO TRỰC TIẾP LÊN MÀN HÌNH HỌC SINH */}
      {warningModalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-amber-500/40 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-amber-400">
              <AlertOctagon className="w-6 h-6" />
              <h3 className="text-base font-black text-white">
                Gửi Nhắc Nhở Đến {warningModalSession.studentName}
              </h3>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Thông điệp sẽ xuất hiện tức thời dưới dạng thông báo khẩn cấp trên màn hình làm bài của học sinh.
            </p>

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400 block">
                Gợi ý mẫu tin nhắn nhanh:
              </span>
              <div className="flex flex-col gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setCustomWarningMessage(
                      "Thầy cô đang quan sát! Đề nghị em tập trung nhìn vào màn hình và làm bài thi."
                    )
                  }
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-left text-slate-300 border border-slate-800 cursor-pointer text-[11px]"
                >
                  👀 Thầy cô đang quan sát! Tập trung nhìn vào màn hình.
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomWarningMessage(
                      "Hệ thống phát hiện em chuyển tab / mở ứng dụng khác. Vi phạm lần nữa sẽ bị hủy bài!"
                    )
                  }
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-left text-slate-300 border border-slate-800 cursor-pointer text-[11px]"
                >
                  ⚠️ Phát hiện chuyển tab. Vi phạm lần nữa sẽ bị hủy bài!
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomWarningMessage(
                      "Webcam của em đang bị che khuất hoặc tắt. Vui lòng bật lại camera ngay lập tức!"
                    )
                  }
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-left text-slate-300 border border-slate-800 cursor-pointer text-[11px]"
                >
                  📷 Webcam bị che hoặc tắt. Vui lòng bật lại ngay!
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="block text-xs font-semibold text-slate-300">
                Nội dung thông điệp gửi học sinh:
              </label>
              <textarea
                rows={3}
                value={customWarningMessage}
                onChange={(e) => setCustomWarningMessage(e.target.value)}
                placeholder="Nhập nội dung nhắc nhở..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setWarningModalSession(null);
                  setCustomWarningMessage("");
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSendWarning(warningModalSession.id, customWarningMessage)
                }
                disabled={sendingWarning || !customWarningMessage.trim()}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingWarning ? "Đang gửi..." : "Gửi Cảnh Báo"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
