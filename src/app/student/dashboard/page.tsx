"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Cpu,
  FlaskConical,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  BookOpen,
  GitFork,
  FileCheck2,
  Bot,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";
import { PeriodicElementCard } from "@/components/chem/PeriodicElementCard";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { ChemicalRadarChart } from "@/components/chem/ChemicalRadarChart";

interface StudentProfileResponse {
  ok: boolean;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    grade: number;
    textbookSeries: string;
    activeSessionId: string;
    activeDeviceFingerprint: string | null;
  };
  topics: Array<{
    id: string;
    code: string;
    atomicNumber: number;
    elementSymbol: string;
    atomicMass: string;
    title: string;
    grade: number;
    textbookSeries: string;
    colorAccent: string;
    description: string;
    iupacTermsJson: string;
    _count?: { lessons: number; questions: number };
  }>;
  exams: Array<{
    id: string;
    code: string;
    title: string;
    durationMinutes: number;
    totalScore: number;
    _count: { questions: number };
    submissions?: Array<{
      id: string;
      totalScore: number;
      submittedAt: string;
    }>;
  }>;
  submissions: Array<{
    id: string;
    examId: string;
    totalScore: number;
    part1Score: number;
    part2Score: number;
    part3Score: number;
    submittedAt: string;
    exam?: { code: string; title: string };
  }>;
  recentSessions: Array<{
    id: string;
    sessionId: string;
    deviceName: string;
    browser: string;
    os: string;
    ipAddress: string;
    status: string;
    loginAt: string;
    revokedByDevice: string | null;
  }>;
}

