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
} from "lucide-react";
import { MolecularViewer3D } from "@/components/chem/MolecularViewer3D";
import { completeQuest, addStudentXp } from "@/lib/gamification";

export default function Molecular3DPage() {
  const [questClaimed, setQuestClaimed] = useState(false);
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);

  useEffect(() => {
    // Tự động hoàn thành nhiệm vụ khám phá 3D khi học sinh vào trang
    const res = completeQuest("quest-3d");
    if (!res.alreadyDone && res.reward > 0) {
      setQuestClaimed(true);
      setRewardNotice(`🎉 Chúc mừng bạn đã nhận +${res.reward} XP "Thám Hiểm Phân Tử 3D"!`);
      setTimeout(() => setRewardNotice(null), 5000);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast thông báo XP nhận được */}
      {rewardNotice && (
        <div className="fixed top-20 right-6 z-50 bg-[#00F5D4]/20 border border-[#00F5D4] text-[#00F5D4] px-5 py-3 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <Sparkles className="w-5 h-5 animate-spin" />
          <span className="font-bold text-sm">{rewardNotice}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-950/60 via-slate-900 to-indigo-950/50 border border-teal-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#00F5D4]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00F5D4]/15 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-semibold uppercase tracking-wider">
              <Atom className="w-4 h-4 animate-spin-slow" />
              Công nghệ WebGL 3D Realtime
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              Phòng Trưng Bày &amp; Xưởng Lắp Ghép <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00F5D4] to-cyan-400">Phân Tử 3D</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Trực quan hóa không gian cấu trúc phân tử, tương tác 360°, soi góc liên kết VSEPR, và <strong>Xưởng Tự Do Lắp Ghép Phân Tử 3D</strong> với tính năng bão hòa Hydrogen tự động &amp; AI định danh IUPAC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/student/chembattle"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-sm shadow-lg shadow-rose-500/20 transition transform hover:-translate-y-0.5"
            >
              <Swords className="w-4 h-4" />
              <span>Đấu trường ChemBattle</span>
            </Link>

            <Link
              href="/student/virtual-lab"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition"
            >
              <FlaskConical className="w-4 h-4 text-[#00F5D4]" />
              <span>Phòng Thí Nghiệm Ảo</span>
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
            <Layers className="w-5 h-5" />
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
            <Compass className="w-5 h-5" />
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
            <Award className="w-5 h-5" />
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
    </div>
  );
}
