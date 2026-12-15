"use client";

import React from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Flame,
  Layers,
  Lightbulb,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import { resolveThemeAccent } from "@/lib/theme-accents";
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

/** Accessible light-mode mastery ramp (errorRate: high -> danger/phenol, medium -> warning, low-moderate -> accent, low -> success) */
function getMasteryRamp(errorRate: number) {
  if (errorRate >= 50) {
    return {
      cellBg: "bg-phenol-soft border-phenol/30",
      badge: "bg-phenol-soft text-phenol-ink border-phenol/30",
      text: "text-phenol-ink",
      bar: "bg-phenol",
      label: "Báo động",
    };
  }
  if (errorRate >= 30) {
    return {
      cellBg: "bg-warning-soft border-warning/30",
      badge: "bg-warning-soft text-warning-ink border-warning/30",
      text: "text-warning-ink",
      bar: "bg-warning",
      label: "Cần lưu ý",
    };
  }
  if (errorRate >= 15) {
    return {
      cellBg: "bg-accent-soft border-accent/25",
      badge: "bg-accent-soft text-accent-ink border-accent/25",
      text: "text-accent-ink",
      bar: "bg-accent",
      label: "Ổn định",
    };
  }
  return {
    cellBg: "bg-success-soft border-success/30",
    badge: "bg-success-soft text-success-ink border-success/30",
    text: "text-success-ink",
    bar: "bg-success",
    label: "Thành thạo",
  };
}

