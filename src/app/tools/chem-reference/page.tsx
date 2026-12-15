"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  CheckCircle2,
  ChevronLeft,
  Droplets,
  FlaskConical,
  Info,
  AlertTriangle,
  Zap,
} from "lucide-react";
import {
  ANIONS,
  AnionInfo,
  CATIONS,
  CationInfo,
  getSolubility,
  REDOX_SERIES,
  RedoxCouple,
  simulateAlphaRule,
  calculateGalvanicCell,
  SolubilityCell,
} from "@/lib/chem-data/solubility-electrochem";
import { ChemFormula } from "@/components/chem/ChemFormula";

const formatPotential = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}V`;

export default function ChemReferencePage() {
  const [activeTab, setActiveTab] = useState<"solubility" | "electrochem">("solubility");

  // State cho Bảng tính tan
  const [selectedCell, setSelectedCell] = useState<{
    cation: CationInfo;
    anion: AnionInfo;
    data: SolubilityCell;
  } | null>(() => {
    const ag = CATIONS.find((c) => c.formula === "Ag+");
    const cl = ANIONS.find((a) => a.formula === "Cl-");
    if (ag && cl) {
      return { cation: ag, anion: cl, data: getSolubility(ag, cl) };
    }
    return null;
  });
  const [filterPrecipitatesOnly, setFilterPrecipitatesOnly] = useState(false);

  // State cho Quy tắc Alpha & Pin Galvani
  const [alphaCoupleA, setAlphaCoupleA] = useState<RedoxCouple>(
    REDOX_SERIES.find((r) => r.id === "Fe2") || REDOX_SERIES[7]
  );
  const [alphaCoupleB, setAlphaCoupleB] = useState<RedoxCouple>(
    REDOX_SERIES.find((r) => r.id === "Cu") || REDOX_SERIES[12]
  );

  const [galvanicAnode, setGalvanicAnode] = useState<RedoxCouple>(
    REDOX_SERIES.find((r) => r.id === "Zn") || REDOX_SERIES[5]
  );
  const [galvanicCathode, setGalvanicCathode] = useState<RedoxCouple>(
    REDOX_SERIES.find((r) => r.id === "Cu") || REDOX_SERIES[12]
  );

  const alphaResult = useMemo(
    () => simulateAlphaRule(alphaCoupleA, alphaCoupleB),
    [alphaCoupleA, alphaCoupleB]
  );

  const galvanicResult = useMemo(
    () => calculateGalvanicCell(galvanicAnode, galvanicCathode),
    [galvanicAnode, galvanicCathode]
  );

  return (
    <div className="min-h-screen bg-canvas text-ink pb-24">
      {/* Top Header */}
      <div className="border-b border-line bg-surface pt-5 pb-4">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="p-2.5 shrink-0 rounded-xl bg-subtle hover:bg-line/70 border border-line text-ink-secondary hover:text-ink transition-colors"
              title="Quay lại trang chủ"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink flex flex-wrap items-center gap-2.5">
                <span>Sổ tay tra cứu hóa học tương tác</span>
                <span className="font-sans text-xs px-3 py-1 rounded-full bg-accent-soft text-accent-ink border border-accent/20 font-semibold whitespace-nowrap">
                  GDPT 2018
                </span>
              </h1>
              <p className="text-sm text-ink-secondary mt-1">
                Bảng tính tan và màu kết tủa, dãy thế điện cực chuẩn, mô phỏng quy tắc Alpha và pin Galvani.
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div
            role="tablist"
            aria-label="Chế độ sổ tay hóa học"
            className="w-full sm:w-auto flex items-center gap-1 p-1 rounded-xl bg-subtle border border-line text-xs sm:text-sm overflow-x-auto scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "solubility"}
              onClick={() => setActiveTab("solubility")}
              className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors cursor-pointer font-semibold ${
                activeTab === "solubility"
                  ? "bg-surface text-accent-ink border border-line shadow-sm"
                  : "border border-transparent text-ink-secondary hover:text-ink"
              }`}
            >
              <Droplets className="w-4 h-4 shrink-0" />
              <span>Bảng tính tan &amp; kết tủa</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "electrochem"}
              onClick={() => setActiveTab("electrochem")}
              className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors cursor-pointer font-semibold ${
                activeTab === "electrochem"
                  ? "bg-surface text-accent-ink border border-line shadow-sm"
                  : "border border-transparent text-ink-secondary hover:text-ink"
              }`}
            >
              <BatteryCharging className="w-4 h-4 shrink-0" />
              <span>Dãy điện hóa &amp; pin Galvani</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* TAB 1: BẢNG TÍNH TAN & MÀU SẮC KẾT TỦA */}
        {activeTab === "solubility" && (
          <div className="space-y-6 animate-panel-in">
            {/* Thanh công cụ lọc */}
            <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setFilterPrecipitatesOnly(!filterPrecipitatesOnly)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 border cursor-pointer ${
                    filterPrecipitatesOnly
                      ? "bg-phenol text-white border-phenol"
                      : "bg-surface text-ink border-line-strong hover:bg-subtle"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      filterPrecipitatesOnly ? "bg-white" : "bg-phenol"
                    }`}
                  />
                  <span>Chỉ hiện kết tủa (K) &amp; không bền (B)</span>
                </button>

                {/* Chú thích màu ký hiệu */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success-soft text-success-ink border border-success/25 whitespace-nowrap">
                    <strong>T</strong>: Tan
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-phenol-soft text-phenol-ink border border-phenol/25 whitespace-nowrap">
                    <strong>K</strong>: Không tan / Kết tủa
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-warning-soft text-warning-ink border border-warning/25 whitespace-nowrap">
                    <strong>I</strong>: Ít tan
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                    <strong>B</strong>: Thủy phân / Không bền
                  </span>
                </div>
              </div>

              <div className="text-xs text-ink-muted">
                Nhấn vào giao điểm bất kỳ để xem màu sắc thực nghiệm
              </div>
            </div>

            {/* Chi tiết ô được chọn */}
            {selectedCell && (
              <div className="surface-card rounded-3xl p-6 relative overflow-hidden">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-subtle border border-line text-ink-secondary font-medium">
                        Giao điểm: {selectedCell.cation.iupacName} ({selectedCell.cation.name}) +{" "}
                        {selectedCell.anion.iupacName} ({selectedCell.anion.name})
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                          selectedCell.data.status === "T"
                            ? "bg-success-soft text-success-ink border-success/30"
                            : selectedCell.data.status === "K"
                            ? "bg-phenol-soft text-phenol-ink border-phenol/30"
                            : selectedCell.data.status === "I"
                            ? "bg-warning-soft text-warning-ink border-warning/30"
                            : "bg-purple-50 text-purple-700 border-purple-200"
                        }`}
                      >
                        Trạng thái:{" "}
                        {selectedCell.data.status === "T"
                          ? "Tan tốt (T)"
                          : selectedCell.data.status === "K"
                          ? "Không tan / Kết tủa (K)"
                          : selectedCell.data.status === "I"
                          ? "Ít tan (I)"
                          : "Không bền / Bị thủy phân (B)"}
                      </span>
                    </div>

                    <div className="font-display text-2xl sm:text-3xl font-bold text-ink flex flex-wrap items-center gap-3">
                      <span>Công thức:</span>
                      <div className="px-3.5 py-1 rounded-xl bg-accent-soft border border-accent/25 text-accent-ink">
                        <ChemFormula content={selectedCell.data.compoundFormula} />
                      </div>
                    </div>

                    {selectedCell.data.precipitateColor && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-xs text-ink-muted font-medium">
                          Màu sắc kết tủa thực tế:
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-5 h-5 rounded-full border border-line-strong shadow-sm shrink-0"
                            style={{ backgroundColor: selectedCell.data.colorHex || "#FFFFFF" }}
                          />
                          <span className="text-sm font-semibold text-ink">
                            <ChemFormula content={selectedCell.data.precipitateColor} />
                          </span>
                        </div>
                      </div>
                    )}

                    {selectedCell.data.notes && (
                      <div className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
                        <ChemFormula content={selectedCell.data.notes} />
                      </div>
                    )}
                  </div>

                  {/* Phương trình ion rút gọn */}
                  {selectedCell.data.netIonicEquation && (
                    <div className="p-4 rounded-2xl bg-subtle border border-line text-xs space-y-1.5 w-full md:w-auto md:min-w-[280px]">
                      <div className="text-copper-ink font-semibold flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4 shrink-0" />
                        <span>Phương trình ion rút gọn</span>
                      </div>
                      <div className="text-sm text-ink py-1">
                        <ChemFormula content={selectedCell.data.netIonicEquation} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ma trận Bảng tính tan 14 Cation x 11 Anion */}
            <div className="surface-card overflow-x-auto">
              <table className="w-full text-center border-collapse min-w-[900px] text-xs">
                <thead>
                  <tr className="bg-subtle border-b border-line text-ink-secondary">
                    <th className="p-3 border-r border-line text-left sticky left-0 bg-subtle z-10 w-28 font-semibold text-accent-ink">
                      Cation \ Anion
                    </th>
                    {ANIONS.map((anion) => (
                      <th key={anion.formula} className="p-2.5 border-r border-line last:border-r-0">
                        <div className="font-semibold text-ink text-sm">
                          <ChemFormula content={`\\ce{${anion.formula}}`} />
                        </div>
                        <div className="text-[11px] text-ink-muted font-normal truncate">
                          {anion.iupacName}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CATIONS.map((cation) => (
                    <tr
                      key={cation.formula}
                      className="border-b border-line last:border-b-0 hover:bg-subtle/40 transition-colors"
                    >
                      <td className="p-2.5 text-left border-r border-line font-semibold text-ink sticky left-0 bg-surface z-10">
                        <div className="text-sm text-accent-ink">
                          <ChemFormula content={`\\ce{${cation.formula}}`} />
                        </div>
                        <div className="text-[11px] text-ink-muted font-normal">
                          {cation.iupacName}
                        </div>
                      </td>

                      {ANIONS.map((anion) => {
                        const cell = getSolubility(cation, anion);
                        const isSelected =
                          selectedCell?.cation.formula === cation.formula &&
                          selectedCell?.anion.formula === anion.formula;

                        const isDimmed = filterPrecipitatesOnly && cell.status === "T";

                        const statusStyle =
                          cell.status === "T"
                            ? "text-success-ink hover:bg-success-soft"
                            : cell.status === "K"
                            ? "text-phenol-ink bg-phenol-soft/60 hover:bg-phenol-soft font-semibold"
                            : cell.status === "I"
                            ? "text-warning-ink bg-warning-soft/60 hover:bg-warning-soft font-medium"
                            : "text-purple-700 bg-purple-50 hover:bg-purple-100 font-medium";

                        return (
                          <td
                            key={anion.formula}
                            onClick={() => setSelectedCell({ cation, anion, data: cell })}
                            className={`p-2 border-r border-line last:border-r-0 transition-colors cursor-pointer select-none relative ${statusStyle} ${
                              isSelected ? "ring-2 ring-accent ring-inset font-bold z-10" : ""
                            } ${isDimmed ? "opacity-20" : "opacity-100"}`}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <span>{cell.status}</span>
                              {cell.precipitateColor && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full inline-block border border-line-strong"
                                  style={{ backgroundColor: cell.colorHex || "#FFFFFF" }}
                                  title={cell.precipitateColor}
                                />
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: DÃY ĐIỆN HÓA & MÔ PHỎNG QUY TẮC ALPHA & PIN GALVANI */}
        {activeTab === "electrochem" && (
          <div className="space-y-8 animate-panel-in">
            {/* 1. Dãy thế điện cực chuẩn */}
            <section className="surface-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-accent shrink-0" />
                  <h2 className="font-display text-lg font-bold text-ink">
                    Dãy thế điện cực chuẩn của kim loại (E° Mⁿ⁺/M)
                  </h2>
                </div>
                <div className="text-xs text-ink-muted font-medium">
                  Chuẩn hóa theo SGK Hóa học 12 (GDPT 2018)
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 font-medium">
                  <span>← Tính khử của kim loại tăng dần (K mạnh nhất)</span>
                  <span>Tính khử của kim loại giảm dần (Au yếu nhất) →</span>
                </div>

                <div className="overflow-x-auto pb-2">
                  <div className="flex items-stretch gap-2 min-w-full w-max px-1">
                    {REDOX_SERIES.map((couple) => {
                      const isNegative = couple.standardPotential < 0;
                      const isZero = couple.standardPotential === 0;
                      return (
                        <div
                          key={couple.id}
                          className="flex-1 min-w-[62px] p-2.5 rounded-xl bg-subtle/70 border border-line hover:border-accent transition-colors text-center flex flex-col justify-between gap-1"
                        >
                          <div className="h-6 flex items-center justify-center text-sm font-semibold text-accent-ink whitespace-nowrap">
                            <ChemFormula content={`\\ce{${couple.oxidizedForm}}`} />
                          </div>
                          <div className="h-[1px] bg-line-strong w-full" />
                          <div className="h-6 flex items-center justify-center text-sm font-semibold text-sodium-ink whitespace-nowrap">
                            <ChemFormula content={`\\ce{${couple.reducedForm}}`} />
                          </div>
                          <div
                            className={`text-[11px] font-semibold whitespace-nowrap tabular-nums ${
                              isZero
                                ? "text-success-ink"
                                : isNegative
                                ? "text-accent-ink"
                                : "text-phenol-ink"
                            }`}
                          >
                            {formatPotential(couple.standardPotential)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-copper-soft border border-copper/25 text-copper-ink font-medium">
                  <span>Tính oxi hóa của cation tăng dần (K⁺ yếu nhất → Au³⁺ mạnh nhất) →</span>
                </div>
              </div>
            </section>

            {/* 2. MÔ PHỎNG QUY TẮC ALPHA */}
            <section className="surface-card rounded-3xl p-6 md:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 shrink-0 rounded-xl bg-phenol-soft text-phenol-ink flex items-center justify-center font-display font-bold text-lg border border-phenol/25">
                    α
                  </span>
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
                      Mô phỏng tương tác quy tắc Alpha (α)
                    </h2>
                    <p className="text-sm text-ink-secondary">
                      Chọn 2 cặp oxi hóa - khử bất kỳ để kiểm tra chiều phản ứng tự phát (ΔE° &gt; 0).
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-phenol-soft text-phenol-ink border border-phenol/25">
                  Quy tắc Alpha THPT
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-subtle/60 border border-line space-y-2">
                  <label className="block text-sm font-medium text-ink-secondary">
                    Chọn cặp oxi hóa - khử (1)
                  </label>
                  <select
                    value={alphaCoupleA.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setAlphaCoupleA(found);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-ink text-sm tabular-nums focus:outline-none focus:border-accent"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-subtle/60 border border-line space-y-2">
                  <label className="block text-sm font-medium text-ink-secondary">
                    Chọn cặp oxi hóa - khử (2)
                  </label>
                  <select
                    value={alphaCoupleB.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setAlphaCoupleB(found);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-ink text-sm tabular-nums focus:outline-none focus:border-accent"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!alphaResult.canReact && alphaResult.message && (
                <div className="p-4 rounded-2xl bg-warning-soft border border-warning/30 text-warning-ink text-sm font-medium flex items-center gap-3">
                  <Info className="w-5 h-5 text-warning shrink-0" />
                  <span>{alphaResult.message}</span>
                </div>
              )}

              {alphaResult.canReact && alphaResult.lowerCouple && alphaResult.higherCouple && (
                <div className="p-6 rounded-2xl bg-subtle/60 border border-line space-y-6">
                  <div className="text-center">
                    <span className="text-sm text-ink-secondary font-medium">
                      Sơ đồ diễn biến phản ứng theo nét vẽ chữ Alpha <ChemFormula content="($\alpha$)" />:
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto gap-4 sm:gap-8 relative py-2">
                    <div className="p-4 rounded-xl bg-surface border border-line text-center space-y-2">
                      <div className="text-xs font-medium text-ink-muted tabular-nums">
                        Thế thấp hơn ({formatPotential(alphaResult.lowerCouple.standardPotential)})
                      </div>
                      <div className="text-lg font-semibold text-accent-ink">
                        <ChemFormula content={`\\ce{${alphaResult.lowerCouple.oxidizedForm}}`} />
                        <span className="block text-xs text-ink-muted font-normal mt-0.5">
                          Chất oxi hóa yếu hơn
                        </span>
                      </div>
                      <div className="h-[1px] bg-line" />
                      <div className="text-xl font-bold text-success-ink">
                        <ChemFormula content={`\\ce{${alphaResult.lowerCouple.reducedForm}}`} />
                        <span className="block text-xs text-success-ink font-semibold mt-0.5">
                          Chất khử mạnh hơn
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-surface border border-line text-center space-y-2">
                      <div className="text-xs font-medium text-ink-muted tabular-nums">
                        Thế cao hơn ({formatPotential(alphaResult.higherCouple.standardPotential)})
                      </div>
                      <div className="text-xl font-bold text-phenol-ink">
                        <ChemFormula content={`\\ce{${alphaResult.higherCouple.oxidizedForm}}`} />
                        <span className="block text-xs text-phenol-ink font-semibold mt-0.5">
                          Chất oxi hóa mạnh hơn
                        </span>
                      </div>
                      <div className="h-[1px] bg-line" />
                      <div className="text-lg font-semibold text-warning-ink">
                        <ChemFormula content={`\\ce{${alphaResult.higherCouple.reducedForm}}`} />
                        <span className="block text-xs text-ink-muted font-normal mt-0.5">
                          Chất khử yếu hơn
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-surface border border-accent/30 text-center space-y-2">
                    <div className="text-xs text-accent-ink font-semibold tabular-nums">
                      Phương trình phản ứng tự phát (ΔE° = {alphaResult.deltaE}V &gt; 0)
                    </div>
                    <div className="text-lg sm:text-xl text-ink font-bold py-1">
                      <ChemFormula content={alphaResult.equation} />
                    </div>
                    <div className="text-sm text-ink-secondary max-w-2xl mx-auto leading-relaxed">
                      <ChemFormula content={alphaResult.explanation || ""} />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* 3. TÍNH SỨC ĐIỆN ĐỘNG CHUẨN PIN GALVANI */}
            <section className="surface-card rounded-3xl p-6 md:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BatteryCharging className="w-6 h-6 text-copper shrink-0" />
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
                      Tính sức điện động chuẩn của pin Galvani (E°pin)
                    </h2>
                    <p className="text-sm text-ink-secondary">
                      Công thức: E°pin = E°(Cathode) − E°(Anode) &gt; 0
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-copper-soft text-copper-ink border border-copper/25">
                  Pin Galvani điện hóa
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-subtle/60 border border-line space-y-2">
                  <label className="text-sm font-medium text-ink-secondary flex flex-wrap items-center justify-between gap-2">
                    <span>Cực âm (Anode — oxi hóa)</span>
                    <span className="text-warning-ink font-semibold shrink-0 tabular-nums">
                      {formatPotential(galvanicAnode.standardPotential)}
                    </span>
                  </label>
                  <select
                    value={galvanicAnode.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setGalvanicAnode(found);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-ink text-sm tabular-nums focus:outline-none focus:border-accent"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-subtle/60 border border-line space-y-2">
                  <label className="text-sm font-medium text-ink-secondary flex flex-wrap items-center justify-between gap-2">
                    <span>Cực dương (Cathode — khử)</span>
                    <span className="text-copper-ink font-semibold shrink-0 tabular-nums">
                      {formatPotential(galvanicCathode.standardPotential)}
                    </span>
                  </label>
                  <select
                    value={galvanicCathode.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setGalvanicCathode(found);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-ink text-sm tabular-nums focus:outline-none focus:border-accent"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-subtle/60 border border-line space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line">
                  <div>
                    <span className="text-xs font-medium text-ink-muted">
                      Sức điện động chuẩn (E°pin)
                    </span>
                    <div
                      className={`font-display text-3xl font-bold tabular-nums ${
                        galvanicResult.isValid ? "text-copper-ink" : "text-phenol-ink"
                      }`}
                    >
                      {galvanicResult.ePin > 0
                        ? `+${galvanicResult.ePin.toFixed(2)} V`
                        : `${galvanicResult.ePin.toFixed(2)} V`}
                    </div>
                  </div>

                  <div className="text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-semibold ${
                        galvanicResult.isValid
                          ? "bg-success-soft text-success-ink border-success/30"
                          : "bg-phenol-soft text-phenol-ink border-phenol/30"
                      }`}
                    >
                      {galvanicResult.isValid ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Pin phát điện tự phát</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Không phát điện (E°pin ≤ 0)</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-ink-muted">
                    Sơ đồ pin điện hóa (quy ước IUPAC)
                  </div>
                  <div className="p-3.5 rounded-xl bg-surface border border-line text-sm text-center text-accent-ink font-medium overflow-x-auto">
                    <span>(-) </span>
                    <ChemFormula content={galvanicResult.cellDiagramTex} />
                    <span> (+)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-warning-soft/70 border border-warning/30 space-y-1.5">
                    <div className="text-warning-ink font-semibold">
                      Tại Anode (-) — Quá trình oxi hóa
                    </div>
                    <div className="text-ink text-sm">
                      <ChemFormula content={galvanicResult.anodeReaction} />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-copper-soft/70 border border-copper/30 space-y-1.5">
                    <div className="text-copper-ink font-semibold">
                      Tại Cathode (+) — Quá trình khử
                    </div>
                    <div className="text-ink text-sm">
                      <ChemFormula content={galvanicResult.cathodeReaction} />
                    </div>
                  </div>
                </div>

                <div className="text-sm text-ink-secondary leading-relaxed">
                  <ChemFormula content={galvanicResult.message} />
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
