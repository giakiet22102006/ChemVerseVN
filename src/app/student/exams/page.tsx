"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck2,
  Clock,
  Award,
  ArrowRight,
  AlertCircle,
  Loader2,
  Printer,
  Share2,
  Search,
  Check,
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

  const handleShare = (examId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/student/exam/${examId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(examId);
    setTimeout(() => setCopiedId(null), 2000);
  };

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
      <section className="bg-surface rounded-3xl p-6 sm:p-8 border border-line space-y-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20">
            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
            Bộ đề thi tốt nghiệp THPT chuẩn 2025
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Phòng luyện thi &amp; đánh giá năng lực chuẩn Bộ GD&amp;ĐT
          </h1>
          <p className="text-sm text-ink-secondary max-w-3xl leading-relaxed">
            Cấu trúc 2025 gồm 28 câu trong 50 phút với cơ chế chấm điểm lũy tiến Phần II Đúng/Sai và
            ô trả lời ngắn điền số tối đa 8 ký tự Phần III. Tích hợp phân tích bẫy Đúng/Sai, hướng
            dẫn giải theo 4 định luật bảo toàn và{" "}
            <strong className="text-ink font-semibold">xuất đề in A4 / Word chuẩn Bộ</strong>.
          </p>
        </div>

        {/* Structure Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-line text-xs">
          <div className="p-3.5 rounded-xl bg-subtle border border-line">
            <span className="text-accent-ink font-semibold block mb-1 tabular-nums">
              Phần I (Câu 1 – 18)
            </span>
            <span className="text-ink-secondary">
              18 câu trắc nghiệm 4 phương án A, B, C, D (0,25đ/câu = 4,5đ)
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-subtle border border-line">
            <span className="text-phenol-ink font-semibold block mb-1 tabular-nums">
              Phần II (Câu 19 – 22)
            </span>
            <span className="text-ink-secondary">
              4 câu Đúng/Sai chùm 4 ý (lũy tiến: 0,1 – 0,25 – 0,5 – 1,0đ = 4,0đ)
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-subtle border border-line">
            <span className="text-warning-ink font-semibold block mb-1 tabular-nums">
              Phần III (Câu 23 – 28)
            </span>
            <span className="text-ink-secondary">
              6 câu trả lời ngắn điền số (hỗ trợ số âm &amp; thập phân, tối đa 8 ký tự = 1,5đ)
            </span>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-line">
          <div
            role="tablist"
            aria-label="Lọc đề thi theo khối lớp"
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-subtle border border-line"
          >
            {[
              { id: "ALL", label: "Tất cả đề" },
              { id: "TN2025", label: "Chuẩn TN 2025" },
              { id: "12", label: "Lớp 12" },
              { id: "11", label: "Lớp 11" },
              { id: "10", label: "Lớp 10" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selectedGrade === tab.id}
                onClick={() => setSelectedGrade(tab.id)}
                className={`h-9 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center whitespace-nowrap ${
                  selectedGrade === tab.id
                    ? "bg-accent text-white"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-auto sm:min-w-[260px]">
            <Search className="w-4 h-4 text-ink-muted shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đề, chủ đề thi..."
              className="h-10 w-full pl-9 pr-3 rounded-xl bg-surface border border-line-strong text-sm text-ink placeholder:text-ink-muted focus:border-accent outline-none transition-colors"
            />
          </div>
        </div>
      </section>

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="p-16 text-center text-ink-secondary text-sm">
          <Loader2 className="w-7 h-7 text-accent animate-spin mx-auto mb-3" />
          Đang tải danh sách đề thi chuẩn 2025...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="p-12 text-center text-ink-secondary bg-surface rounded-3xl border border-line space-y-3">
          <p className="text-sm">Không tìm thấy đề thi phù hợp với bộ lọc hiện tại.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedGrade("ALL");
            }}
            className="text-sm text-accent hover:text-accent-hover hover:underline cursor-pointer font-semibold"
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
                className="bg-surface rounded-3xl p-6 sm:p-7 border border-line hover:border-line-strong transition-colors flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-accent-soft border border-accent/25 text-accent-ink font-code text-xs font-semibold whitespace-nowrap shrink-0">
                      {exam.code}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                        {exam.durationMinutes} phút
                      </span>
                      <span>•</span>
                      <span className="whitespace-nowrap">
                        {exam._count?.questions || 28} câu hỏi
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">{exam.title}</h2>
                    <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">
                      {exam.description}
                    </p>
                  </div>

                  {bestSub ? (
                    <div className="p-4 rounded-2xl bg-success-soft/60 border border-success/25 text-xs space-y-2 tabular-nums">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ink-secondary font-medium flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-success shrink-0" />
                          Kết quả lần làm gần nhất
                        </span>
                        <span className="font-display text-base font-bold text-success-ink whitespace-nowrap shrink-0">
                          {bestSub.totalScore.toFixed(2)} / 10.0 đ
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-secondary border-t border-success/20 pt-2">
                        <span className="whitespace-nowrap">P1: {bestSub.part1Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">P2: {bestSub.part2Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">P3: {bestSub.part3Score.toFixed(2)}đ</span>
                        <span className="whitespace-nowrap">
                          Thời gian: {Math.floor(bestSub.timeSpentSeconds / 60)}p{" "}
                          {bestSub.timeSpentSeconds % 60}s
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-subtle border border-line text-xs text-ink-secondary flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-ink-muted shrink-0" />
                      <span>Bạn chưa làm đề thi này.</span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-4 border-t border-line">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleOpenExport(exam.id, e)}
                      disabled={isExporting}
                      className="btn-secondary flex-1 !min-h-10 !py-2 !px-3 text-xs"
                      title="Xuất file in A4 hoặc tải Word .doc"
                    >
                      <Printer className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
                      <span>{isExporting ? "Đang tải..." : "In / Xuất đề chuẩn Bộ"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleShare(exam.id, e)}
                      className="btn-secondary !min-h-10 !py-2 !px-3 text-xs shrink-0"
                      title="Sao chép liên kết đề thi"
                    >
                      {copiedId === exam.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-success shrink-0" />
                          <span className="text-success-ink">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5 text-ink-secondary shrink-0" />
                          <span>Chia sẻ</span>
                        </>
                      )}
                    </button>
                  </div>

                  <Link href={`/student/exam/${exam.id}`} className="btn-primary w-full text-sm">
                    <span>
                      {bestSub
                        ? "Làm lại đề thi này"
                        : `Bắt đầu làm bài (${exam.durationMinutes || 50} phút)`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {exportExamData && (
        <ExamExportModal exam={exportExamData} onClose={() => setExportExamData(null)} />
      )}
    </main>
  );
}