function getCategoryStyle(category: string) {
  switch (category) {
    case "LAB_PRACTICAL":
      return {
        card: "bg-phenol-soft/60 border-phenol/25",
        badge: "text-phenol-ink",
        bar: "bg-phenol",
      };
    case "IUPAC_NOMENCLATURE":
      return {
        card: "bg-copper-soft/60 border-copper/25",
        badge: "text-copper-ink",
        bar: "bg-copper",
      };
    case "CONSERVATION_FORMULA":
      return {
        card: "bg-accent-soft/60 border-accent/25",
        badge: "text-accent-ink",
        bar: "bg-accent",
      };
    default:
      return {
        card: "bg-warning-soft/60 border-warning/25",
        badge: "text-warning-ink",
        bar: "bg-warning",
      };
  }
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
    <div className="space-y-8 animate-panel-in">
      {/* FILTER TOOLBAR */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-ink">Lọc theo khối lớp:</span>
          <div
            role="tablist"
            aria-label="Lọc khối lớp"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterGrade === undefined}
              onClick={() => onChangeFilterGrade(undefined)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterGrade === undefined
                  ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              Tất cả khối
            </button>
            {[12, 11, 10].map((grade) => (
              <button
                key={grade}
                type="button"
                role="tab"
                aria-selected={filterGrade === grade}
                onClick={() => onChangeFilterGrade(grade)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  filterGrade === grade
                    ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                    : "text-ink-secondary hover:text-ink border border-transparent"
                }`}
              >
                Lớp {grade}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Mastery Ramp Legend */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-ink-secondary">
            <span className="px-2 py-0.5 rounded-md bg-phenol-soft text-phenol-ink border border-phenol/25 font-medium">
              Sai ≥ 50%
            </span>
            <span className="px-2 py-0.5 rounded-md bg-warning-soft text-warning-ink border border-warning/25 font-medium">
              30–49%
            </span>
            <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/25 font-medium">
              15–29%
            </span>
            <span className="px-2 py-0.5 rounded-md bg-success-soft text-success-ink border border-success/25 font-medium">
              &lt; 15%
            </span>
          </div>

          <button
            type="button"
            onClick={onRefreshAnalytics}
            className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-accent ${loadingAnalytics ? "animate-spin" : ""}`}
            />
            <span>Cập nhật dữ liệu</span>
          </button>
        </div>
      </div>

      {analyticsError && (
        <div className="px-4 py-3 rounded-2xl bg-phenol-soft border border-phenol/30 text-sm text-phenol-ink">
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
          <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-accent shrink-0" />
            <span>Phân loại 4 nhóm lỗ hổng kiến thức cả lớp</span>
          </h2>
          <span className="text-sm text-ink-muted">
            Tổng hợp từ tất cả bài làm của học sinh
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {analytics?.misconceptionDistribution.map((cat) => {
            const style = getCategoryStyle(cat.category);

            return (
              <div
                key={cat.category}
                className={`p-5 rounded-2xl border ${style.card} space-y-3 flex flex-col justify-between`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-sm font-semibold ${style.badge}`}>
                      {cat.label}
                    </span>
                    <span className="font-display text-xl font-bold text-ink tabular-nums shrink-0">
                      {cat.percentage}%
                    </span>
                  </div>

                  <div className="w-full bg-surface/90 border border-line rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${style.bar}`}
                      style={{ width: `${Math.min(100, cat.percentage)}%` }}
                    />
                  </div>

                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-surface border border-line text-xs text-ink-secondary">
                  <strong className="text-ink font-semibold block mb-0.5">
                    Khuyến nghị sư phạm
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
        <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
          <Layers className="w-5 h-5 text-accent shrink-0" />
          <span>Bản đồ nhiệt theo chuyên đề</span>
        </h2>

        {!analytics?.topicHeatmap || analytics.topicHeatmap.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-ink-secondary">
            Chưa có dữ liệu bài làm theo chuyên đề cho khối lớp này. Hãy giao đề kiểm
            tra để hệ thống tổng hợp bản đồ nhiệt.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.topicHeatmap.map((t) => {
              const ramp = getMasteryRamp(t.errorRate);
              const topicAccent = resolveThemeAccent(t.colorAccent);

              return (
                <div
                  key={t.topicId}
                  className="surface-card p-5 hover:border-line-strong transition-colors space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm border shrink-0 tabular-nums"
                        style={{
                          backgroundColor: topicAccent.soft,
                          color: topicAccent.ink,
                          borderColor: `${topicAccent.fill}40`,
                        }}
                      >
                        L{t.grade}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-ink-muted truncate tabular-nums">
                          Lớp {t.grade} · {t.topicCode}
                        </div>
                        <div className="text-sm font-semibold text-ink line-clamp-1">
                          {t.topicTitle}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ramp.badge}`}
                    >
                      {t.riskLevel === "CRITICAL"
                        ? "Báo động"
                        : t.riskLevel === "WARNING"
                        ? "Cần lưu ý"
                        : ramp.label}
                    </span>
                  </div>

                  {/* Light-mode color-coded mastery cell */}
                  <div className={`p-3 rounded-xl border ${ramp.cellBg} space-y-2`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-ink-secondary font-medium">
                        Tỷ lệ sai của lớp
                      </span>
                      <span className={`font-display font-bold text-sm tabular-nums ${ramp.text}`}>
                        {t.errorRate}%
                      </span>
                    </div>
                    <div className="w-full bg-surface/90 rounded-full h-2 overflow-hidden border border-line/60">
                      <div
                        className={`h-full rounded-full ${ramp.bar}`}
                        style={{ width: `${Math.min(100, t.errorRate)}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-ink-secondary">
                    <span>Lỗi chủ yếu: </span>
                    <strong className="font-semibold text-ink">
                      {t.dominantMisconceptionLabel}
                    </strong>
                  </div>

                  <div className="text-xs p-3 rounded-xl bg-subtle/70 border border-line text-ink-secondary flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                    <span>{t.pedagogicalSuggestion}</span>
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
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <Flame className="w-5 h-5 text-phenol shrink-0" />
              <span>Bản đồ nhiệt từng mệnh đề (a, b, c, d) câu Đúng/Sai</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-0.5">
              Xác định phát biểu học sinh sai nhiều nhất và chỉ rõ bẫy lý thuyết
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-subtle border border-line text-ink-secondary shrink-0 tabular-nums">
            Phân tích {analytics?.statementHeatmap.length || 0} mệnh đề
          </span>
        </div>

        {!analytics?.statementHeatmap || analytics.statementHeatmap.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-ink-secondary">
            Chưa có dữ liệu phân tích mệnh đề Đúng/Sai từ bài nộp của học sinh.
          </div>
        ) : (
          <div className="space-y-3">
            {analytics.statementHeatmap.slice(0, 12).map((st) => {
              const ramp = getMasteryRamp(st.errorRate);

              return (
                <div
                  key={`${st.questionId}-${st.statementKey}`}
                  className={`p-5 rounded-2xl border transition-colors ${ramp.cellBg}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-surface border border-line text-ink whitespace-nowrap tabular-nums">
                        Câu {st.questionNumber}
                        {st.statementKey})
                      </span>
                      <span className="text-xs font-code text-ink-muted whitespace-nowrap">
                        {st.examCode}
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">
                        {st.topicTitle}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${
                          st.isTrue
                            ? "bg-success-soft text-success-ink border-success/25"
                            : "bg-phenol-soft text-phenol-ink border-phenol/25"
                        }`}
                      >
                        Đáp án đúng: {st.isTrue ? "Đúng" : "Sai"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-ink-secondary">
                        Tỷ lệ học sinh sai:
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg bg-surface border border-line text-sm font-display font-bold tabular-nums ${ramp.text}`}
                      >
                        {st.errorRate}%
                      </span>
                    </div>
                  </div>

                  <div className="text-sm text-ink mb-3 leading-relaxed">
                    <ChemFormula content={st.statementText} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-surface border border-line space-y-1">
                      <span className="text-phenol-ink font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-phenol" />
                        <span>Phân tích bẫy đề thi</span>
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
                        {st.trapExplanation}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface border border-line space-y-1">
                      <span className="text-copper-ink font-semibold flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-copper" />
                        <span>Giải pháp giảng dạy</span>
                      </span>
                      <p className="text-ink-secondary leading-relaxed">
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
        <h2 className="font-display text-xl font-bold text-ink flex flex-wrap items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning shrink-0" />
          <span>Học sinh cần phụ đạo &amp; bổ trợ kiến thức (Điểm &lt; 6.5)</span>
        </h2>

        {!analytics?.atRiskStudents || analytics.atRiskStudents.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-ink-secondary">
            Chưa có học sinh nào nằm trong nhóm nguy cơ (Điểm &lt; 6.5) hoặc lớp chưa có
            bài nộp.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-subtle text-ink-secondary border-b border-line text-xs font-semibold">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Học sinh</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Điểm gần nhất</th>
                  <th className="px-4 py-3 whitespace-nowrap">Chuyên đề yếu nhất</th>
                  <th className="px-4 py-3 whitespace-nowrap">Nguyên nhân sai chính</th>
                  <th className="px-4 py-3">Gợi ý hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {analytics.atRiskStudents.map((st) => (
                  <tr
                    key={st.userId}
                    className="text-ink hover:bg-subtle/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{st.fullName}</div>
                      <div className="text-xs text-ink-muted">{st.email}</div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-phenol-soft text-phenol-ink border border-phenol/25 font-semibold tabular-nums">
                        {st.latestScore.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-secondary font-medium">
                      {st.weakestTopics.join(", ")}
                    </td>
                    <td className="px-4 py-3 text-warning-ink font-medium">
                      {st.primaryMisconception}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary text-xs">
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
