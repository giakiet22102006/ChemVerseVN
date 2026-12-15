"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  RefreshCw,
  Search,
} from "lucide-react";

interface ClassroomAdminItem {
  id: string;
  name: string;
  classCode: string;
  grade: number;
  textbookSeries: "KNTT" | "CTST" | "CD";
  description: string;
  teacherId: string;
  teacher: {
    id: string;
    fullName: string;
    email: string;
  };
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

export default function AdminClassroomsPage() {
  const [classrooms, setClassrooms] = useState<ClassroomAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterGrade, setFilterGrade] = useState<string>("ALL");
  const [filterSeries, setFilterSeries] = useState<string>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchClassrooms = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/classrooms", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setClassrooms(json.classrooms || []);
      } else {
        setLoadError(json.error || "Không thể tải danh sách lớp học.");
      }
    } catch {
      setLoadError("Lỗi kết nối khi tải danh sách lớp học.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const filteredClassrooms = classrooms.filter((cls) => {
    const matchesSearch =
      cls.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.classCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.teacher?.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cls.teacher?.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGrade = filterGrade === "ALL" || cls.grade === Number(filterGrade);

    const matchesSeries = filterSeries === "ALL" || cls.textbookSeries === filterSeries;

    return matchesSearch && matchesGrade && matchesSeries;
  });

  const totalStudents = classrooms.reduce((acc, c) => acc + c.stats.approvedMembers, 0);
  const totalPending = classrooms.reduce((acc, c) => acc + c.stats.pendingMembers, 0);
  const totalAssignments = classrooms.reduce((acc, c) => acc + c.stats.assignmentCount, 0);
  const uniqueTeachers = new Set(classrooms.map((c) => c.teacherId)).size;

  return (
    <div className="space-y-6 min-w-0">
      {/* 1. Header & KPIs */}
      <section className="surface-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl font-bold text-ink flex items-center gap-2.5">
              <GraduationCap className="w-6 h-6 text-accent shrink-0" />
              <span>Quản trị hệ thống lớp học trực tuyến</span>
            </h1>
            <p className="text-sm text-ink-secondary">
              Kiểm toán toàn bộ lớp học, giáo viên phụ trách, sĩ số học sinh và bài kiểm tra đã
              giao.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchClassrooms}
            className="btn-secondary text-sm shrink-0"
          >
            <RefreshCw className={`w-4 h-4 text-accent shrink-0 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới dữ liệu</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line">
          <div className="p-4 rounded-xl bg-subtle">
            <span className="text-xs text-ink-secondary block">Tổng số lớp học</span>
            <strong className="font-display text-2xl font-bold text-ink tabular-nums whitespace-nowrap mt-1 block">
              {classrooms.length} lớp
            </strong>
          </div>
          <div className="p-4 rounded-xl bg-subtle">
            <span className="text-xs text-ink-secondary block">Học sinh chính thức</span>
            <strong className="font-display text-2xl font-bold text-accent-ink tabular-nums flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1">
              <span className="whitespace-nowrap">{totalStudents} em</span>
              {totalPending > 0 && (
                <span className="text-xs font-sans text-warning-ink font-medium whitespace-nowrap">
                  (+{totalPending} chờ duyệt)
                </span>
              )}
            </strong>
          </div>
          <div className="p-4 rounded-xl bg-subtle">
            <span className="text-xs text-ink-secondary block">Đề kiểm tra đã giao</span>
            <strong className="font-display text-2xl font-bold text-copper-ink tabular-nums whitespace-nowrap mt-1 block">
              {totalAssignments} đề
            </strong>
          </div>
          <div className="p-4 rounded-xl bg-subtle">
            <span className="text-xs text-ink-secondary block">Giáo viên phụ trách</span>
            <strong className="font-display text-2xl font-bold text-ink tabular-nums whitespace-nowrap mt-1 block">
              {uniqueTeachers} thầy cô
            </strong>
          </div>
        </div>
      </section>

      {/* 2. Toolbar lọc & tìm kiếm */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:min-w-[260px]">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp, mã lớp (CHEM12), giáo viên, email..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex items-center gap-2">
            <label htmlFor="admin-class-grade" className="text-xs font-medium text-ink-secondary whitespace-nowrap">
              Khối:
            </label>
            <select
              id="admin-class-grade"
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
            >
              <option value="ALL">Tất cả khối</option>
              <option value="12">Lớp 12</option>
              <option value="11">Lớp 11</option>
              <option value="10">Lớp 10</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="admin-class-series" className="text-xs font-medium text-ink-secondary whitespace-nowrap">
              Bộ sách:
            </label>
            <select
              id="admin-class-series"
              value={filterSeries}
              onChange={(e) => setFilterSeries(e.target.value)}
              className="h-10 px-3 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent transition-colors"
            >
              <option value="ALL">Tất cả bộ sách</option>
              <option value="KNTT">Kết nối tri thức (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Bảng danh sách lớp học */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse text-sm">
            <thead>
              <tr className="bg-subtle text-ink-secondary border-b border-line text-xs font-medium">
                <th className="py-3 px-3 whitespace-nowrap">Mã lớp</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Tên lớp học</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Giáo viên</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Khối / Sách</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Sĩ số</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Đề / Tin</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredClassrooms.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-ink-muted">
                    {loading
                      ? "Đang tải dữ liệu lớp học..."
                      : loadError || "Không tìm thấy lớp học nào phù hợp điều kiện lọc."}
                  </td>
                </tr>
              ) : (
                filteredClassrooms.map((cls) => (
                  <tr key={cls.id} className="hover:bg-subtle/60 transition-colors">
                    {/* Mã lớp */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(cls.classCode)}
                        className="px-2 py-1 rounded-lg bg-accent-soft border border-accent/20 text-accent-ink font-code font-semibold text-xs hover:bg-accent/15 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Sao chép mã lớp"
                      >
                        <span>{cls.classCode}</span>
                        {copiedCode === cls.classCode ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success-ink shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-accent shrink-0" />
                        )}
                      </button>
                    </td>

                    {/* Tên lớp */}
                    <td className="py-3 px-2.5">
                      <div className="font-semibold text-ink max-w-[170px] truncate" title={cls.name}>
                        {cls.name}
                      </div>
                      <div className="text-xs text-ink-muted max-w-[170px] truncate">
                        {cls.description || "Không có mô tả"}
                      </div>
                    </td>

                    {/* Giáo viên */}
                    <td className="py-3 px-2.5">
                      <div className="font-medium text-ink max-w-[155px] truncate" title={cls.teacher?.fullName}>
                        {cls.teacher?.fullName}
                      </div>
                      <div className="text-xs text-ink-muted max-w-[155px] truncate" title={cls.teacher?.email}>
                        {cls.teacher?.email}
                      </div>
                    </td>

                    {/* Khối / Sách */}
                    <td className="py-3 px-2.5 whitespace-nowrap tabular-nums text-xs">
                      <span className="font-medium text-ink">Lớp {cls.grade}</span>
                      <span className="text-ink-muted block">{cls.textbookSeries}</span>
                    </td>

                    {/* Sĩ số */}
                    <td className="py-3 px-2.5 whitespace-nowrap tabular-nums text-xs">
                      <strong className="font-semibold text-ink">{cls.stats.approvedMembers}</strong>{" "}
                      <span className="text-ink-secondary">HS</span>
                      {cls.stats.pendingMembers > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 whitespace-nowrap shrink-0 rounded-md bg-warning-soft text-warning-ink text-xs font-medium">
                          +{cls.stats.pendingMembers} chờ
                        </span>
                      )}
                    </td>

                    {/* Đề giao & Bảng tin */}
                    <td className="py-3 px-2.5 whitespace-nowrap tabular-nums text-xs">
                      <div className="text-ink">
                        <strong className="font-semibold text-accent-ink">
                          {cls.stats.assignmentCount}
                        </strong>{" "}
                        đề
                      </div>
                      <div className="text-ink-muted">
                        {cls.stats.announcementCount} tin
                      </div>
                    </td>

                    {/* Trạng thái */}
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      {cls.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-success-ink text-xs font-medium whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-subtle text-ink-secondary text-xs font-medium whitespace-nowrap">
                          Tạm dừng
                        </span>
                      )}
                    </td>

                    {/* Thao tác */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <Link
                        href={`/teacher/classrooms/${cls.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-accent-ink text-xs font-medium whitespace-nowrap transition-colors"
                        title="Mở chi tiết lớp học"
                      >
                        <span>Xem lớp</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
