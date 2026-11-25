"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowDownUp,
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  ChevronLeft,
  Droplets,
  ExternalLink,
  Flame,
  Info,
  RefreshCw,
  Search,
  Sparkles,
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
    // Mặc định chọn AgCl làm mẫu
    const ag = CATIONS.find((c) => c.formula === "Ag+");
    const cl = ANIONS.find((a) => a.formula === "Cl-");
    if (ag && cl) {
      return { cation: ag, anion: cl, data: getSolubility(ag, cl) };
    }
    return null;
  });
  const [filterPrecipitatesOnly, setFilterPrecipitatesOnly] = useState(false);
  const [solubilitySearch, setSolubilitySearch] = useState("");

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

  // Kết quả tính toán Alpha
  const alphaResult = useMemo(
    () => simulateAlphaRule(alphaCoupleA, alphaCoupleB),
    [alphaCoupleA, alphaCoupleB]
  );

  // Kết quả tính Pin Galvani
  const galvanicResult = useMemo(
    () => calculateGalvanicCell(galvanicAnode, galvanicCathode),
    [galvanicAnode, galvanicCathode]
  );

  return (
    <div className="min-h-screen pb-24">
      {/* Top Header */}
      <div className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md pt-5 pb-4">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition"
              title="Quay lại trang chủ"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white flex flex-wrap items-center gap-2.5">
                <span>Sổ Tay Tra Cứu Hóa Học Tương Tác</span>
                <span className="text-xs px-3 py-1 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 font-bold tracking-wide whitespace-nowrap">
                  GDPT 2018
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Bảng Tính Tan & Màu Kết Tủa • Dãy Thế Điện Cực Chuẩn • Mô Phỏng Quy Tắc Alpha & Pin Galvani.
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="w-full sm:w-auto flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-[11px] sm:text-sm overflow-x-auto scrollbar-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveTab("solubility")}
              className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl transition cursor-pointer font-bold ${
                activeTab === "solubility"
                  ? "bg-[#00F5D4] text-slate-950 shadow-lg shadow-[#00F5D4]/25"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Droplets className="w-4 h-4 shrink-0" />
              <span>Bảng Tính Tan & Kết Tủa</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("electrochem")}
              className={`flex-1 sm:flex-initial justify-center whitespace-nowrap flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl transition cursor-pointer font-bold ${
                activeTab === "electrochem"
                  ? "bg-[#00F5D4] text-slate-950 shadow-lg shadow-[#00F5D4]/25"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <BatteryCharging className="w-4 h-4 shrink-0" />
              <span>Dãy Điện Hóa & Pin Galvani</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* ========================================================================= */}
        {/* TAB 1: BẢNG TÍNH TAN & MÀU SẮC KẾT TỦA                                     */}
        {/* ========================================================================= */}
        {activeTab === "solubility" && (
          <div className="space-y-6">
            {/* Thanh công cụ lọc */}
            <div className="lab-glass-card rounded-2xl p-4 border border-[#00F5D4]/25 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setFilterPrecipitatesOnly(!filterPrecipitatesOnly)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition flex items-center gap-2 border cursor-pointer ${
                    filterPrecipitatesOnly
                      ? "bg-[#FF2A85] text-white border-[#FF2A85]"
                      : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>Chỉ hiện kết tủa (K) & Không bền (B)</span>
                </button>

                {/* Chú thích màu ký hiệu */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                    <strong>T</strong>: Tan
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 whitespace-nowrap">
                    <strong>K</strong>: Không tan / Kết tủa
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                    <strong>I</strong>: Ít tan
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap">
                    <strong>B</strong>: Bị thủy phân / Không bền
                  </span>
                </div>
              </div>

              <div className="text-xs font-mono text-slate-400">
                Click vào giao điểm bất kỳ để xem màu sắc thực nghiệm
              </div>
            </div>

            {/* Chi tiết ô được chọn */}
            {selectedCell && (
              <div className="lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/40 relative overflow-hidden transition-all duration-300">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  {/* Cột trái: Tên chất & Phân loại tính tan */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
                        Giao điểm: {selectedCell.cation.iupacName} ({selectedCell.cation.name}) + {selectedCell.anion.iupacName} ({selectedCell.anion.name})
                      </span>
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                          selectedCell.data.status === "T"
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                            : selectedCell.data.status === "K"
                            ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                            : selectedCell.data.status === "I"
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                            : "bg-purple-500/20 text-purple-300 border-purple-500/40"
                        }`}
                      >
                        Trạng thái: {selectedCell.data.status === "T" ? "Tan tốt (T)" : selectedCell.data.status === "K" ? "Không tan / Kết tủa (K)" : selectedCell.data.status === "I" ? "Ít tan (I)" : "Không bền / Bị thủy phân (B)"}
                      </span>
                    </div>

                    <div className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-3">
                      <span>Công thức:</span>
                      <div className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-[#00F5D4]">
                        <ChemFormula content={selectedCell.data.compoundFormula} />
                      </div>
                    </div>

                    {selectedCell.data.precipitateColor && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-xs font-mono text-slate-400">Màu sắc kết tủa thực tế:</span>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-5 h-5 rounded-full border border-white/50 shadow-md shrink-0"
                            style={{ backgroundColor: selectedCell.data.colorHex || "#FFFFFF" }}
                          />
                          <span className="text-sm font-bold text-white">
                            <ChemFormula content={selectedCell.data.precipitateColor} />
                          </span>
                        </div>
                      </div>
                    )}

                    {selectedCell.data.notes && (
                      <div className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                        <ChemFormula content={selectedCell.data.notes} />
                      </div>
                    )}
                  </div>

                  {/* Cột phải: Phương trình ion rút gọn (nếu có) */}
                  {selectedCell.data.netIonicEquation && (
                    <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs font-mono space-y-1.5 w-full md:w-auto md:min-w-[280px]">
                      <div className="text-[#00F5D4] font-bold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>Phương Trình Ion Rút Gọn:</span>
                      </div>
                      <div className="text-sm text-white py-1">
                        <ChemFormula content={selectedCell.data.netIonicEquation} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ma Trận Bảng Tính Tan 14 Cation x 11 Anion */}
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 shadow-2xl">
              <table className="w-full text-center border-collapse min-w-[900px] text-xs font-mono">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-300">
                    <th className="p-3 border-r border-slate-800 text-left sticky left-0 bg-slate-900 z-10 w-28 font-bold text-[#00F5D4]">
                      Cation \ Anion
                    </th>
                    {ANIONS.map((anion) => (
                      <th key={anion.formula} className="p-2.5 border-r border-slate-800 last:border-r-0">
                        <div className="font-bold text-white text-sm">
                          <ChemFormula content={`\\ce{${anion.formula}}`} />
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal truncate">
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
                      className="border-b border-slate-800/80 hover:bg-slate-900/40 transition"
                    >
                      {/* Cột Cation cố định bên trái */}
                      <td className="p-2.5 text-left border-r border-slate-800 font-bold text-white sticky left-0 bg-slate-950 z-10">
                        <div className="text-sm text-[#00F5D4]">
                          <ChemFormula content={`\\ce{${cation.formula}}`} />
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          {cation.iupacName}
                        </div>
                      </td>

                      {/* Các ô Giao Điểm */}
                      {ANIONS.map((anion) => {
                        const cell = getSolubility(cation, anion);
                        const isSelected =
                          selectedCell?.cation.formula === cation.formula &&
                          selectedCell?.anion.formula === anion.formula;

                        // Nếu người dùng bật lọc "Chỉ hiện kết tủa", làm mờ ô tan (T)
                        const isDimmed = filterPrecipitatesOnly && cell.status === "T";

                        const statusStyle =
                          cell.status === "T"
                            ? "text-emerald-400 hover:bg-emerald-500/15"
                            : cell.status === "K"
                            ? "text-rose-400 bg-rose-500/10 hover:bg-rose-500/25 font-bold"
                            : cell.status === "I"
                            ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/25"
                            : "text-purple-400 bg-purple-500/10 hover:bg-purple-500/25";

                        return (
                          <td
                            key={anion.formula}
                            onClick={() => setSelectedCell({ cation, anion, data: cell })}
                            className={`p-2 border-r border-slate-800/80 last:border-r-0 transition cursor-pointer select-none relative ${statusStyle} ${
                              isSelected ? "ring-2 ring-white ring-inset font-black z-10" : ""
                            } ${isDimmed ? "opacity-20" : "opacity-100"}`}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <span>{cell.status}</span>
                              {cell.precipitateColor && (
                                <span
                                  className="w-2 h-2 rounded-full inline-block border border-black/40"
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

        {/* ========================================================================= */}
        {/* TAB 2: DÃY ĐIỆN HÓA & MÔ PHỎNG QUY TẮC ALPHA & PIN GALVANI                 */}
        {/* ========================================================================= */}
        {activeTab === "electrochem" && (
          <div className="space-y-8">
            {/* 1. Dãy thế điện cực chuẩn trải dài theo chiều tăng/giảm */}
            <section className="lab-glass-card rounded-3xl p-6 border border-[#00F5D4]/30 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#00F5D4] shrink-0" />
                  <h2 className="text-lg font-bold text-white">
                    Dãy Thế Điện Cực Chuẩn Của Kim Loại (E° Mⁿ⁺/M)
                  </h2>
                </div>
                <div className="text-xs font-mono text-slate-300">
                  Chuẩn hóa theo SGK Hóa học 12 (GDPT 2018)
                </div>
              </div>

              {/* Chiều mũi tên Oxi hóa / Khử */}
              <div className="space-y-2 text-xs font-mono">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300">
                  <span>← TÍNH KHỬ CỦA KIM LOẠI TĂNG DẦN (K mạnh nhất)</span>
                  <span>TÍNH KHỬ CỦA KIM LOẠI GIẢM DẦN (Au yếu nhất) →</span>
                </div>

                {/* Thanh cuộn ngang các cặp thế điện cực */}
                <div className="overflow-x-auto pb-2">
                  <div className="flex items-stretch gap-2 min-w-full w-max px-2">
                    {REDOX_SERIES.map((couple) => {
                      const isNegative = couple.standardPotential < 0;
                      const isZero = couple.standardPotential === 0;
                      return (
                        <div
                          key={couple.id}
                          className="flex-1 min-w-[58px] p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-[#00F5D4]/60 transition text-center flex flex-col justify-between gap-1"
                        >
                          <div className="h-6 flex items-center justify-center text-sm font-bold text-[#00F5D4] whitespace-nowrap">
                            <ChemFormula content={`\\ce{${couple.oxidizedForm}}`} />
                          </div>
                          <div className="h-[1px] bg-slate-700 w-full" />
                          <div className="h-6 flex items-center justify-center text-sm font-bold text-amber-300 whitespace-nowrap">
                            <ChemFormula content={`\\ce{${couple.reducedForm}}`} />
                          </div>
                          <div
                            className={`text-[11px] font-mono font-bold whitespace-nowrap ${
                              isZero
                                ? "text-emerald-400"
                                : isNegative
                                ? "text-sky-300"
                                : "text-rose-400"
                            }`}
                          >
                            {formatPotential(couple.standardPotential)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                  <span>TÍNH OXI HÓA CỦA CATION TĂNG DẦN (K⁺ yếu nhất → Au³⁺ mạnh nhất) →</span>
                </div>
              </div>
            </section>

            {/* 2. CÔNG CỤ TƯƠNG TÁC: MÔ PHỎNG QUY TẮC ALPHA (α) */}
            <section className="lab-glass-card rounded-3xl p-6 md:p-8 border border-[#FF2A85]/30 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 shrink-0 rounded-xl bg-[#FF2A85]/20 text-[#FF2A85] flex items-center justify-center font-black text-lg border border-[#FF2A85]/40">
                    α
                  </span>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">
                      Mô Phỏng Tương Tác Quy Tắc Alpha (α)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Chọn 2 cặp oxi hóa - khử bất kỳ để kiểm tra chiều phản ứng tự phát (ΔE° &gt; 0).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#FF2A85]/15 text-[#FF2A85] border border-[#FF2A85]/30">
                    QUY TẮC ALPHA CHUẨN THPT
                  </span>
                </div>
              </div>

              {/* Bộ chọn 2 cặp Oxi hóa - Khử */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <label className="block text-xs font-mono text-slate-400">
                    Chọn Cặp Oxi Hóa - Khử (1):
                  </label>
                  <select
                    value={alphaCoupleA.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setAlphaCoupleA(found);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-[#FF2A85]"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <label className="block text-xs font-mono text-slate-400">
                    Chọn Cặp Oxi Hóa - Khử (2):
                  </label>
                  <select
                    value={alphaCoupleB.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setAlphaCoupleB(found);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-[#FF2A85]"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cảnh báo khi chọn 2 cặp trùng nhau */}
              {!alphaResult.canReact && alphaResult.message && (
                <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-medium flex items-center gap-3">
                  <Info className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>{alphaResult.message}</span>
                </div>
              )}

              {/* Sơ đồ vẽ chữ Alpha trực quan */}
              {alphaResult.canReact && alphaResult.lowerCouple && alphaResult.higherCouple && (
                <div className="p-6 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-6">
                  <div className="text-center">
                    <span className="text-xs font-mono text-slate-400">
                      Sơ đồ diễn biến phản ứng theo nét vẽ chữ Alpha <ChemFormula content="($\alpha$)" />:
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto gap-3 sm:gap-8 relative py-4">
                    {/* Cặp thế điện cực thấp hơn bên trái */}
                    <div className="p-4 rounded-xl bg-slate-900/80 border border-sky-500/40 text-center space-y-2">
                      <div className="text-xs font-mono text-slate-400">
                        Thế thấp hơn ({formatPotential(alphaResult.lowerCouple.standardPotential)})
                      </div>
                      <div className="text-lg font-bold text-sky-400">
                        <ChemFormula content={`\\ce{${alphaResult.lowerCouple.oxidizedForm}}`} />
                        <span className="block text-[10px] text-slate-400 font-normal">
                          (Chất OXH yếu hơn)
                        </span>
                      </div>
                      <div className="h-[1px] bg-slate-700" />
                      <div className="text-xl font-black text-emerald-400">
                        <ChemFormula content={`\\ce{${alphaResult.lowerCouple.reducedForm}}`} />
                        <span className="block text-[10px] text-emerald-400 font-mono font-bold">
                          ★ CHẤT KHỬ MẠNH HƠN
                        </span>
                      </div>
                    </div>

                    {/* Nét chữ Alpha liên kết giữa 2 cặp */}
                    <div className="p-4 rounded-xl bg-slate-900/80 border border-rose-500/40 text-center space-y-2">
                      <div className="text-xs font-mono text-slate-400">
                        Thế cao hơn ({formatPotential(alphaResult.higherCouple.standardPotential)})
                      </div>
                      <div className="text-xl font-black text-[#FF2A85]">
                        <ChemFormula content={`\\ce{${alphaResult.higherCouple.oxidizedForm}}`} />
                        <span className="block text-[10px] text-[#FF2A85] font-mono font-bold">
                          ★ CHẤT OXH MẠNH HƠN
                        </span>
                      </div>
                      <div className="h-[1px] bg-slate-700" />
                      <div className="text-lg font-bold text-amber-300">
                        <ChemFormula content={`\\ce{${alphaResult.higherCouple.reducedForm}}`} />
                        <span className="block text-[10px] text-slate-400 font-normal">
                          (Chất khử yếu hơn)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Phương trình phản ứng sinh ra */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-[#00F5D4]/40 text-center space-y-2">
                    <div className="text-xs font-mono text-[#00F5D4] font-bold">
                      PHƯƠNG TRÌNH PHẢN ỨNG HÓA HỌC TỰ PHÁT (ΔE° = {alphaResult.deltaE}V &gt; 0):
                    </div>
                    <div className="text-lg sm:text-xl text-white font-bold py-1">
                      <ChemFormula content={alphaResult.equation} />
                    </div>
                    <div className="text-xs text-slate-300 max-w-2xl mx-auto leading-relaxed">
                      <ChemFormula content={alphaResult.explanation || ""} />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* 3. CÔNG CỤ TÍNH SỨC ĐIỆN ĐỘNG CHUẨN PIN GALVANI (E°pin) */}
            <section className="lab-glass-card rounded-3xl p-6 md:p-8 border border-[#00F5D4]/30 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BatteryCharging className="w-6 h-6 text-[#00F5D4] shrink-0" />
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-white">
                      Tính Sức Điện Động Chuẩn Của Pin Galvani (E°pin)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Công thức: E°pin = E°(Cathode) - E°(Anode) &gt; 0
                    </p>
                  </div>
                </div>

                <div className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40">
                  PIN GALVANI ĐIỆN HÓA
                </div>
              </div>

              {/* Bộ chọn Cực Anode & Cực Cathode */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <label className="text-xs font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>Cực Âm (Anode — Quá trình Oxi hóa):</span>
                    <span className="text-amber-400 font-bold shrink-0">{formatPotential(galvanicAnode.standardPotential)}</span>
                  </label>
                  <select
                    value={galvanicAnode.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setGalvanicAnode(found);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-[#00F5D4]"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <label className="text-xs font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>Cực Dương (Cathode — Quá trình Khử):</span>
                    <span className="text-[#00F5D4] font-bold shrink-0">{formatPotential(galvanicCathode.standardPotential)}</span>
                  </label>
                  <select
                    value={galvanicCathode.id}
                    onChange={(e) => {
                      const found = REDOX_SERIES.find((r) => r.id === e.target.value);
                      if (found) setGalvanicCathode(found);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-[#00F5D4]"
                  >
                    {REDOX_SERIES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.displayName} ({formatPotential(r.standardPotential)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kết quả Sức điện động chuẩn & Mô hình pin */}
              <div className="p-6 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-mono text-slate-400">
                      Sức Điện Động Chuẩn (E°pin):
                    </span>
                    <div
                      className={`text-3xl font-black font-mono ${
                        galvanicResult.isValid ? "text-[#00F5D4]" : "text-rose-400"
                      }`}
                    >
                      {galvanicResult.ePin > 0 ? `+${galvanicResult.ePin.toFixed(2)} V` : `${galvanicResult.ePin.toFixed(2)} V`}
                    </div>
                  </div>

                  <div className="text-xs font-mono text-right">
                    <span
                      className={`inline-block px-3 py-1 rounded-full border font-bold ${
                        galvanicResult.isValid
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                          : "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      }`}
                    >
                      {galvanicResult.isValid ? "✓ Pin phát điện tự phát" : "⚠ Không phát điện (E°pin ≤ 0)"}
                    </span>
                  </div>
                </div>

                {/* Sơ đồ pin điện hóa quy ước */}
                <div className="space-y-2">
                  <div className="text-xs font-mono text-slate-400">
                    Sơ đồ pin điện hóa (Quy ước IUPAC):
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-sm text-center text-[#00F5D4] overflow-x-auto">
                    <span>(-) </span>
                    <ChemFormula content={galvanicResult.cellDiagramTex} />
                    <span> (+)</span>
                  </div>
                </div>

                {/* Bán phản ứng tại 2 cực */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-1">
                    <div className="text-amber-400 font-bold">
                      Tại Anode (-) — Xảy ra quá trình Oxi hóa:
                    </div>
                    <div className="text-white text-sm">
                      <ChemFormula content={galvanicResult.anodeReaction} />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-[#00F5D4]/30 space-y-1">
                    <div className="text-[#00F5D4] font-bold">
                      Tại Cathode (+) — Xảy ra quá trình Khử:
                    </div>
                    <div className="text-white text-sm">
                      <ChemFormula content={galvanicResult.cathodeReaction} />
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-300 leading-relaxed font-mono">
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
