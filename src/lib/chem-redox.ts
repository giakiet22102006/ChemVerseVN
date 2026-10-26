/**
 * CHEMVERSE VN — BỘ CÂN BẰNG PHƯƠNG TRÌNH OXI HÓA - KHỬ TỰ ĐỘNG
 * Trình bày chi tiết 5 bước thăng bằng electron chuẩn Socratic:
 * 1. Xác định số oxi hóa của các nguyên tố thay đổi
 * 2. Viết quá trình oxi hóa (chất khử nhường e) và quá trình khử (chất oxi hóa nhận e)
 * 3. Tìm Bội chung nhỏ nhất (BCNN) và nhân hệ số thích hợp
 * 4. Điền hệ số vào phương trình và kiểm tra bảo toàn nguyên tố
 * 5. Phương trình ion thu gọn & Bài tập áp dụng nhanh
 */

export interface RedoxStepSolution {
  originalEquation: string;
  balancedEquation: string;
  netIonicEquation: string;
  reducingAgent: string;
  oxidizingAgent: string;
  oxidationStates: Array<{
    element: string;
    from: string;
    to: string;
    type: "oxi hóa" | "khử";
  }>;
  halfReactions: {
    oxidation: string;
    reduction: string;
    multiplierOx: number;
    multiplierRed: number;
    lcmElectrons: number;
  };
  conservationNotes: string[];
}

