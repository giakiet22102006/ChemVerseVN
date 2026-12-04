"use client";

import React from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Flame,
  Layers,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { AnalyticsData, TeacherAiMessage } from "../_types";
import { HeatmapAiAssistant } from "./HeatmapAiAssistant";

interface HeatmapTabProps {
  analytics: AnalyticsData | null;
  loadingAnalytics: boolean;
  analyticsError: string | null;
  filterGrade: number | undefined;
  onChangeFilterGrade: (grade: number | undefined) => void;
  onRefreshAnalytics: () => void;
  aiAssistant: {
    isOpen: boolean;
    onToggleOpen: () => void;
    messages: TeacherAiMessage[];
    input: string;
    onChangeInput: (val: string) => void;
    loading: boolean;
    error: string | null;
    onSend: (promptText?: string) => void;
    onReset: () => void;
  };
}

export function HeatmapTab({
  analytics,
  loadingAnalytics,
  analyticsError,
  filterGrade,
  onChangeFilterGrade,
  onRefreshAnalytics,
  aiAssistant,
}: HeatmapTabProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      {/* FILTER TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xs font-bold text-slate-300">Lọc theo khối lớp:</span>
          <button
            onClick={() => onChangeFilterGrade(undefined)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filterGrade === undefined
                ? "bg-[#00F5D4] text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            Tất cả khối
          </button>
          {[12, 11, 10].map((grade) => (
            <button
              key={grade}
              onClick={() => onChangeFilterGrade(grade)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                filterGrade === grade
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              Lớp {grade}
            </button>
          ))}
        </div>

        <button
          onClick={onRefreshAnalytics}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingAnalytics ? "animate-spin" : ""}`}
          />
          <span>Cập nhật dữ liệu</span>
        </button>
      </div>

      {analyticsError && (
        <div className="px-4 py-3 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
          {analyticsError}
        </div>
      )}

      {/* TRỢ LÝ AI CỐ VẤN SƯ PHẠM & PHÂN TÍCH LỚP */}
      <HeatmapAiAssistant
        filterGrade={filterGrade}
        isOpen={aiAssistant.isOpen}
        onToggleOpen={aiAssistant.onToggleOpen}
        messages={aiAssistant.messages}
        input={aiAssistant.input}
        onChangeInput={aiAssistant.onChangeInput}
        loading={aiAssistant.loading}
        error={aiAssistant.error}
        onSend={aiAssistant.onSend}
        onReset={aiAssistant.onReset}
      />

      {/* 4 NGUYÊN NHÂN LỖ HỔNG LỚN (MISCONCEPTION CATEGORIES) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-purple-400 shrink-0" />
            Phân Loại 4 Nhóm Lỗ Hổng Kiến Thức Cả Lớp
          </h2>
          <span className="text-xs text-slate-400">
            Tổng hợp từ tất cả các bài làm của học sinh
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {analytics?.misconceptionDistribution.map((cat) => {
            const colorBorder =
              cat.category === "LAB_PRACTICAL"
                ? "border-[#FF2A85]/50 bg-rose-950/20"
                : cat.category === "IUPAC_NOMENCLATURE"
                ? "border-[#00F5D4]/50 bg-cyan-950/20"
                : cat.category === "CONSERVATION_FORMULA"
                ? "border-purple-500/50 bg-purple-950/20"
                : "border-amber-500/50 bg-amber-950/20";

            const badgeColor =
              cat.category === "LAB_PRACTICAL"
                ? "text-[#FF2A85]"
                : cat.category === "IUPAC_NOMENCLATURE"
                ? "text-[#00F5D4]"
                : cat.category === "CONSERVATION_FORMULA"
                ? "text-purple-400"
                : "text-amber-400";

            return (
              <div
                key={cat.category}
                className={`p-4 rounded-2xl border ${colorBorder} space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider ${badgeColor}`}
                  >
                    {cat.label}
                  </span>
                  <span className="text-xl font-black text-white">
                    {cat.percentage}%
                  </span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-[#FF2A85]"
                    style={{ width: `${Math.min(100, cat.percentage)}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {cat.description}
                </p>

                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[10px] text-slate-300">
                  <strong className="text-amber-400 block mb-0.5">
                    Khuyến nghị sư phạm:
                  </strong>
                  {cat.classroomAction}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BẢN ĐỒ NHIỆT THEO CHUYÊN ĐỀ (TOPIC HEATMAP) */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#00F5D4] shrink-0" />
          Bản Đồ Nhiệt Theo Chuyên Đề (Topic Risk Heatmap)
        </h2>

        {!analytics?.topicHeatmap || analytics.topicHeatmap.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có dữ liệu bài làm theo chuyên đề cho khối lớp này. Hãy giao đề kiểm
            tra để hệ thống tổng hợp bản đồ nhiệt.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.topicHeatmap.map((t) => {
              const isCritical = t.riskLevel === "CRITICAL";
              const isWarning = t.riskLevel === "WARNING";

              const badgeBg = isCritical
                ? "bg-rose-500/20 text-[#FF2A85] border-rose-500/40"
                : isWarning
                ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";

              return (
                <div
                  key={t.topicId}
                  className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-slate-950 text-base shadow-md shrink-0"
                        style={{ backgroundColor: t.colorAccent || "#00F5D4" }}
                      >
                        L{t.grade}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-slate-400 truncate">
                          Lớp {t.grade} • {t.topicCode}
                        </div>
                        <div className="text-sm font-bold text-white line-clamp-1">
                          {t.topicTitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeBg}`}
                    >
                      {t.riskLevel === "CRITICAL"
                        ? "BÁO ĐỘNG"
                        : t.riskLevel === "WARNING"
                        ? "CẦN LƯU Ý"
                        : "AN TOÀN"}
                    </span>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Tỷ lệ sai của lớp:</span>
                      <span className="font-bold text-rose-400">{t.errorRate}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isCritical
                            ? "bg-[#FF2A85]"
                            : isWarning
                            ? "bg-amber-400"
                            : "bg-[#00F5D4]"
                        }`}
                        style={{ width: `${t.errorRate}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-slate-300">
                    <span className="text-slate-400">Lỗi chủ yếu: </span>
                    <strong className="text-purple-300">
                      {t.dominantMisconceptionLabel}
                    </strong>
                  </div>

                  <div className="text-[11px] p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300">
                    💡 {t.pedagogicalSuggestion}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* BẢN ĐỒ NHIỆT TỪNG MỆNH ĐỀ (a, b, c, d) CỦA CÂU ĐÚNG/SAI */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#FF2A85] shrink-0" />
              Bản Đồ Nhiệt Từng Mệnh Đề (a, b, c, d) Trong Câu Đúng/Sai
            </h2>
            <p className="text-xs text-slate-400">
              Xác định chính xác từng phát biểu học sinh đang có tỷ lệ sai cao nhất và
              chỉ rõ bẫy lý thuyết
            </p>
          </div>
          <span className="text-xs font-mono text-purple-300 shrink-0">
            Phân tích {analytics?.statementHeatmap.length || 0} mệnh đề
          </span>
        </div>

        {!analytics?.statementHeatmap || analytics.statementHeatmap.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có dữ liệu phân tích mệnh đề Đúng/Sai từ bài nộp của học sinh.
          </div>
        ) : (
          <div className="space-y-3">
            {analytics.statementHeatmap.slice(0, 12).map((st) => {
              const isHigh = st.severity === "HIGH";
              const isMed = st.severity === "MEDIUM";

              return (
                <div
                  key={`${st.questionId}-${st.statementKey}`}
                  className={`p-4 rounded-2xl border transition ${
                    isHigh
                      ? "bg-rose-950/15 border-[#FF2A85]/50"
                      : isMed
                      ? "bg-amber-950/15 border-amber-500/40"
                      : "bg-slate-900/60 border-slate-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-800 text-white whitespace-nowrap">
                        Câu {st.questionNumber}
                        {st.statementKey})
                      </span>
                      <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
                        [{st.examCode}]
                      </span>
                      <span className="text-xs text-purple-300">{st.topicTitle}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                          st.isTrue
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        Đáp án đúng: {st.isTrue ? "ĐÚNG" : "SAI"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        Tỷ lệ học sinh sai:
                      </span>
                      <span
                        className={`text-sm font-mono font-black ${
                          isHigh
                            ? "text-[#FF2A85]"
                            : isMed
                            ? "text-amber-400"
                            : "text-[#00F5D4]"
                        }`}
                      >
                        {st.errorRate}%
                      </span>
                    </div>
                  </div>

                  <div className="text-xs sm:text-sm text-slate-200 mb-3">
                    <ChemFormula content={st.statementText} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                      <span className="text-rose-400 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Phân tích bẫy đề thi:
                      </span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        {st.trapExplanation}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1">
                      <span className="text-[#00F5D4] font-bold flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Giải pháp giảng dạy:
                      </span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        {st.pedagogicalAction}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* DANH SÁCH HỌC SINH CẦN LƯU Ý (AT RISK STUDENTS) */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <span>Học Sinh Cần Phụ Đạo &amp; Bổ Trợ Kiến Thức (Điểm &lt; 6.5)</span>
        </h2>

        {!analytics?.atRiskStudents || analytics.atRiskStudents.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
            Chưa có học sinh nào nằm trong nhóm nguy cơ (Điểm &lt; 6.5) hoặc lớp chưa có
            bài nộp.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full min-w-[640px] text-left text-xs bg-slate-900/80 overflow-hidden">
              <thead className="text-slate-400 border-b border-slate-800 bg-slate-950/60">
                <tr>
                  <th className="px-3 py-3 whitespace-nowrap">Học sinh</th>
                  <th className="px-3 py-3 whitespace-nowrap">Điểm gần nhất</th>
                  <th className="px-3 py-3 whitespace-nowrap">Chuyên đề yếu nhất</th>
                  <th className="px-3 py-3 whitespace-nowrap">Nguyên nhân sai chính</th>
                  <th className="px-3 py-3">Gợi ý hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {analytics.atRiskStudents.map((st) => (
                  <tr key={st.userId} className="text-slate-200">
                    <td className="px-3 py-3">
                      <div className="font-bold text-white">{st.fullName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {st.email}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono font-bold text-[#FF2A85] whitespace-nowrap">
                      {st.latestScore.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-purple-300">
                      {st.weakestTopics.join(", ")}
                    </td>
                    <td className="px-3 py-3 text-amber-300">
                      {st.primaryMisconception}
                    </td>
                    <td className="px-3 py-3 text-slate-300 text-[11px]">
                      {st.recommendedReview}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
