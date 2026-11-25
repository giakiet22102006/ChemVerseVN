"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Atom,
  Sparkles,
  Layers,
  Compass,
  Award,
  Zap,
  ArrowRight,
  Flame,
  Swords,
  FlaskConical,
  CheckCircle2,
  HelpCircle,
  BookOpen,
  X,
} from "lucide-react";
import { MolecularViewer3D } from "@/components/chem/MolecularViewer3D";
import { completeQuest, setActiveGamificationUser } from "@/lib/gamification";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

export default function Molecular3DPage() {
  const { user, isLoading: sessionLoading } = useSessionGuard();
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    setActiveGamificationUser(user?.id);
    // Tự động hoàn thành nhiệm vụ khám phá 3D khi học sinh vào trang (namespace theo userId)
    const res = completeQuest("quest-3d", user?.id);
    if (!res.alreadyDone && res.reward > 0) {
      setRewardNotice(`🎉 Chúc mừng bạn đã nhận +${res.reward} XP "Thám Hiểm Phân Tử 3D"!`);
      const timer = setTimeout(() => setRewardNotice(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [sessionLoading, user?.id]);

  return (
    <main className="min-h-screen bg-[#070B14] text-slate-100 p-3 sm:p-5 pb-24 space-y-4">
      {/* Toast thông báo XP nhận được */}
      {rewardNotice && (
        <div className="fixed top-20 right-5 z-[60] max-w-sm bg-slate-900/95 border border-[#00F5D4] text-[#00F5D4] px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <Sparkles className="w-5 h-5 animate-spin shrink-0" />
          <span className="font-bold text-xs sm:text-sm leading-snug">{rewardNotice}</span>
          <button
            type="button"
            onClick={() => setRewardNotice(null)}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-[#00F5D4]/15 text-[#00F5D4] shrink-0 cursor-pointer transition"
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}

      {/* Compact Header Strip — ưu tiên tối đa không gian Above-the-Fold cho Canvas 3D */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-950/50 via-slate-900/95 to-indigo-950/40 border border-teal-500/25 px-4 py-3 sm:px-5 sm:py-3.5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/30 items-center justify-center shrink-0">
              <Atom className="w-5 h-5 text-[#00F5D4] shrink-0" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Phòng Trưng Bày &amp; Xưởng Lắp Ghép{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F5D4] to-cyan-400">
                    Phân Tử 3D
                  </span>
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00F5D4]/10 border border-[#00F5D4]/30 text-[#00F5D4] text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0">
                  WebGL 3D
                </span>
              </div>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                Xoay 360°, soi góc VSEPR, lọc nhanh 58 chất THPT 2025 &amp; tự lắp ghép phân tử với AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/student/chembattle"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-semibold text-xs transition whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span>ChemBattle</span>
            </Link>

            <Link
              href="/student/virtual-lab"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition whitespace-nowrap"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#00F5D4] shrink-0" />
              <span>Phòng Lab Ảo</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3D Viewer Main Sandbox */}
      <MolecularViewer3D />

      {/* Kiến Thức Nền Tảng & Bí Kíp Thi Tốt Nghiệp THPT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5 text-teal-400 font-bold text-base">
            <Layers className="w-5 h-5 shrink-0" />
            <span>Quy Tắc Mô Hình VSEPR</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Thuyết lực đẩy cặp electron vỏ hóa trị (VSEPR) giải thích hình học không gian. Các cặp electron liên kết và electron không liên kết đẩy nhau ra xa nhất để tối thiểu hóa năng lượng tương tác:
          </p>
          <ul className="text-xs space-y-1.5 text-slate-400 list-disc list-inside">
            <li><strong className="text-white">AX₂:</strong> Thẳng 180° (CO₂, BeCl₂)</li>
            <li><strong className="text-white">AX₃:</strong> Tam giác phẳng 120° (BF₃, SO₃)</li>
            <li><strong className="text-white">AX₄:</strong> Tứ diện đều 109.5° (CH₄, CCl₄)</li>
            <li><strong className="text-white">AX₃E:</strong> Chóp tam giác 107° (NH₃)</li>
            <li><strong className="text-white">AX₂E₂:</strong> Góc gấp khúc 104.5° (H₂O)</li>
          </ul>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5 text-cyan-400 font-bold text-base">
            <Compass className="w-5 h-5 shrink-0" />
            <span>Lai Hóa Orbital Nguyên Tử</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Trạng thái lai hóa quyết định trục liên kết σ và mật độ electron xen phủ bên π:
          </p>
          <ul className="text-xs space-y-1.5 text-slate-400 list-disc list-inside">
            <li><strong className="text-white">sp³:</strong> 4 liên kết đơn, góc 109.5° (Alkane, Alcohol)</li>
            <li><strong className="text-white">sp²:</strong> 1 liên kết đôi σ + π, góc 120° (Alkene, Vòng Benzene)</li>
            <li><strong className="text-white">sp:</strong> 1 liên kết ba σ + 2π, góc 180° (Alkyne, Nitrile)</li>
            <li><strong className="text-white">sp³d²:</strong> Bát diện 90° trong phức chất [Cu(H₂O)₆]²⁺</li>
          </ul>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5 text-amber-400 font-bold text-base">
            <Award className="w-5 h-5 shrink-0" />
            <span>Bẫy Đề Thi Tốt Nghiệp 2025</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Các điểm học sinh hay nhầm lẫn trong câu hỏi trắc nghiệm Đúng/Sai:
          </p>
          <ul className="text-xs space-y-1.5 text-slate-400 list-disc list-inside">
            <li><strong className="text-white">Phân cực:</strong> CO₂ có 2 liên kết C=O rất phân cực nhưng phân tử không cực do đối xứng thẳng triệt tiêu mômen lưỡng cực.</li>
            <li><strong className="text-white">Góc liên kết:</strong> Cặp electron tự do đẩy mạnh hơn cặp liên kết, làm co góc H-O-H của nước xuống 104.5°.</li>
            <li><strong className="text-white">Glucose:</strong> Dạng mạch vòng pyranose (Haworth) chiếm ưu thế tuyệt đối (&gt;99%) ở dung dịch và tinh thể, không phải mạch hở.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