function StudentDashboardContent() {
  const searchParams = useSearchParams();
  const forbiddenPortal = searchParams.get("forbiddenPortal");

  const [data, setData] = useState<StudentProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [rbacTestResult, setRbacTestResult] = useState<string | null>(null);

  // Grade & Textbook Selection
  const [selectedGrade, setSelectedGrade] = useState<number>(12);
  const [selectedTextbook, setSelectedTextbook] = useState<string>("KNTT");
  const [savingPrefs, setSavingPrefs] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/profile", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) {
        setData(json);
        setSelectedGrade(json.user.grade || 12);
        setSelectedTextbook(json.user.textbookSeries || "KNTT");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpdatePreferences = async (newGrade: number, newTextbook: string) => {
    setSelectedGrade(newGrade);
    setSelectedTextbook(newTextbook);
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade: newGrade, textbookSeries: newTextbook }),
      });
      const json = await res.json();
      if (json.ok && data) {
        setData({
          ...data,
          user: {
            ...data.user,
            grade: newGrade,
            textbookSeries: newTextbook,
          },
        });
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  const testCrossRoleApi = async (endpoint: string) => {
    const res = await fetch(endpoint, { cache: "no-store" });
    const json = await res.json();
    setRbacTestResult(
      `[GET ${endpoint}] -> HTTP ${res.status}: ${json.code || "OK"} — ${
        json.error || "Truy cập hợp lệ (token.sessionId === user.activeSessionId)"
      }`
    );
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center text-slate-400 text-sm">
        <FlaskConical className="w-8 h-8 text-[#00F5D4] animate-bounce mx-auto mb-3" />
        Đang khởi tạo không gian Molecular Lab của Học sinh...
      </div>
    );
  }

  // Filter topics based on grade
  const filteredTopics = (data?.topics || []).filter((t) => t.grade === selectedGrade);

  // Latest exam score if any
  const latestSub = data?.submissions?.[0];
  const radarScores = latestSub
    ? {
        iupacTheory: Math.round((latestSub.part1Score / 4.5) * 100),
        conservationCalc: Math.round((latestSub.part3Score / 1.5) * 100),
        labPractical: Math.round(((latestSub.totalScore || 8) / 10) * 95),
        trueFalseHandling: Math.round((latestSub.part2Score / 4.0) * 100),
      }
    : {
        iupacTheory: 88,
        conservationCalc: 75,
        labPractical: 84,
        trueFalseHandling: 80,
      };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {forbiddenPortal && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-500/15 border border-[#FF2A85]/50 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-[#FF2A85] shrink-0" />
          <span>
            <strong>Middleware RBAC Guard:</strong> Tài khoản Học sinh (<code>STUDENT</code>) không được phép truy cập phân luồng <code>{forbiddenPortal}</code>. Hệ thống đã chuyển hướng an toàn về bảng điều khiển của bạn.
          </span>
        </div>
      )}

      {/* Header Profile & Single-Device Lock Status */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-[#00F5D4]/35 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
              <ShieldCheck className="w-3.5 h-3.5" />
              STUDENT PORTAL (/student/*) • SINGLE-DEVICE ACTIVE
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Xin chào, {data?.user.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Gmail xác thực: <strong className="text-[#00F5D4]">{data?.user.email}</strong> • Đang học:{" "}
              <strong className="text-white">Lớp {selectedGrade}</strong> • Bộ sách{" "}
              <strong className="text-white">
                {selectedTextbook === "KNTT"
                  ? "Kết nối tri thức"
                  : selectedTextbook === "CTST"
                  ? "Chân trời sáng tạo"
                  : "Cánh diều"}
              </strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs font-mono space-y-1 max-w-md">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Cpu className="w-4 h-4" />
              PHIÊN ĐỘC QUYỀN ĐANG HOẠT ĐỘNG:
            </div>
            <div className="text-slate-300 truncate">
              sessionId: <span className="text-[#00F5D4]">{data?.user.activeSessionId}</span>
            </div>
            <div className="text-slate-400 truncate">
              Device: <span className="text-[#F59E0B]">{data?.user.activeDeviceFingerprint}</span>
            </div>
          </div>
        </div>

        {/* BỘ CHỌN KHỐI LỚP & BỘ SÁCH GIÁO KHOA */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Filter className="w-4 h-4 text-[#00F5D4]" />
            <span>Tùy chỉnh Lộ trình Học tập (GDPT 2018):</span>
            {savingPrefs && (
              <span className="text-[11px] text-[#00F5D4] animate-pulse">Đang lưu...</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Chọn Khối Lớp */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-400 px-2.5 font-mono text-[11px]">KHỐI LỚP:</span>
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleUpdatePreferences(g, selectedTextbook)}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    selectedGrade === g
                      ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Lớp {g}
                </button>
              ))}
            </div>

            {/* Chọn Bộ Sách */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <span className="text-slate-400 px-2.5 font-mono text-[11px]">BỘ SÁCH:</span>
              {[
                { code: "KNTT", label: "Kết nối tri thức" },
                { code: "CTST", label: "Chân trời sáng tạo" },
                { code: "CD", label: "Cánh diều" },
              ].map((book) => (
                <button
                  key={book.code}
                  type="button"
                  onClick={() => handleUpdatePreferences(selectedGrade, book.code)}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer text-xs ${
                    selectedTextbook === book.code
                      ? "bg-[#8B5CF6] text-white font-bold shadow-md shadow-[#8B5CF6]/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {book.code}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Nút kiểm thử RBAC & Session Verification */}
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <KeyRound className="w-3.5 h-3.5 text-[#00F5D4]" />
              Kiểm thử bảo mật Single-Device RBAC:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => testCrossRoleApi("/api/student/profile")}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold cursor-pointer"
              >
                /api/student/profile (200)
              </button>
              <button
                type="button"
                onClick={() => testCrossRoleApi("/api/teacher/overview")}
                className="px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 text-[11px] font-bold cursor-pointer"
              >
                /api/teacher/overview (Chặn 403)
              </button>
              <button
                type="button"
                onClick={() => testCrossRoleApi("/api/admin/security")}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer"
              >
                /api/admin/security (Chặn 403)
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await fetch("/api/auth/session/simulate-concurrent-login", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: data?.user.email }),
                    });
                  } catch {
                    // ignore
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-[#FF2A85]/20 hover:bg-[#FF2A85]/30 border border-[#FF2A85]/60 text-[#FF2A85] text-[11px] font-black cursor-pointer flex items-center gap-1 shadow-sm shadow-[#FF2A85]/20"
                title="Mô phỏng thiết bị 2 đăng nhập -> Kiểm thử cảnh báo đỏ và ngắt phiên tức thời"
              >
                <ShieldAlert className="w-3 h-3 text-[#FF2A85]" />
                Simulate Concurrent Login (Đá phiên)
              </button>
            </div>
          </div>
          {rbacTestResult && (
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-[#00F5D4]">
              {rbacTestResult}
            </div>
          )}
        </div>
      </section>

      {/* 4 QUICK ACTION HUB CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/student/reaction-chains"
          className="group lab-glass-card rounded-2xl p-5 border border-sky-500/30 hover:border-sky-400/60 transition-all hover:-translate-y-1 block"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center text-sky-400 mb-3 group-hover:scale-110 transition">
            <GitFork className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-sky-300 flex items-center justify-between">
            <span>Sơ Đồ Chuỗi Phản Ứng</span>
            <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Sơ đồ nút động tra cứu phương trình hóa học hữu cơ/vô cơ, điều kiện xúc tác &amp; hiện tượng.
          </p>
        </Link>

        <Link
          href="/student/exams"
          className="group lab-glass-card rounded-2xl p-5 border border-amber-500/30 hover:border-amber-400/60 transition-all hover:-translate-y-1 block"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-3 group-hover:scale-110 transition">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-amber-300 flex items-center justify-between">
            <span>Thi Thử THPT 2025+</span>
            <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            28 câu 50 phút chuẩn 3 phần Bộ GD&amp;ĐT: Lũy tiến Đúng/Sai &amp; AI Trap Detector.
          </p>
        </Link>

        <Link
          href="/student/virtual-lab"
          className="group lab-glass-card rounded-2xl p-5 border border-emerald-500/30 hover:border-emerald-400/60 transition-all hover:-translate-y-1 block"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-3 group-hover:scale-110 transition">
            <FlaskConical className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-emerald-300 flex items-center justify-between">
            <span>Phòng Thí Nghiệm Ảo</span>
            <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Mô phỏng ống nghiệm nhỏ giọt dung dịch, đồ thị biến thiên kết tủa động &amp; ion thu gọn.
          </p>
        </Link>

        <Link
          href="/student/ai-tutor"
          className="group lab-glass-card rounded-2xl p-5 border border-purple-500/30 hover:border-purple-400/60 transition-all hover:-translate-y-1 block"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-center text-purple-400 mb-3 group-hover:scale-110 transition">
            <Bot className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-purple-300 flex items-center justify-between">
            <span>Gia Sư Socratic AI</span>
            <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition -translate-x-1 group-hover:translate-x-0" />
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Gợi mở giải toán theo 4 Định luật Bảo toàn &amp; Cân bằng oxi hóa - khử tự động.
          </p>
        </Link>
      </section>

      {/* RADAR CHART NĂNG LỰC HÓA HỌC */}
      <ChemicalRadarChart competencies={radarScores} />

      {/* TIẾN ĐỘ CHUẨN ĐỘ BURETTE */}
      <TitrationBuretteProgressBar
        answeredCount={latestSub ? Math.round((latestSub.totalScore / 10) * 28) : 22}
        totalQuestions={28}
      />

      {/* LỘ TRÌNH ÔN TẬP CHUYÊN ĐỀ HÓA HỌC (THEO KHỐI LỚP ĐƯỢC CHỌN) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#00F5D4]" />
              Lộ Trình Chuyên Đề Hóa Học — Lớp {selectedGrade} ({filteredTopics.length} Chuyên đề)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Thiết kế dạng ô nguyên tố Bảng tuần hoàn kết hợp danh pháp thay thế IUPAC mới
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 hidden sm:block">
            <ChemFormula content="$\ce{CuSO4.5H2O} \quad \text{IUPAC 2025}$" />
          </span>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs">
            Chưa có chuyên đề cho khối lớp này. Vui lòng chuyển sang Lớp 10, 11 hoặc 12.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredTopics.map((topic) => (
              <PeriodicElementCard
                key={topic.id}
                atomicNumber={topic.atomicNumber}
                elementSymbol={topic.elementSymbol}
                atomicMass={topic.atomicMass}
                title={topic.title}
                grade={topic.grade}
                textbookSeries={topic.textbookSeries}
                colorAccent={topic.colorAccent}
                iupacTerms={JSON.parse(topic.iupacTermsJson || "[]")}
              />
            ))}
          </div>
        )}
      </section>

      {/* NHẬT KÝ PHIÊN ĐĂNG NHẬP (SESSION LOG) */}
      <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">
            Nhật Ký Phiên Đăng Nhập Cá Nhân (SessionLog)
          </h3>
          <button
            type="button"
            onClick={loadProfile}
            className="inline-flex items-center gap-1.5 text-xs text-[#00F5D4] font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 pr-4">Thiết bị / Trình duyệt</th>
                <th className="py-2.5 pr-4">Hệ điều hành</th>
                <th className="py-2.5 pr-4">IP</th>
                <th className="py-2.5 pr-4">Thời điểm đăng nhập</th>
                <th className="py-2.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data?.recentSessions.map((s) => (
                <tr key={s.id} className="text-slate-200">
                  <td className="py-3 pr-4 font-semibold">{s.deviceName}</td>
                  <td className="py-3 pr-4 text-slate-400">{s.os}</td>
                  <td className="py-3 pr-4 font-mono text-[#F59E0B]">{s.ipAddress}</td>
                  <td className="py-3 pr-4 font-mono text-slate-400">
                    {new Date(s.loginAt).toLocaleString("vi-VN")}
                  </td>
                  <td className="py-3">
                    {s.status === "ACTIVE" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                        <CheckCircle2 className="w-3 h-3" /> ACTIVE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-mono">
                        {s.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Đang tải...</div>}>
      <StudentDashboardContent />
    </Suspense>
  );
}
