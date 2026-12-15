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
    <div className="p-4 rounded-2xl bg-subtle/70 border border-line space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-success shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-ink">
            Cảm biến thực nghiệm số
          </span>
        </div>
        <span className="text-xs text-copper-ink font-medium">
          Chuẩn STEM GDPT 2018
        </span>
      </div>

      {/* Sensor Selector Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "ph" ? null : "ph")}
          className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "ph"
              ? "bg-accent-soft border-accent text-accent-ink"
              : "bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong"
          }`}
        >
          <Activity className="w-3.5 h-3.5 shrink-0" />
          <span>Bút đo pH</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "temp" ? null : "temp")}
          className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "temp"
              ? "bg-phenol-soft border-phenol text-phenol-ink"
              : "bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong"
          }`}
        >
          <Thermometer className="w-3.5 h-3.5 shrink-0" />
          <span>Nhiệt kế (°C)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "balance" ? null : "balance")}
          className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "balance"
              ? "bg-warning-soft border-warning text-warning-ink"
              : "bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong"
          }`}
        >
          <Scale className="w-3.5 h-3.5 shrink-0" />
          <span>Cân điện tử</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSensor(activeSensor === "litmus" ? null : "litmus")}
          className={`p-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 justify-center cursor-pointer ${
            activeSensor === "litmus"
              ? "bg-copper-soft border-copper text-copper-ink"
              : "bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong"
          }`}
        >
          <Droplets className="w-3.5 h-3.5 shrink-0" />
          <span>Giấy quỳ tím</span>
        </button>
      </div>

      {/* Active Instrument Display Screen */}
      {activeSensor === "ph" && (
        <div className="p-3.5 rounded-xl bg-surface border border-line flex flex-wrap items-center justify-between gap-3 animate-panel-in">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-accent-soft border border-accent/25 text-accent-ink font-display text-xl font-bold tabular-nums">
              pH = {sensorData.pH.toFixed(2)}
            </div>
            <div className="text-xs">
              <div className="font-semibold text-ink">Bút đo pH kỹ thuật số</div>
              <div className="text-ink-secondary mt-0.5">
                {sensorData.pH < 7
                  ? "Môi trường acid"
                  : sensorData.pH === 7
                    ? "Môi trường trung tính"
                    : "Môi trường kiềm (base)"}
              </div>
            </div>
          </div>
          {/* Thang chỉ thị pH */}
          <div className="w-full sm:w-44 space-y-1">
            <div className="h-2.5 rounded-full w-full bg-gradient-to-r from-red-500 via-yellow-400 via-green-500 via-teal-500 to-blue-600 relative">
              <div
                className="w-3.5 h-3.5 rounded-full bg-surface border-2 border-ink absolute -top-0.5 shadow-sm transition-[left] duration-200"
                style={{ left: `calc(${(sensorData.pH / 14) * 100}% - 7px)` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-ink-muted tabular-nums">
              <span>0 (Acid)</span>
              <span>7</span>
              <span>14 (Base)</span>
            </div>
          </div>
        </div>
      )}

      {activeSensor === "temp" && (
        <div className="p-3.5 rounded-xl bg-surface border border-line flex items-center justify-between gap-3 animate-panel-in">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-phenol-soft border border-phenol/25 text-phenol-ink font-display text-xl font-bold tabular-nums">
              {sensorData.tempC.toFixed(1)}°C
            </div>
            <div className="text-xs">
              <div className="font-semibold text-ink">Nhiệt kế cặp nhiệt điện</div>
              <div className="text-ink-secondary mt-0.5 tabular-nums">
                {sensorData.tempC > 25.5 ? (
                  <span className="text-phenol-ink font-semibold">
                    Phản ứng tỏa nhiệt (ΔH &lt; 0, +{(sensorData.tempC - 25).toFixed(1)}°C)
                  </span>
                ) : (
                  "Nhiệt độ phòng ổn định 25.0°C"
                )}
              </div>
            </div>
          </div>
          <div className="hidden sm:block text-right text-xs text-ink-muted tabular-nums">
            <div>T ban đầu = 25.0°C</div>
            <div>ΔT = +{(sensorData.tempC - 25.0).toFixed(1)}°C</div>
          </div>
        </div>
      )}

      {activeSensor === "balance" && (
        <div className="p-3.5 rounded-xl bg-surface border border-line flex items-center justify-between gap-3 animate-panel-in">
          <div className="flex items-center gap-3">
            <div className="px-3 py-2 rounded-lg bg-warning-soft border border-warning/25 text-warning-ink font-display text-xl font-bold tabular-nums">
              {sensorData.massG.toFixed(2)} g
            </div>
            <div className="text-xs">
              <div className="font-semibold text-ink">Cân phân tích điện tử</div>
              <div className="text-ink-secondary mt-0.5">
                {precipitateMol > 0
                  ? `Khối lượng ${precipitateName} tạo thành`
                  : "Khối lượng hệ chất đo lường"}
              </div>
            </div>
          </div>
          <div className="hidden sm:block text-right text-xs text-ink-muted tabular-nums">
            <div>Độ nhạy: ±0.01 g</div>
            <div>Chuẩn Tare tự động</div>
          </div>
        </div>
      )}

      {activeSensor === "litmus" && (
        <div className="p-3.5 rounded-xl bg-surface border border-line flex items-center justify-between gap-3 animate-panel-in">
          <div className="flex items-center gap-3">
            <div
              className="w-6 h-12 rounded-md border border-line-strong transition-colors duration-200 shrink-0"
              style={{ backgroundColor: sensorData.litmusColor }}
              title="Dải giấy quỳ tím nhúng vào dung dịch"
            />
            <div className="text-xs">
              <div className="font-semibold text-ink">Chỉ thị giấy quỳ tím &amp; vạn năng</div>
              <div className="text-ink-secondary font-medium mt-0.5">
                {sensorData.litmusText}
              </div>
            </div>
          </div>
          <div className="text-right text-xs text-ink-muted">
            Nhúng trực tiếp vào mẫu thử
          </div>
        </div>
      )}
    </div>
  );
}
