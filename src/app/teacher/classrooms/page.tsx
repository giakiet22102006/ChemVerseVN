"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Atom,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  GraduationCap,
  Lightbulb,
  Plus,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

interface ClassroomItem {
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

function getGradeBadgeStyle(grade: number) {
  if (grade === 12) {
    return "bg-accent-soft text-accent-ink border-accent/25";
  }
  if (grade === 11) {
    return "bg-copper-soft text-copper-ink border-copper/25";
  }
  return "bg-sodium-soft text-sodium-ink border-sodium/25";
}

export default function TeacherClassroomsPage() {
  const { user, isLoading: sessionLoading } = useSessionGuard();
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modal tạo lớp học
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<number>(12);
  const [textbookSeries, setTextbookSeries] = useState<"KNTT" | "CTST" | "CD">("KNTT");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fetchClassrooms = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const requestClassrooms = async () => {
      const res = await fetch("/api/classrooms", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
        const errMsg = errJson?.error || `Không thể tải danh sách lớp học (HTTP ${res.status}).`;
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
      setClassrooms(json.classrooms || []);
      setLoadError(null);
    } catch (e: unknown) {
      setLoadError(
        e instanceof Error ? e.message : "Không thể tải danh sách lớp học. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionLoading) return;
    if (user?.id) {
      fetchClassrooms();
    } else {
      setLoading(false);
    }
  }, [sessionLoading, user?.id, fetchClassrooms]);

  const handleCopyCode = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    e.preventDefault();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          grade,
          textbookSeries,
          description: description.trim(),
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setName("");
        setDescription("");
        setShowModal(false);
        setToastMsg(`Đã tạo thành công lớp học "${json.classroom.name}" với mã ${json.classroom.classCode}.`);
        setTimeout(() => setToastMsg(null), 4000);
        fetchClassrooms();
      } else {
        setLoadError(json.error || "Không thể tạo lớp học.");
      }
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : "Không thể tạo lớp học.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 overflow-x-clip">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-4 rounded-2xl bg-success-soft border border-success/30 text-success-ink text-sm font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-ink-muted hover:text-ink text-xs font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* HEADER BANNER */}
      <section className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-accent-ink">
              <GraduationCap className="w-4 h-4 text-accent" />
              <span>Hệ thống lớp học trực tuyến ChemVerse VN</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Quản lý lớp học trực tuyến của giáo viên
            </h1>
            <p className="text-sm text-ink-secondary">
              Kết nối trực tiếp với học sinh qua mã lớp 6 ký tự. Đăng thông báo học liệu Hóa học, giao bài tập và đề thi chuẩn THPT 2025, theo dõi tiến độ và phân tích lỗ hổng kiến thức từng lớp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={fetchClassrooms}
              className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
            >
              <RefreshCw className={`w-4 h-4 text-ink-muted ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo lớp học mới</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-line">
          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent shrink-0">
              <Atom className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-ink-secondary">Tổng số lớp đang dạy</div>
              <div className="font-display text-xl font-bold text-ink tabular-nums">
                {loading && classrooms.length === 0 ? "Đang tải..." : `${classrooms.length} lớp`}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-copper-soft border border-copper/20 flex items-center justify-center text-copper shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-ink-secondary">Tổng học sinh các lớp</div>
              <div className="font-display text-xl font-bold text-ink tabular-nums">
                {loading && classrooms.length === 0
                  ? "Đang tải..."
                  : `${classrooms.reduce((acc, c) => acc + c.stats.approvedMembers, 0)} chính thức`}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-subtle/70 border border-line flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-sodium-soft border border-sodium/20 flex items-center justify-center text-sodium shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-ink-secondary">Đề kiểm tra đang mở</div>
              <div className="font-display text-xl font-bold text-accent-ink tabular-nums">
                {loading && classrooms.length === 0
                  ? "Đang tải..."
                  : `${classrooms.reduce((acc, c) => acc + c.stats.assignmentCount, 0)} đề giao`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DANH SÁCH CÁC LỚP HỌC */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-accent" />
            <span className="tabular-nums">
              Danh sách lớp học của bạn{" "}
              {loading && classrooms.length === 0 ? "" : `(${classrooms.length})`}
            </span>
          </h2>
          <span className="text-sm text-ink-muted">
            Bấm vào từng lớp để mở khu vực quản lý chi tiết
          </span>
        </div>

        {loadError && (
          <div className="p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-phenol shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchClassrooms}
              className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {loading && classrooms.length === 0 ? (
          <div className="surface-card rounded-3xl p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-accent animate-spin mx-auto" />
            <div className="text-sm font-semibold text-ink">Đang tải danh sách lớp học...</div>
            <p className="text-xs text-ink-secondary">
              Hệ thống đang đồng bộ dữ liệu lớp học của bạn.
            </p>
          </div>
        ) : classrooms.length === 0 && !loadError ? (
          <div className="surface-card rounded-3xl p-12 text-center space-y-4">
            <GraduationCap className="w-10 h-10 text-ink-muted mx-auto" />
            <div className="font-display text-lg font-bold text-ink">Bạn chưa tạo lớp học nào</div>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              Bấm nút &quot;Tạo lớp học mới&quot; để thiết lập lớp học. Hệ thống sẽ tự động cấp mã lớp 6 ký tự gửi cho học sinh tham gia.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo lớp học đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classrooms.map((cls) => {
              const gradeBadge = `L${cls.grade}`;

              return (
                <Link
                  key={cls.id}
                  href={`/teacher/classrooms/${cls.id}`}
                  className="group surface-card p-5 hover:border-accent/50 transition-colors flex flex-col justify-between h-full gap-4"
                >
                  <div className="space-y-4">
                    {/* Card Header: Grade Badge + Class Code */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-xl border flex items-center justify-center font-display font-bold text-base tabular-nums shrink-0 ${getGradeBadgeStyle(cls.grade)}`}
                        >
                          {gradeBadge}
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-subtle text-ink-secondary border border-line text-xs font-medium whitespace-nowrap tabular-nums">
                            Lớp {cls.grade} · {cls.textbookSeries}
                          </span>
                          <h3 className="text-base font-bold text-ink group-hover:text-accent-ink transition-colors line-clamp-1 mt-0.5">
                            {cls.name}
                          </h3>
                        </div>
                      </div>