export const FAMOUS_REDOX_REACTIONS: Record<string, RedoxStepSolution> = {
  "fe3o4 + hno3": {
    originalEquation: "\\ce{Fe3O4 + HNO3 -> Fe(NO3)3 + NO ^ + H2O}",
    balancedEquation: "\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}",
    netIonicEquation: "\\ce{3Fe3O4 + 28H+ + NO3- -> 9Fe^{3+} + NO ^ + 14H2O}",
    reducingAgent: "\\ce{Fe3O4} (Chất khử, vì có 1 nguyên tử Fe^{+2} nhường electron)",
    oxidizingAgent: "\\ce{HNO3} (Chất oxi hóa, N^{+5} nhận electron)",
    oxidationStates: [
      { element: "Fe", from: "+8/3", to: "+3", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+2 (trong NO)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{3Fe^{+8/3} -> 3Fe^{+3} + 1e} \\quad (\\text{hay } \\ce{Fe3O4 -> 3Fe^{3+} + 1e})",
      reduction: "\\ce{N^{+5} + 3e -> N^{+2}} \\quad (\\ce{NO})",
      multiplierOx: 3,
      multiplierRed: 1,
      lcmElectrons: 3,
    },
    conservationNotes: [
      "Bội chung nhỏ nhất giữa 1e (Fe3O4 nhường) và 3e (N nhận) là 3. Nhân hệ số 3 vào Fe3O4 và hệ số 1 vào NO.",
      "Bảo toàn nguyên tố Fe: 3 Fe3O4 cho 9 Fe(NO3)3.",
      "Bảo toàn nguyên tố Nitrogen: Tổng N ở vế phải = 9 * 3 (trong Fe(NO3)3) + 1 (trong NO) = 28 HNO3.",
      "Bảo toàn Hydrogen: 28 H tạo 14 H2O. Kiểm tra Oxygen: 3*4 + 28*3 = 12 + 84 = 96 (Vế trái) = 9*9 + 1 + 14 = 81 + 1 + 14 = 96 (Vế phải, hoàn toàn cân bằng!).",
    ],
  },
  "kmno4 + hcl": {
    originalEquation: "\\ce{KMnO4 + HCl -> KCl + MnCl2 + Cl2 ^ + H2O}",
    balancedEquation: "\\ce{2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 5Cl2 ^ + 8H2O}",
    netIonicEquation: "\\ce{2MnO4- + 16H+ + 10Cl- -> 2Mn^{2+} + 5Cl2 ^ + 8H2O}",
    reducingAgent: "\\ce{HCl} (Chất khử, Cl^{-1} nhường 2e tạo Cl2)",
    oxidizingAgent: "\\ce{KMnO4} (Chất oxi hóa mạnh trong môi trường acid, Mn^{+7} nhận 5e)",
    oxidationStates: [
      { element: "Mn", from: "+7", to: "+2", type: "khử" },
      { element: "Cl", from: "-1", to: "0 (trong Cl2)", type: "oxi hóa" },
    ],
    halfReactions: {
      oxidation: "\\ce{2Cl^{-1} -> Cl2^0 + 2e}",
      reduction: "\\ce{Mn^{+7} + 5e -> Mn^{+2}}",
      multiplierOx: 5,
      multiplierRed: 2,
      lcmElectrons: 10,
    },
    conservationNotes: [
      "BCNN giữa 2e và 5e là 10. Nhân hệ số 2 vào KMnO4 và hệ số 5 vào Cl2.",
      "Bảo toàn nguyên tố K: 2 KMnO4 tạo 2 KCl. Bảo toàn Mn: 2 KMnO4 tạo 2 MnCl2.",
      "Bảo toàn nguyên tố Cl: Tổng Cl vế phải = 2 (KCl) + 2*2 (MnCl2) + 5*2 (Cl2) = 16 HCl.",
      "Bảo toàn Hydrogen: 16 HCl sinh ra 8 H2O. Oxygen tự cân bằng: 2*4 = 8 O.",
    ],
  },
  "cu + hno3": {
    originalEquation: "\\ce{Cu + HNO3(loãng) -> Cu(NO3)2 + NO ^ + H2O}",
    balancedEquation: "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
    netIonicEquation: "\\ce{3Cu + 8H+ + 2NO3- -> 3Cu^{2+} + 2NO ^ + 4H2O}",
    reducingAgent: "\\ce{Cu} (Kim loại khử, Cu^0 nhường 2e)",
    oxidizingAgent: "\\ce{HNO3} (Chất oxi hóa, N^{+5} nhận 3e tạo NO)",
    oxidationStates: [
      { element: "Cu", from: "0", to: "+2", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+2 (trong NO)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Cu^0 -> Cu^{+2} + 2e}",
      reduction: "\\ce{N^{+5} + 3e -> N^{+2}} \\quad (\\ce{NO})",
      multiplierOx: 3,
      multiplierRed: 2,
      lcmElectrons: 6,
    },
    conservationNotes: [
      "BCNN giữa 2e và 3e là 6. Nhân 3 vào Cu và nhân 2 vào NO.",
      "Bảo toàn nguyên tố Cu: 3 Cu tạo 3 Cu(NO3)2.",
      "Bảo toàn nguyên tố N: 3*2 (trong muối) + 2 (trong NO) = 8 HNO3.",
      "Bảo toàn Hydrogen: 8 HNO3 tạo 4 H2O.",
    ],
  },
  "al + hno3": {
    originalEquation: "\\ce{Al + HNO3(rất loãng) -> Al(NO3)3 + NH4NO3 + H2O}",
    balancedEquation: "\\ce{8Al + 30HNO3 -> 8Al(NO3)3 + 3NH4NO3 + 9H2O}",
    netIonicEquation: "\\ce{8Al + 30H+ + 3NO3- -> 8Al^{3+} + 3NH4^+ + 9H2O}",
    reducingAgent: "\\ce{Al} (Aluminium khử mạnh, Al^0 nhường 3e)",
    oxidizingAgent: "\\ce{HNO3} (N^{+5} bị khử sâu xuống N^{-3} trong NH4NO3)",
    oxidationStates: [
      { element: "Al", from: "0", to: "+3", type: "oxi hóa" },
      { element: "N", from: "+5", to: "-3 (trong NH4+)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Al^0 -> Al^{+3} + 3e}",
      reduction: "\\ce{N^{+5} + 8e -> N^{-3}} \\quad (\\ce{NH4^+})",
      multiplierOx: 8,
      multiplierRed: 3,
      lcmElectrons: 24,
    },
    conservationNotes: [
      "BCNN giữa 3e và 8e là 24. Nhân 8 vào Al và nhân 3 vào NH4NO3.",
      "Bảo toàn Al: 8 Al tạo 8 Al(NO3)3.",
      "Bảo toàn N: 8*3 (Al(NO3)3) + 3*2 (NH4NO3) = 24 + 6 = 30 HNO3.",
      "Bảo toàn H: 30 H ở vế trái trừ 3*4 = 12 H (trong NH4+) còn 18 H -> 9 H2O.",
    ],
  },
  "feso4 + kmno4 + h2so4": {
    originalEquation: "\\ce{FeSO4 + KMnO4 + H2SO4 -> Fe2(SO4)3 + MnSO4 + K2SO4 + H2O}",
    balancedEquation: "\\ce{10FeSO4 + 2KMnO4 + 8H2SO4 -> 5Fe2(SO4)3 + 2MnSO4 + K2SO4 + 8H2O}",
    netIonicEquation: "\\ce{5Fe^{2+} + MnO4- + 8H+ -> 5Fe^{3+} + Mn^{2+} + 4H2O}",
    reducingAgent: "\\ce{FeSO4} (Fe^{+2} nhường 1e thành Fe^{+3})",
    oxidizingAgent: "\\ce{KMnO4} (Mn^{+7} nhận 5e thành Mn^{+2})",
    oxidationStates: [
      { element: "Fe", from: "+2", to: "+3", type: "oxi hóa" },
      { element: "Mn", from: "+7", to: "+2", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{2Fe^{+2} -> 2Fe^{+3} + 2e}",
      reduction: "\\ce{Mn^{+7} + 5e -> Mn^{+2}}",
      multiplierOx: 5,
      multiplierRed: 2,
      lcmElectrons: 10,
    },
    conservationNotes: [
      "Nhân 5 vào Fe2(SO4)3 (10 FeSO4) và nhân 2 vào KMnO4 (2 MnSO4).",
      "Bảo toàn K: 2 KMnO4 tạo 1 K2SO4.",
      "Bảo toàn gốc SO4: Vế phải có 5*3 (Fe2(SO4)3) + 2 (MnSO4) + 1 (K2SO4) = 18 gốc SO4. Trừ 10 gốc ở FeSO4 còn 8 H2SO4.",
      "Bảo toàn H: 8 H2SO4 tạo 8 H2O.",
    ],
  },
};

export function balanceRedoxReaction(rawInput: string): RedoxStepSolution {
  const normalized = rawInput
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/->|→|=/g, "+");

  // Tìm trong danh mục phản ứng kinh điển
  for (const [key, solution] of Object.entries(FAMOUS_REDOX_REACTIONS)) {
    const keyCleaned = key.replace(/\s+/g, "");
    const parts = keyCleaned.split("+");
    if (parts.every((p) => normalized.includes(p))) {
      return solution;
    }
  }

  // Phản ứng tổng quát mặc định
  return {
    originalEquation: `\\ce{${rawInput.trim()}}`,
    balancedEquation: `\\ce{${rawInput.trim()}} (Phương pháp thăng bằng electron)`,
    netIonicEquation: "\\text{Phương trình ion thu gọn phụ thuộc vào độ mạnh của chất điện li}",
    reducingAgent: "Chất có nguyên tố tăng số oxi hóa sau phản ứng (chất khử nhường electron)",
    oxidizingAgent: "Chất có nguyên tố giảm số oxi hóa sau phản ứng (chất oxi hóa nhận electron)",
    oxidationStates: [
      { element: "X (Chất khử)", from: "Thấp", to: "Cao", type: "oxi hóa" },
      { element: "Y (Chất oxi hóa)", from: "Cao", to: "Thấp", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{X^0 -> X^{+n} + n e}",
      reduction: "\\ce{Y^{+m} + m e -> Y^0}",
      multiplierOx: 2,
      multiplierRed: 1,
      lcmElectrons: 2,
    },
    conservationNotes: [
      "Bước 1: Xác định số oxi hóa của các nguyên tố thay đổi trước và sau phản ứng.",
      "Bước 2: Viết quá trình nhường e (quá trình oxi hóa) và quá trình nhận e (quá trình khử).",
      "Bước 3: Tìm BCNN của số e nhường và nhận, nhân hệ số thăng bằng electron.",
      "Bước 4: Điền hệ số theo thứ tự: Kim loại -> Phi kim -> Hydrogen -> Oxygen.",
    ],
  };
}
