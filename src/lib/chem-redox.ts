/**
 * CHEMVERSE VN — BỘ CÂN BẰNG PHƯƠNG TRÌNH OXI HÓA - KHỬ & PHẢN ỨNG HÓA HỌC ĐẠI SỐ
 * Facade re-exporting formula parser, rational RREF matrix solver, presets, and product inference.
 */

import {
  AlgebraicBalanceResult,
  ParsedSpecies,
  RedoxStepSolution,
} from "./chem-redox/types";
import {
  balanceChemicalEquation,
  normalizeUnicodeChem,
  parseChemicalSpecies,
  splitSideIntoSpecies,
  verifyBalancedEquation,
} from "./chem-redox/formula-parser";
import {
  FAMOUS_REDOX_REACTIONS,
  matchFamousPresetIfExactEquation,
} from "./chem-redox/presets";
import {
  buildDynamicStepSolution,
  predictKnownSkeletonFromReactants,
} from "./chem-redox/product-inference";

export type { AlgebraicBalanceResult, ParsedSpecies, RedoxStepSolution };
export {
  FAMOUS_REDOX_REACTIONS,
  balanceChemicalEquation,
  parseChemicalSpecies,
  splitSideIntoSpecies,
  verifyBalancedEquation,
};

function buildIncompleteRedoxResult(
  trimmed: string,
  params: {
    reducingAgent: string;
    oxidizingAgent: string;
    oxText: string;
    redText: string;
    notes: string[];
    warning: string;
    needsProductInference?: boolean;
  }
): RedoxStepSolution {
  return {
    originalEquation: `\\ce{${trimmed}}`,
    balancedEquation: trimmed,
    netIonicEquation: "",
    reducingAgent: params.reducingAgent,
    oxidizingAgent: params.oxidizingAgent,
    oxidationStates: [],
    halfReactions: {
      oxidation: params.oxText,
      reduction: params.redText,
      multiplierOx: 1,
      multiplierRed: 1,
      lcmElectrons: 1,
    },
    conservationNotes: params.notes,
    isBalanced: false,
    ...(params.needsProductInference ? { needsProductInference: true } : {}),
    warning: params.warning,
  };
}

export function balanceRedoxReaction(rawInput: string): RedoxStepSolution {
  const trimmed = rawInput.trim();
  const normalized = normalizeUnicodeChem(trimmed);

  // Case 1: Full equation with "->" (or "→", "=")
  if (normalized.includes("->")) {
    const sides = normalized.split("->");
    const rightHasUnknown = sides.length !== 2 || !sides[1].trim() || sides[1].includes("?");
    if (rightHasUnknown) {
      return buildIncompleteRedoxResult(trimmed, {
        reducingAgent: "Chưa xác định (thiếu sản phẩm vế phải)",
        oxidizingAgent: "Chưa xác định (thiếu sản phẩm vế phải)",
        oxText: "\\text{Chưa đủ dữ kiện vế phải}",
        redText: "\\text{Cần dự đoán sản phẩm trước khi cân bằng}",
        notes: ["Phương trình chưa có sản phẩm hoàn chỉnh ở vế phải."],
        needsProductInference: true,
        warning:
          "Vế phải phương trình còn thiếu hoặc chứa dấu '?'. Cần dự đoán sản phẩm trước khi cân bằng toán học.",
      });
    }

    const bal = balanceChemicalEquation(trimmed);
    if (bal.ok) {
      const exactPreset = matchFamousPresetIfExactEquation(bal, trimmed);
      if (exactPreset && verifyBalancedEquation(exactPreset.balancedEquation).isBalanced) {
        return { ...exactPreset, isBalanced: true };
      }
      return buildDynamicStepSolution(trimmed, bal);
    }

    return buildIncompleteRedoxResult(trimmed, {
      reducingAgent: "Không thể xác định do phương trình chưa hợp lệ",
      oxidizingAgent: "Không thể xác định do phương trình chưa hợp lệ",
      oxText: "\\text{Không tìm thấy nghiệm cân bằng nguyên dương}",
      redText: "\\text{Kiểm tra lại các chất ở hai vế}",
      notes: [
        bal.reason || "Phương trình không thể cân bằng theo định luật bảo toàn nguyên tố và điện tích.",
      ],
      warning:
        bal.reason || "Không thể cân bằng phương trình đã nhập — số nguyên tử hoặc điện tích hai vế không khớp.",
    });
  }

  // Case 2: Reactants-only input -> try deterministic HNO3/H2SO4/classic rules first
  const predicted = predictKnownSkeletonFromReactants(trimmed);
  if (predicted) {
    const bal = balanceChemicalEquation(predicted.skeleton);
    if (bal.ok) {
      if (predicted.presetKey && FAMOUS_REDOX_REACTIONS[predicted.presetKey]) {
        return { ...FAMOUS_REDOX_REACTIONS[predicted.presetKey], isBalanced: true };
      }
      return buildDynamicStepSolution(predicted.skeleton, bal, [
        `Đã tự động dự đoán sản phẩm theo điều kiện phản ứng: ${predicted.skeleton}.`,
      ]);
    }
  }

  // Case 3: Unknown reactants-only equation -> mark needsProductInference
  return buildIncompleteRedoxResult(trimmed, {
    reducingAgent: "Đang chờ dự đoán sản phẩm phản ứng",
    oxidizingAgent: "Đang chờ dự đoán sản phẩm phản ứng",
    oxText: "\\text{Chưa có sản phẩm ở vế phải (->)}",
    redText: "\\text{Hãy nhập đầy đủ vế phải hoặc dùng AI dự đoán sản phẩm}",
    notes: [
      "Bạn mới nhập chất tham gia (chưa có mũi tên -> và sản phẩm).",
      "Hệ thống chỉ xác nhận cân bằng hoàn chỉnh khi cả hai vế đều thỏa mãn bảo toàn nguyên tố và điện tích.",
    ],
    needsProductInference: true,
    warning:
      "Chưa đủ sản phẩm để cân bằng toán học. Vui lòng nhập đầy đủ vế phải (VD: A + B -> C + D) hoặc bật AI dự đoán sản phẩm.",
  });
}