                      {/* Class Code Pill with Copy */}
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(e, cls.classCode)}
                        className="px-3 py-1.5 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink font-code text-xs font-semibold flex items-center gap-1.5 hover:bg-accent/15 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                        title="Bấm để sao chép mã lớp 6 ký tự gửi cho học sinh"
                      >
                        <span>{cls.classCode}</span>
                        {copiedCode === cls.classCode ? (
                          <Check className="w-3.5 h-3.5 text-success shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {cls.description || "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
                    </p>
                  </div>

                  <div className="mt-auto space-y-3">
                    {/* Card Stats */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line text-xs tabular-nums">
                      <div>
                        <span className="text-ink-muted block">Học sinh</span>
                        <strong className="font-semibold text-ink">{cls.stats.approvedMembers}</strong>
                        {cls.stats.pendingMembers > 0 && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-warning-soft text-warning-ink border border-warning/25 text-[11px] font-semibold whitespace-nowrap shrink-0 inline-block">
                            +{cls.stats.pendingMembers}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-ink-muted block">Bài kiểm tra</span>
                        <strong className="font-semibold text-accent-ink">{cls.stats.assignmentCount}</strong>{" "}
                        <span className="text-ink-secondary">đề</span>
                      </div>
                      <div>
                        <span className="text-ink-muted block">Bảng tin</span>
                        <strong className="font-semibold text-ink">{cls.stats.announcementCount}</strong>{" "}
                        <span className="text-ink-secondary">tin</span>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-1 flex items-center justify-between text-xs font-semibold text-accent-ink">
                      <span>Vào quản lý chi tiết lớp</span>
                      <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL TẠO LỚP HỌC MỚI */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-panel-in">
          <div className="max-w-lg w-full p-6 rounded-2xl bg-surface border border-line shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                <Plus className="w-5 h-5 text-accent" />
                <span>Khởi tạo lớp học Hóa học mới</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4 text-sm">
              <div className="space-y-1.5">
                <label className="block font-medium text-ink">
                  Tên lớp học *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Hóa 12A1 - Luyện thi Tốt nghiệp THPT 2025"
                  className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-medium text-ink">
                    Khối lớp (GDPT 2018)
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-ink focus:border-accent focus:outline-none"
                  >
                    <option value={12}>Khối 12 (Ester, Kim loại, Cấu trúc 2025)</option>
                    <option value={11}>Khối 11 (Carbonyl, Cân bằng hóa học)</option>
                    <option value={10}>Khối 10 (Cấu tạo nguyên tử, Enthalpy)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-medium text-ink">
                    Bộ sách giáo khoa
                  </label>
                  <select
                    value={textbookSeries}
                    onChange={(e) => setTextbookSeries(e.target.value as "KNTT" | "CTST" | "CD")}
                    className="w-full h-10 px-3.5 rounded-xl bg-surface border border-line-strong text-ink focus:border-accent focus:outline-none"
                  >
                    <option value="KNTT">Kết nối tri thức (KNTT)</option>
                    <option value="CTST">Chân trời sáng tạo (CTST)</option>
                    <option value="CD">Cánh diều (CD)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-ink">
                  Mô tả / mục tiêu lớp học
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả nội dung trọng tâm, lịch thi thử định kỳ và lưu ý danh pháp IUPAC cho học sinh..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-subtle border border-line text-xs text-ink-secondary flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                <span>
                  <strong className="text-ink font-semibold">Mã lớp 6 ký tự duy nhất</strong> (ví dụ: CHEM12) sẽ được hệ thống tự động sinh ngay sau khi tạo để gửi cho học sinh tham gia.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
                >
                  {creating ? "Đang tạo lớp..." : "Xác nhận tạo lớp"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
