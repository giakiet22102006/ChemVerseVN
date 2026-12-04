"use client";

import React from "react";
import { Activity, Droplets, Scale, Thermometer } from "lucide-react";
import type { SensorData, SensorType } from "../_data/types";

interface LabSensorsPanelProps {
  activeSensor: SensorType;
  onSelectSensor: (sensor: SensorType) => void;
  sensorData: SensorData;
  precipitateMol: number;
  precipitateName: string;
}

export function LabSensorsPanel({
  activeSensor,
  onSelectSensor,
  sensorData,
  precipitateMol,
  precipitateName,
}: LabSensorsPanelProps) {
  return (
    <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3.5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Cảm Biến Thực Nghiệm Số (IoT Probes)
          </span>
        </div>
        <span className="text-[11px] font-mono text-cyan-400 font-medium">
          Chuẩn STEM GDPT 2018
        </span>
      </div>

      {/* Sensor Selector Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "ph" ? null : "ph")}
          className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "ph"
              ? "bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm shadow-cyan-500/20"
              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Bút Đo pH</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "temp" ? null : "temp")}
          className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "temp"
              ? "bg-rose-500/20 border-rose-400 text-rose-300 shadow-sm shadow-rose-500/20"
              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          <Thermometer className="w-3.5 h-3.5" />
          <span>Nhiệt Kế (°C)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "balance" ? null : "balance")}
          className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "balance"
              ? "bg-amber-500/20 border-amber-400 text-amber-300 shadow-sm shadow-amber-500/20"
              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Cân Điện Tử</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "litmus" ? null : "litmus")}
          className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "litmus"
              ? "bg-purple-500/20 border-purple-400 text-purple-300 shadow-sm shadow-purple-500/20"
              : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          <Droplets className="w-3.5 h-3.5" />
          <span>Giấy Quỳ Tím</span>
        </button>
      </div>

      {/* Active Instrument Display Screen */}
      {activeSensor === "ph" && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-black/80 border border-cyan-500/50 text-cyan-300 font-mono text-xl font-black tracking-widest shadow-inner">
              pH = {sensorData.pH.toFixed(2)}
            </div>
            <div className="text-xs">
              <div className="font-bold text-white">Bút Đo pH Kỹ Thuật Số</div>
              <div className="text-[11px] text-slate-400">
                {sensorData.pH < 7
                  ? "Môi trường Acid"
                  : sensorData.pH === 7
                    ? "Môi trường Trung tính"
                    : "Môi trường Kiềm (Base)"}
              </div>
            </div>
          </div>
          {/* pH Rainbow Color Bar Indicator */}
          <div className="w-full sm:w-44 space-y-1">
            <div className="h-2 rounded-full w-full bg-gradient-to-r from-red-500 via-yellow-400 via-green-400 via-cyan-400 to-indigo-600 relative">
              <div
                className="w-3 h-3 rounded-full bg-white border-2 border-slate-950 absolute -top-0.5 shadow-md transition-all duration-200"
                style={{ left: `calc(${(sensorData.pH / 14) * 100}% - 6px)` }}
              />
            </div>
            <div className="flex justify-between text-[9px] font-mono text-slate-500">
              <span>0 (Acid)</span>
              <span>7</span>
              <span>14 (Base)</span>
            </div>
          </div>
        </div>
      )}

      {activeSensor === "temp" && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-rose-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-black/80 border border-rose-500/50 text-rose-300 font-mono text-xl font-black tracking-widest shadow-inner">
              {sensorData.tempC.toFixed(1)}°C
            </div>
            <div className="text-xs">
              <div className="font-bold text-white">Nhiệt Kế Cảm Biến Cặp Nhiệt Điện</div>
              <div className="text-[11px] text-slate-400">
                {sensorData.tempC > 25.5 ? (
                  <span className="text-rose-400 font-bold">
                    Phản ứng tỏa nhiệt (ΔH &lt; 0, +{(sensorData.tempC - 25).toFixed(1)}°C)
                  </span>
                ) : (
                  "Nhiệt độ phòng ổn định 25.0°C"
                )}
              </div>
            </div>
          </div>
          <div className="hidden sm:block text-right font-mono text-[11px] text-slate-400">
            <div>T ban đầu = 25.0°C</div>
            <div>ΔT = +{(sensorData.tempC - 25.0).toFixed(1)}°C</div>
          </div>
        </div>
      )}

      {activeSensor === "balance" && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-black/80 border border-amber-500/50 text-amber-300 font-mono text-xl font-black tracking-widest shadow-inner">
              {sensorData.massG.toFixed(2)} g
            </div>
            <div className="text-xs">
              <div className="font-bold text-white">Cân Phân Tích Điện Tử 4 Số Lẻ</div>
              <div className="text-[11px] text-slate-400">
                {precipitateMol > 0
                  ? `Khối lượng ${precipitateName} tạo thành`
                  : "Khối lượng hệ chất đo lường"}
              </div>
            </div>
          </div>
          <div className="hidden sm:block text-right font-mono text-[11px] text-slate-400">
            <div>Độ nhạy: ±0.01 g</div>
            <div>Chuẩn Tare tự động</div>
          </div>
        </div>
      )}

      {activeSensor === "litmus" && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-purple-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <div
              className="w-6 h-12 rounded border border-white/40 shadow-md transition-colors duration-300"
              style={{ backgroundColor: sensorData.litmusColor }}
              title="Dải giấy quỳ tím nhúng vào dung dịch"
            />
            <div className="text-xs">
              <div className="font-bold text-white">Chỉ Thị Giấy Quỳ Tím &amp; Vạn Năng</div>
              <div className="text-[11px] font-bold" style={{ color: sensorData.litmusColor }}>
                {sensorData.litmusText}
              </div>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-400 font-mono">
            Nhúng trực tiếp vào mẫu thử
          </div>
        </div>
      )}
    </div>
  );
}
