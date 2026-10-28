"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  Filter,
  GraduationCap,
  Megaphone,
  RefreshCw,
  Search,
  Shield,
  Users,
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

  const fetchClassrooms = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/classrooms", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setClassrooms(json.classrooms || []);
      }
    } catch (e) {
      console.error(e);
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

    const matchesGrade =
      filterGrade === "ALL" || cls.grade === Number(filterGrade);

    const matchesSeries =
      filterSeries === "ALL" || cls.textbookSeries === filterSeries;

    return matchesSearch && matchesGrade && matchesSeries;
  });

  const totalStudents = classrooms.reduce(
    (acc, c) => acc + c.stats.approvedMembers,
    0
  );
  const totalPending = classrooms.reduce(
    (acc, c) => acc + c.stats.pendingMembers,
    0
  );
  const totalAssignments = classrooms.reduce(
    (acc, c) => acc + c.stats.assignmentCount,
    0
  );
  const uniqueTeachers = new Set(classrooms.map((c) => c.teacherId)).size;

  return (
    <div className="space-y-6">
      {/* 1. HEADER BANNER ADMIN */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EC4899]/20 text-[#EC4899] border border-[#EC4899]/40">
                QUẢN TRỊ VIÊN HỆ THỐNG
              </span>
              <span className="text-xs text-slate-400 font-mono">CHEMVERSE VN CORE</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white mt-1 flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-[#EC4899]" />
              Quản Trị Hệ Thống Lớp Học Trực Tuyến Toàn Sàn
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Kiểm toán toàn bộ lớp học, giáo viên phụ trách, sĩ số học sinh và đề thi giao trên toàn quốc.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchClassrooms}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#00F5D4] ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới dữ liệu</span>
          </button>
        </div>

        {/* Top KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80">
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Tổng số lớp học</span>
            <strong className="text-xl font-black text-white">{classrooms.length} lớp</strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Học sinh chính thức</span>
            <strong className="text-xl font-black text-[#00F5D4]">
              {totalStudents} em
              {totalPending > 0 && (
                <span className="ml-1 text-xs text-amber-400 font-normal">
                  (+{totalPending} chờ duyệt)
                </span>
              )}
            </strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Đề kiểm tra đã giao</span>
            <strong className="text-xl font-black text-purple-300">{totalAssignments} đề</strong>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Giáo viên phụ trách</span>
            <strong className="text-xl font-black text-amber-400">{uniqueTeachers} thầy cô</strong>
          </div>
        </div>
      </div>

      {/* 2. TOOLBAR LỌC & TÌM KIẾM */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp, mã lớp (CHEM12), giáo viên, email..."
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Khối:</span>
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
            >
              <option value="ALL">Tất cả khối</option>
              <option value="12">Lớp 12</option>
              <option value="11">Lớp 11</option>
              <option value="10">Lớp 10</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Bộ sách:</span>
            <select
              value={filterSeries}
              onChange={(e) => setFilterSeries(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
            >
              <option value="ALL">Tất cả bộ sách</option>
              <option value="KNTT">Kết nối tri thức (KNTT)</option>
              <option value="CTST">Chân trời sáng tạo (CTST)</option>
              <option value="CD">Cánh diều (CD)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. TABLE DANH SÁCH TOÀN BỘ LỚP HỌC */}
      <div className="overflow-x-auto rounded-3xl border border-slate-800 shadow-xl bg-slate-900/60">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
              <th className="py-3.5 px-4">Mã Lớp</th>
              <th className="py-3.5 px-4">Tên Lớp Học</th>
              <th className="py-3.5 px-4">Giáo Viên Phụ Trách</th>
              <th className="py-3.5 px-4">Khối / Bộ Sách</th>
              <th className="py-3.5 px-4">Sĩ Số Học Sinh</th>
              <th className="py-3.5 px-4">Đề Giao / Bảng Tin</th>
              <th className="py-3.5 px-4">Trạng Thái</th>
              <th className="py-3.5 px-4 text-right">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredClassrooms.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  {loading ? "Đang tải dữ liệu lớp học..." : "Không tìm thấy lớp học nào phù hợp điều kiện lọc."}
                </td>
              </tr>
            ) : (
              filteredClassrooms.map((cls) => (
                <tr key={cls.id} className="hover:bg-slate-800/40 transition">
                  {/* Mã Lớp */}
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(cls.classCode)}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-[#00F5D4]/40 text-[#00F5D4] font-mono font-bold text-xs hover:bg-[#00F5D4]/15 transition inline-flex items-center gap-1.5"
                      title="Sao chép mã lớp"
                    >
                      <span>{cls.classCode}</span>
                      <Copy className="w-3 h-3 text-slate-400" />
                    </button>
                  </td>

                  {/* Tên Lớp */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-white max-w-[220px] truncate" title={cls.name}>
                      {cls.name}
                    </div>
                    <div className="text-[10px] text-slate-400 max-w-[220px] truncate">
                      {cls.description || "Không có mô tả"}
                    </div>
                  </td>

                  {/* Giáo Viên */}
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-purple-300">{cls.teacher?.fullName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{cls.teacher?.email}</div>
                  </td>

                  {/* Khối / Sách */}
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-200">Lớp {cls.grade}</span>
                    <span className="text-slate-400 block text-[10px]">{cls.textbookSeries}</span>
                  </td>

                  {/* Sĩ số */}
                  <td className="py-3.5 px-4">
                    <strong className="text-white">{cls.stats.approvedMembers}</strong> chính thức
                    {cls.stats.pendingMembers > 0 && (
                      <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                        +{cls.stats.pendingMembers} chờ
                      </span>
                    )}
                  </td>

                  {/* Đề giao & Bảng tin */}
                  <td className="py-3.5 px-4 text-slate-300">
                    <div>
                      <strong className="text-[#00F5D4]">{cls.stats.assignmentCount}</strong> đề kiểm tra
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {cls.stats.announcementCount} thông báo
                    </div>
                  </td>

                  {/* Trạng thái */}
                  <td className="py-3.5 px-4">
                    {cls.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-bold">
                        Tạm dừng
                      </span>
                    )}
                  </td>

                  {/* Thao tác */}
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      href={`/teacher/classrooms/${cls.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[#00F5D4] text-[11px] font-bold transition"
                      title="Mở chi tiết lớp học"
                    >
                      <span>Xem lớp</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
