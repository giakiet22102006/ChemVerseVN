"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

interface ExamListItem {
  id: string;
  code: string;
  title: string;
  description: string;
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

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/40">
              <FileCheck2 className="w-3.5 h-3.5" />
              BỘ ĐỀ THI TỐT NGHIỆP THPT CHUẨN 2025+
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Phòng Luyện Thi &amp; Đánh Giá Năng Lực Chuẩn Bộ GD&amp;ĐT
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Cấu trúc chuẩn 2025 gồm 28 câu trong 50 phút với cơ chế chấm điểm lũy tiến Phần II Đúng/Sai
              và ô trả lời ngắn điền số tối đa 4 ký tự Phần III. Tích hợp AI Trap Detector chỉ rõ bẫy Đúng/Sai
              và hướng dẫn giải theo 4 Định luật Bảo toàn.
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
            <span className="text-slate-300">6 câu trả lời ngắn điền số (Tối đa 4 ký tự số, 0.25đ/câu = 1.5đ)</span>
          </div>
        </div>
      </section>

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 text-sm">
          <FlaskConical className="w-8 h-8 text-amber-400 animate-spin mx-auto mb-3" />
          Đang tải danh sách đề thi chuẩn 2025...
        </div>
      ) : exams.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-slate-950/60 rounded-3xl border border-slate-800">
          Chưa có đề thi được xuất bản.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {exams.map((exam) => {
            const bestSub = exam.submissions?.[0];

            return (
              <div
                key={exam.id}
                className="lab-glass-card rounded-3xl p-6 sm:p-7 border border-slate-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-6 group"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
                      {exam.code}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        {exam.durationMinutes} phút
                      </span>
                      <span>•</span>
                      <span>{exam._count?.questions || 28} câu hỏi</span>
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
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-emerald-400" />
                          Kết quả lần làm gần nhất:
                        </span>
                        <span className="text-base font-bold text-emerald-400">
                          {bestSub.totalScore.toFixed(2)} / 10.0 đ
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-t border-slate-800 pt-1.5">
                        <span>P1: {bestSub.part1Score.toFixed(2)}đ</span>
                        <span>P2: {bestSub.part2Score.toFixed(2)}đ</span>
                        <span>P3: {bestSub.part3Score.toFixed(2)}đ</span>
                        <span>
                          Thời gian: {Math.floor(bestSub.timeSpentSeconds / 60)}p {bestSub.timeSpentSeconds % 60}s
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                      <span>Bạn chưa làm đề thi này. Hãy thử sức ngay!</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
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
    </main>
  );
}
