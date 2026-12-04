import { AlgebraicBalanceResult, RedoxStepSolution } from "./types";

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
      "Bảo toàn Hydrogen: 28 H tạo 14 H2O. Kiểm tra Oxygen: 3*4 + 28*3 = 96 = 9*9 + 1 + 14.",
    ],
    isBalanced: true,
    coefficients: [3, 28, 9, 1, 14],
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
    isBalanced: true,
    coefficients: [2, 16, 2, 2, 5, 8],
  },
  "cu + hno3 dac": {
    originalEquation: "\\ce{Cu + HNO3(đặc) -> Cu(NO3)2 + NO2 ^ + H2O}",
    balancedEquation: "\\ce{Cu + 4HNO3 -> Cu(NO3)2 + 2NO2 ^ + 2H2O}",
    netIonicEquation: "\\ce{Cu + 4H+ + 2NO3- -> Cu^{2+} + 2NO2 ^ + 2H2O}",
    reducingAgent: "\\ce{Cu} (Kim loại khử, Cu^0 nhường 2e)",
    oxidizingAgent: "\\ce{HNO3} đặc (N^{+5} nhận 1e tạo khí nâu đỏ NO2)",
    oxidationStates: [
      { element: "Cu", from: "0", to: "+2", type: "oxi hóa" },
      { element: "N", from: "+5", to: "+4 (trong NO2)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Cu^0 -> Cu^{+2} + 2e}",
      reduction: "\\ce{N^{+5} + 1e -> N^{+4}} \\quad (\\ce{NO2})",
      multiplierOx: 1,
      multiplierRed: 2,
      lcmElectrons: 2,
    },
    conservationNotes: [
      "Với HNO3 đặc, sản phẩm khử chủ yếu là khí NO2 màu nâu đỏ (N từ +5 xuống +4), không phải NO.",
      "BCNN giữa 2e và 1e là 2. Nhân 1 vào Cu và nhân 2 vào NO2.",
      "Bảo toàn N: 1*2 (trong Cu(NO3)2) + 2 (trong NO2) = 4 HNO3. Bảo toàn H: 4 HNO3 -> 2 H2O.",
    ],
    isBalanced: true,
    coefficients: [1, 4, 1, 2, 2],
  },
  "cu + hno3": {
    originalEquation: "\\ce{Cu + HNO3(loãng) -> Cu(NO3)2 + NO ^ + H2O}",
    balancedEquation: "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
    netIonicEquation: "\\ce{3Cu + 8H+ + 2NO3- -> 3Cu^{2+} + 2NO ^ + 4H2O}",
    reducingAgent: "\\ce{Cu} (Kim loại khử, Cu^0 nhường 2e)",
    oxidizingAgent: "\\ce{HNO3} loãng (Chất oxi hóa, N^{+5} nhận 3e tạo khí NO)",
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
      "Với HNO3 loãng, sản phẩm khử của N^{+5} thường là khí NO không màu (hóa nâu ngoài không khí).",
      "BCNN giữa 2e và 3e là 6. Nhân 3 vào Cu và nhân 2 vào NO.",
      "Bảo toàn Cu: 3 Cu tạo 3 Cu(NO3)2. Bảo toàn N: 3*2 + 2 = 8 HNO3 -> 4 H2O.",
    ],
    isBalanced: true,
    coefficients: [3, 8, 3, 2, 4],
  },
  "fe + h2so4 dac nong": {
    originalEquation: "\\ce{Fe + H2SO4(đặc, nóng) -> Fe2(SO4)3 + SO2 ^ + H2O}",
    balancedEquation: "\\ce{2Fe + 6H2SO4 -> Fe2(SO4)3 + 3SO2 ^ + 6H2O}",
    netIonicEquation: "\\ce{2Fe + 6H2SO4(đặc, nóng) -> Fe2(SO4)3 + 3SO2 ^ + 6H2O}",
    reducingAgent: "\\ce{Fe} (Fe^0 bị oxi hóa lên mức cao nhất Fe^{+3})",
    oxidizingAgent: "\\ce{H2SO4} đặc, nóng (S^{+6} nhận 2e tạo khí SO2 mùi hắc)",
    oxidationStates: [
      { element: "Fe", from: "0", to: "+3", type: "oxi hóa" },
      { element: "S", from: "+6", to: "+4 (trong SO2)", type: "khử" },
    ],
    halfReactions: {
      oxidation: "\\ce{Fe^0 -> Fe^{+3} + 3e}",
      reduction: "\\ce{S^{+6} + 2e -> S^{+4}} \\quad (\\ce{SO2})",
      multiplierOx: 2,
      multiplierRed: 3,
      lcmElectrons: 6,
    },
    conservationNotes: [
      "Lưu ý: Fe bị thụ động hóa trong H2SO4 đặc, nguội; chỉ phản ứng mạnh khi đun nóng để lên Fe^{+3}.",
      "BCNN giữa 3e và 2e là 6. Nhân 2 vào Fe (1 Fe2(SO4)3) và nhân 3 vào SO2.",
      "Bảo toàn S: 3 (trong Fe2(SO4)3) + 3 (trong SO2) = 6 H2SO4 -> 6 H2O.",
    ],
    isBalanced: true,
    coefficients: [2, 6, 1, 3, 6],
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
    isBalanced: true,
    coefficients: [8, 30, 8, 3, 9],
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
    isBalanced: true,
    coefficients: [10, 2, 8, 5, 2, 1, 8],
  },
};

