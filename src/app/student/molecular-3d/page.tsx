"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Atom,
  CheckCircle2,
  Layers,
  Compass,
  Award,
  Swords,
  FlaskConical,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

const MolecularViewer3D = dynamic(
  () => import("@/components/chem/MolecularViewer3D").then((m) => m.MolecularViewer3D),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-label="Đang tải mô hình phân tử 3D"
        className="w-full h-[360px] sm:h-[480px] lg:h-[620px] rounded-3xl surface-optical border border-line-strong flex flex-col items-center justify-center gap-3 text-ink-secondary"
      >
        <div className="w-10 h-10 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
        <p className="text-sm font-medium">Đang khởi tạo không gian phân tử WebGL 3D...</p>
      </div>
    ),
  }
);

export default function Molecular3DPage() {
  const { user, isLoading: sessionLoading } = useSessionGuard();
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);
  const questClaimedForUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (sessionLoading || !user?.id) return;
    if (questClaimedForUserRef.current === user.id) return;
    questClaimedForUserRef.current = user.id;

    let cancelled = false;
    let noticeTimer: ReturnType<typeof setTimeout> | null = null;

    const claimQuest = async () => {
      try {
        const res = await fetch("/api/student/gamification/quest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questId: "quest-3d" }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          awarded?: number;
          alreadyDone?: boolean;
        };
        if (!cancelled && json.ok && !json.alreadyDone && (json.awarded ?? 0) > 0) {
          setRewardNotice(
            `Đã nhận +${json.awarded} XP từ nhiệm vụ "Khám phá Phân tử 3D".`
          );
          noticeTimer = setTimeout(() => setRewardNotice(null), 5000);
        }
      } catch {
        questClaimedForUserRef.current = null;
      }
    };

    void claimQuest();
    return () => {
      cancelled = true;
      if (noticeTimer) clearTimeout(noticeTimer);
    };
  }, [sessionLoading, user?.id]);

  return (
    <main className="min-h-screen bg-canvas text-ink p-3 sm:p-5 pb-24 space-y-5">
      {/* Toast thông báo XP nhận được */}
      {rewardNotice && (
        <div
          role="status"
          className="fixed top-20 right-5 z-[60] max-w-sm bg-surface border border-success/40 text-success-ink px-4 py-3 rounded-2xl shadow-sm flex items-center gap-3 animate-panel-in"
        >
          <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
          <span className="font-semibold text-sm leading-snug tabular-nums">{rewardNotice}</span>
          <button
            type="button"
            onClick={() => setRewardNotice(null)}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg hover:bg-success-soft text-success-ink shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}

      {/* Compact Header Strip — ưu tiên tối đa không gian Above-the-Fold cho Canvas 3D */}
      <div className="surface-card px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-copper-soft border border-copper/25 items-center justify-center shrink-0">
              <Atom className="w-5 h-5 text-copper-ink shrink-0" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-lg sm:text-xl font-bold text-ink tracking-tight">
                  Phòng trưng bày &amp; xưởng lắp ghép phân tử 3D
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent/20 text-accent-ink text-xs font-semibold whitespace-nowrap shrink-0">
                  WebGL 3D
                </span>
              </div>
              <p className="text-sm text-ink-secondary line-clamp-2 leading-relaxed mt-0.5">
                Xoay 360°, quan sát góc VSEPR, lọc nhanh 58 hợp chất THPT 2025 và tự lắp ghép phân tử với AI.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/student/chembattle"
              className="btn-secondary text-xs sm:text-sm py-2 px-3 min-h-10"
            >
              <Swords className="w-4 h-4 text-sodium shrink-0" />
              <span>ChemBattle</span>
            </Link>

            <Link
              href="/student/virtual-lab"
              className="btn-secondary text-xs sm:text-sm py-2 px-3 min-h-10"
            >
              <FlaskConical className="w-4 h-4 text-copper shrink-0" />
              <span>Phòng lab ảo</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3D Viewer Main Sandbox */}
      <MolecularViewer3D />

      {/* Kiến thức nền tảng & lưu ý thi THPT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-display font-bold text-base text-ink">
            <Layers className="w-5 h-5 text-copper shrink-0" />
            <span>Quy tắc mô hình VSEPR</span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Thuyết lực đẩy cặp electron vỏ hóa trị (VSEPR) giải thích hình học không gian. Các cặp electron liên kết và không liên kết đẩy nhau ra xa nhất để tối thiểu hóa năng lượng tương tác:
          </p>
          <ul className="text-sm space-y-1.5 text-ink-secondary list-disc list-inside tabular-nums">
            <li><strong className="text-ink font-semibold">AX₂:</strong> Thẳng 180° (CO₂, BeCl₂)</li>
            <li><strong className="text-ink font-semibold">AX₃:</strong> Tam giác phẳng 120° (BF₃, SO₃)</li>
            <li><strong className="text-ink font-semibold">AX₄:</strong> Tứ diện đều 109.5° (CH₄, CCl₄)</li>
            <li><strong className="text-ink font-semibold">AX₃E:</strong> Chóp tam giác 107° (NH₃)</li>
            <li><strong className="text-ink font-semibold">AX₂E₂:</strong> Góc gấp khúc 104.5° (H₂O)</li>
          </ul>
        </div>

        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-display font-bold text-base text-ink">
            <Compass className="w-5 h-5 text-accent shrink-0" />
            <span>Lai hóa orbital nguyên tử</span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Trạng thái lai hóa quyết định trục liên kết σ và mật độ electron xen phủ bên π:
          </p>
          <ul className="text-sm space-y-1.5 text-ink-secondary list-disc list-inside tabular-nums">
            <li><strong className="text-ink font-semibold">sp³:</strong> 4 liên kết đơn, góc 109.5° (Alkane, Alcohol)</li>
            <li><strong className="text-ink font-semibold">sp²:</strong> 1 liên kết đôi σ + π, góc 120° (Alkene, vòng Benzene)</li>
            <li><strong className="text-ink font-semibold">sp:</strong> 1 liên kết ba σ + 2π, góc 180° (Alkyne, Nitrile)</li>
            <li><strong className="text-ink font-semibold">sp³d²:</strong> Bát diện 90° trong phức chất [Cu(H₂O)₆]²⁺</li>
          </ul>
        </div>

        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center gap-2.5 font-display font-bold text-base text-ink">
            <Award className="w-5 h-5 text-warning shrink-0" />
            <span>Điểm dễ nhầm trong đề thi 2025</span>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Các chi tiết học sinh thường nhầm lẫn trong câu hỏi trắc nghiệm Đúng/Sai:
          </p>
          <ul className="text-sm space-y-1.5 text-ink-secondary list-disc list-inside tabular-nums">
            <li><strong className="text-ink font-semibold">Phân cực:</strong> CO₂ có 2 liên kết C=O phân cực nhưng phân tử không phân cực do đối xứng thẳng triệt tiêu mômen lưỡng cực.</li>
            <li><strong className="text-ink font-semibold">Góc liên kết:</strong> Cặp electron tự do đẩy mạnh hơn cặp liên kết, làm co góc H-O-H của nước xuống 104.5°.</li>
            <li><strong className="text-ink font-semibold">Glucose:</strong> Dạng mạch vòng pyranose (Haworth) chiếm ưu thế (&gt;99%) trong dung dịch và tinh thể, không phải mạch hở.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
