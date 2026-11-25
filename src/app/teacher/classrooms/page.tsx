"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  GraduationCap,
  Megaphone,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  ArrowRight,
  Atom,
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
      setClassrooms(json.classrooms || []);
      setLoadError(null);
    } catch (e: any) {
      console.error(e);
      setLoadError(e?.message || "Không thể tải danh sách lớp học. Vui lòng thử lại.");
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
        setToastMsg(`Đã tạo thành công lớp học "${json.classroom.name}" với mã ${json.classroom.classCode}!`);
        setTimeout(() => setToastMsg(null), 4000);
        fetchClassrooms();
      } else {
        alert(json.error || "Không thể tạo lớp học.");
      }
    } finally {
      setCreating(false);
    }
  };

  const seriesLabels: Record<string, string> = {
    KNTT: "Kết nối tri thức",
    CTST: "Chân trời sáng tạo",
    CD: "Cánh diều",
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 overflow-x-hidden">
      {/* Toast Notification */}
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

      {/* HEADER BANNER */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-purple-500/35 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
              <GraduationCap className="w-3.5 h-3.5 text-[#00F5D4]" />
              KHÔNG GIAN GIẢNG DẠY • HỆ THỐNG LỚP HỌC TRỰC TUYẾN
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Quản Lý Lớp Học Trực Tuyến Của Giáo Viên
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Kết nối trực tiếp với học sinh qua mã lớp 6 ký tự. Đăng thông báo học liệu Hóa học, giao bài tập / đề thi chuẩn THPT 2025, theo dõi tiến độ và phân tích lỗ hổng kiến thức từng lớp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={fetchClassrooms}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-[#00F5D4]/20 hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Lớp Học Mới</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 flex items-center justify-center text-[#00F5D4]">
              <Atom className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Tổng số lớp đang dạy</div>
              <div className="text-xl font-black text-white">
                {loading && classrooms.length === 0 ? "Đang tải..." : `${classrooms.length} lớp`}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Tổng học sinh các lớp</div>
              <div className="text-xl font-black text-white">
                {loading && classrooms.length === 0
                  ? "Đang tải..."
                  : `${classrooms.reduce((acc, c) => acc + c.stats.approvedMembers, 0)} chính thức`}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Đề kiểm tra đang mở</div>
              <div className="text-xl font-black text-[#00F5D4]">
                {loading && classrooms.length === 0
                  ? "Đang tải..."
                  : `${classrooms.reduce((acc, c) => acc + c.stats.assignmentCount, 0)} đề giao`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DANH SÁCH CÁC LỚP HỌC DẠNG THẺ HÓA HỌC */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#00F5D4]" />
            Danh Sách Lớp Học Của Bạn{" "}
            {loading && classrooms.length === 0 ? "" : `(${classrooms.length})`}
          </h2>
          <span className="text-xs text-slate-400">
            Bấm vào bất kỳ lớp nào để mở 5 Tab quản lý chi tiết
          </span>
        </div>

        {loadError && (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchClassrooms}
              className="px-3.5 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {loading && classrooms.length === 0 ? (
          <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#00F5D4] animate-spin mx-auto" />
            <div className="text-sm font-bold text-white">Đang tải danh sách lớp học...</div>
            <p className="text-xs text-slate-400">
              Hệ thống đang đồng bộ dữ liệu lớp học của bạn.
            </p>
          </div>
        ) : classrooms.length === 0 && !loadError ? (
          <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
            <GraduationCap className="w-10 h-10 text-slate-500 mx-auto" />
            <div className="text-base font-bold text-white">Bạn chưa tạo lớp học nào</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Hãy bấm vào nút &quot;Tạo Lớp Học Mới&quot; để thiết lập lớp học, hệ thống sẽ tự động cấp mã lớp 6 ký tự để gửi cho học sinh tham gia.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Lớp Học Đầu Tiên</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classrooms.map((cls) => {
              const gradeBadge = `L${cls.grade}`;
              const elementColor = cls.grade === 12 ? "#00F5D4" : cls.grade === 11 ? "#8B5CF6" : "#F59E0B";

              return (
                <Link
                  key={cls.id}
                  href={`/teacher/classrooms/${cls.id}`}
                  className="group lab-glass-card rounded-2xl p-5 border border-slate-800 hover:border-[#00F5D4]/60 transition-all hover:-translate-y-1 flex flex-col justify-between h-full gap-4"
                >
                  <div className="space-y-4">
                    {/* Card Header: Grade Badge + Class Code */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-slate-950 text-base shadow-md group-hover:scale-105 transition shrink-0"
                          style={{ backgroundColor: elementColor }}
                        >
                          {gradeBadge}
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-bold whitespace-nowrap">
                            Lớp {cls.grade} • {cls.textbookSeries}
                          </span>
                          <h3 className="text-sm font-black text-white group-hover:text-[#00F5D4] transition line-clamp-1 mt-0.5">
                            {cls.name}
                          </h3>
                        </div>
                      </div>

                      {/* Class Code Pill with Copy */}
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(e, cls.classCode)}
                        className="px-3 py-1.5 rounded-xl bg-slate-950 border border-[#00F5D4]/40 text-[#00F5D4] font-mono text-xs font-black flex items-center gap-1.5 hover:bg-[#00F5D4]/15 transition shrink-0 whitespace-nowrap"
                        title="Bấm để sao chép mã lớp 6 ký tự gửi cho học sinh"
                      >
                        <span>{cls.classCode}</span>
                        {copiedCode === cls.classCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {cls.description || "Lớp học trực tuyến ôn tập Hóa học THPT chương trình GDPT 2018."}
                    </p>
                  </div>

                  <div className="mt-auto space-y-3">
                    {/* Card Stats */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-[11px]">
                      <div>
                        <span className="text-slate-400 block">Học sinh:</span>
                        <strong className="text-white">{cls.stats.approvedMembers}</strong>
                        {cls.stats.pendingMembers > 0 && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold whitespace-nowrap shrink-0 inline-block">
                            +{cls.stats.pendingMembers}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="text-slate-400 block">Bài kiểm tra:</span>
                        <strong className="text-[#00F5D4]">{cls.stats.assignmentCount}</strong> đề
                      </div>
                      <div>
                        <span className="text-slate-400 block">Bảng tin:</span>
                        <strong className="text-purple-300">{cls.stats.announcementCount}</strong> tin
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-1 flex items-center justify-between text-xs font-bold text-[#00F5D4] group-hover:translate-x-0.5 transition">
                      <span>Vào quản lý chi tiết lớp</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="max-w-lg w-full p-6 sm:p-7 rounded-3xl bg-slate-900 border border-[#00F5D4]/40 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#00F5D4]" />
                Khởi Tạo Lớp Học Hóa Học Mới
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Tên lớp học *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Hóa 12A1 - Luyện thi Tốt nghiệp THPT 2025"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Khối lớp (GDPT 2018)
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    <option value={12}>Khối 12 (Ester, Kim loại, Cấu trúc 2025)</option>
                    <option value={11}>Khối 11 (Carbonyl, Cân bằng hóa học)</option>
                    <option value={10}>Khối 10 (Cấu tạo nguyên tử, Enthalpy)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Bộ sách giáo khoa
                  </label>
                  <select
                    value={textbookSeries}
                    onChange={(e) => setTextbookSeries(e.target.value as any)}
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                  >
                    <option value="KNTT">Kết nối tri thức (KNTT)</option>
                    <option value="CTST">Chân trời sáng tạo (CTST)</option>
                    <option value="CD">Cánh diều (CD)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Mô tả / Mục tiêu lớp học
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả nội dung trọng tâm, lịch thi thử định kỳ và lưu ý danh pháp IUPAC cho học sinh..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-[#00F5D4] focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400">
                💡 <strong className="text-[#00F5D4]">Mã lớp 6 ký tự duy nhất</strong> (ví dụ: CHEM12) sẽ được hệ thống tự động sinh và hiển thị ngay sau khi tạo để bạn gửi cho học sinh tham gia.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-bold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                >
                  {creating ? "Đang tạo lớp..." : "Xác Nhận Tạo Lớp"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