export function hasConcentratedHint(lowerInput: string): boolean {
  return /đặc|(?:^|[^a-z])dac(?=$|[^a-z])|concentrated|\bconc\b/i.test(lowerInput);
}

interface PresetMatcherRule {
  presetKey: keyof typeof FAMOUS_REDOX_REACTIONS;
  reactants: string[];
  requiredProducts: string[];
  forbiddenProducts?: string[];
  requireNotConcentrated?: boolean;
}

const PRESET_MATCHERS: PresetMatcherRule[] = [
  { presetKey: "fe3o4 + hno3", reactants: ["Fe3O4", "HNO3"], requiredProducts: ["NO"], forbiddenProducts: ["NO2"] },
  { presetKey: "kmno4 + hcl", reactants: ["KMnO4", "HCl"], requiredProducts: ["Cl2"] },
  { presetKey: "cu + hno3 dac", reactants: ["Cu", "HNO3"], requiredProducts: ["NO2"] },
  { presetKey: "cu + hno3", reactants: ["Cu", "HNO3"], requiredProducts: ["NO"], requireNotConcentrated: true },
  { presetKey: "fe + h2so4 dac nong", reactants: ["Fe", "H2SO4"], requiredProducts: ["Fe2(SO4)3", "SO2"] },
  { presetKey: "al + hno3", reactants: ["Al", "HNO3"], requiredProducts: ["NH4NO3"] },
  { presetKey: "feso4 + kmno4 + h2so4", reactants: ["FeSO4", "KMnO4", "H2SO4"], requiredProducts: ["Fe2(SO4)3"] },
];

export function matchFamousPresetIfExactEquation(
  bal: AlgebraicBalanceResult,
  rawInput: string
): RedoxStepSolution | null {
  const rSet = new Set(bal.reactants.map((s) => s.formula));
  const pSet = new Set(bal.products.map((s) => s.formula));
  const isConc = hasConcentratedHint(rawInput.toLowerCase());

  for (const rule of PRESET_MATCHERS) {
    if (rSet.size !== rule.reactants.length) continue;
    if (!rule.reactants.every((r) => rSet.has(r))) continue;
    if (!rule.requiredProducts.every((p) => pSet.has(p))) continue;
    if (rule.forbiddenProducts?.some((p) => pSet.has(p))) continue;
    if (rule.requireNotConcentrated && isConc) continue;
    return FAMOUS_REDOX_REACTIONS[rule.presetKey];
  }

  return null;
}
