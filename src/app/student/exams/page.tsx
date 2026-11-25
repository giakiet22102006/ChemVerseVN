"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck2,
  Clock,
  Award,
  ArrowRight,
  Sparkles,
  BookOpen,
  Calendar,
  AlertCircle,
  FlaskConical,
  Printer,
  Share2,
  Search,
  Check,
  Filter,
  GraduationCap,
} from "lucide-react";
import { ExamExportModal, ExamForExport } from "@/components/exam/ExamExportModal";

interface ExamListItem {
  id: string;
  code: string;
  title: string;
  description: string;
  grade: number;
  durationMinutes: number;
  totalScore: number;
  _count: { questions: number };
  submissions: Array<{
    id: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    timeSpentSeconds: number;
  }>;
}

export default function StudentExamsListPage() {
  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGrade, setSelectedGrade] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // State for Export Modal
  const [exportExamData, setExportExamData] = useState<ExamForExport | null>(null);
  const [exportLoadingId, setExportLoadingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadExams() {
      try {
        const res = await fetch("/api/student/exams", { cache: "no-store" });
        const json = await res.json();
        if (json.ok) {
          setExams(json.exams);
        }
      } finally {
        setLoading(false);
      }
    }
    loadExams();
  }, []);

  // Filter exams by search & grade
  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      const matchSearch =
        exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.description.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchSearch) return false;

      if (selectedGrade === "ALL") return true;
      if (selectedGrade === "TN2025") {
        return exam.title.includes("2025") || exam.code.includes("2025");
      }
      if (["10", "11", "12"].includes(selectedGrade)) {
        return Number(exam.grade) === Number(selectedGrade);
      }

      return false;
    });
  }, [exams, searchQuery, selectedGrade]);

  // Handle Share Link
  const handleShare = (examId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/student/exam/${examId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(examId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Handle Open Export Modal
  const handleOpenExport = async (examId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExportLoadingId(examId);
    try {
      const res = await fetch(`/api/student/exams/${examId}`, { cache: "no-store" });
      const json = await res.json();
      if (json.ok && json.exam) {
        setExportExamData(json.exam);
      } else {
        alert("Không thể tải nội dung đề thi để xuất. Vui lòng thử lại.");
      }
    } catch {
      alert("Đã xảy ra lỗi khi tải đề thi.");
    } finally {
      setExportLoadingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/35 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/40">
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              BỘ ĐỀ THI TỐT NGHIỆP THPT CHUẨN 2025+
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Phòng Luyện Thi &amp; Đánh Giá Năng Lực Chuẩn Bộ GD&amp;ĐT
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Cấu trúc chuẩn 2025 gồm 28 câu trong 50 phút với cơ chế chấm điểm lũy tiến Phần II Đúng/Sai
              và ô trả lời ngắn điền số tối đa 8 ký tự Phần III. Tích hợp AI Trap Detector chỉ rõ bẫy Đúng/Sai,
              hướng dẫn giải theo 4 Định luật Bảo toàn và tính năng <strong className="text-white font-semibold">Xuất đề in ấn A4 / Word chuẩn Bộ</strong>.
            </p>
          </div>
        </div>

        {/* Structure Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="text-[#00F5D4] font-bold block mb-1">PHẦN I (Câu 1 - 18):</span>
            <span className="text-slate-300">18 câu trắc nghiệm 4 phương án A, B, C, D (0.25đ/câu = 4.5đ)</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="text-[#FF2A85] font-bold block mb-1">PHẦN II (Câu 19 - 22):</span>
            <span className="text-slate-300">4 câu Đúng/Sai chùm 4 ý (Chấm lũy tiến: 0.1 - 0.25 - 0.5 - 1.0đ = 4.0đ)</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="text-[#F59E0B] font-bold block mb-1">PHẦN III (Câu 23 - 28):</span>
            <span className="text-slate-300">6 câu trả lời ngắn điền số (Hỗ trợ số âm &amp; thập phân, tối đa 8 ký tự, 0.25đ/câu = 1.5đ)</span>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
          {/* Grade Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "Tất Cả Đề" },
              { id: "TN2025", label: "Chuẩn TN 2025" },
              { id: "12", label: "Lớp 12" },
              { id: "11", label: "Lớp 11" },
              { id: "10", label: "Lớp 10" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedGrade(tab.id)}
                className={`h-9 px-3 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center justify-center whitespace-nowrap ${
                  selectedGrade === tab.id
                    ? "bg-amber-500 text-slate-950 border border-transparent shadow-md shadow-amber-500/20"
                    : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-auto sm:min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm mã đề, chủ đề thi..."
              className="h-9 w-full pl-9 pr-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 outline-none"
            />
          </div>
        </div>
      </section>

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 text-sm">
          <FlaskConical className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
          Đang tải danh sách đề thi chuẩn 2025...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-slate-950/60 rounded-3xl border border-slate-800 space-y-2">
          <p>Không tìm thấy đề thi phù hợp với bộ lọc hiện tại.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedGrade("ALL");
            }}
            className="text-xs text-amber-400 hover:underline cursor-pointer font-bold"
          >
            Xóa bộ lọc để xem tất cả
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredExams.map((exam) => {
            const bestSub = exam.submissions?.[0];
            const isExporting = exportLoadingId === exam.id;

            return (
              <div
                key={exam.id}
                className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-5 group"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold whitespace-nowrap shrink-0">
                      {exam.code}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        {exam.durationMinutes} phút
                      </span>
                      <span>•</span>
                      <span className="whitespace-nowrap">{exam._count?.questions || 28} câu hỏi</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      {exam.description}
                    </p>
                  </div>

                  {/* Submission History badge */}
                  {bestSub ? (
                    <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                          Kết quả lần làm gần nhất:
                        </span>
                        <span className="text-base font-bold text-emerald-400 whitespace-nowrap shrink-0">
                          {bestSub.totalScore.toFixed(2)} / 10.0 đ
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400 border-t border-slate-800 pt-1.5">
                        <span className="whitespace-nowrap">P1: {bestSub.part1Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">P2: {bestSub.part2Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">P3: {bestSub.part3Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">
                          Thời gian: {Math.floor(bestSub.timeSpentSeconds / 60)}p {bestSub.timeSpentSeconds % 60}s
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Bạn chưa làm đề thi này. Hãy thử sức ngay!</span>
                    </div>
                  )}
                </div>

                {/* Actions Grid */}
                <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-2">
                    {/* Nút Xuất & In Đề Thi Chuẩn Bộ */}
                    <button
                      type="button"
                      onClick={(e) => handleOpenExport(exam.id, e)}
                      disabled={isExporting}
                      className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                      title="Xuất file in A4 hoặc tải Word .doc"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>{isExporting ? "Đang Tải..." : "In / Xuất Đề Chuẩn Bộ"}</span>
                    </button>

                    {/* Nút Chia Sẻ Nhanh */}
                    <button
                      type="button"
                      onClick={(e) => handleShare(exam.id, e)}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-cyan-400 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                      title="Sao chép liên kết đề thi"
                    >
                      {copiedId === exam.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Đã Chép</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Chia Sẻ</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Nút Bắt Đầu Làm Bài */}
                  <Link
                    href={`/student/exam/${exam.id}`}
                    className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 group-hover:scale-[1.01]"
                  >
                    <span>{bestSub ? "Làm Lại Đề Thi Này" : "Bắt Đầu Làm Bài Ngay (50 Phút)"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Export Modal */}
      {exportExamData && (
        <ExamExportModal
          exam={exportExamData}
          onClose={() => setExportExamData(null)}
        />
      )}
    </main>
  );
}
