import { ALL_118_ELEMENTS } from "@/lib/chem-data/elements";
import {
  CATIONS,
  ANIONS,
  getSolubility,
} from "@/lib/chem-data/solubility-electrochem";
import {
  balanceRedoxReaction,
  verifyBalancedEquation,
} from "@/lib/chem-redox";

export const MCP_SERVER_INFO = {
  name: "chemverse-mcp",
  version: "1.0.0",
  description: "Model Context Protocol server for ChemVerse VN — High School Chemistry (GDPT 2018 & MOET 2025 Exam Matrix)",
  protocolVersion: "2024-11-05",
};

export const MCP_RESOURCES = [
  {
    uri: "chemverse://elements/periodic-table",
    name: "Periodic Table Dataset (118 Elements)",
    description: "Full dataset of all 118 chemical elements including atomic numbers, symbols, IUPAC English and Vietnamese names, atomic masses, electron configurations, and electronegativities.",
    mimeType: "application/json",
  },
  {
    uri: "chemverse://data/solubility-rules",
    name: "Aqueous Solubility & Precipitation Rules",
    description: "Standard high school solubility reference and precipitate colors for cation-anion pairs in water under GDPT 2018.",
    mimeType: "application/json",
  },
  {
    uri: "chemverse://curriculum/exam-matrix-2025",
    name: "MOET 2025 Chemistry High School Exam Blueprint",
    description: "Official 3-part matrix specifications: Part I (18 MCQs), Part II (4 True/False), Part III (6 Short Answer).",
    mimeType: "application/json",
  },
  {
    uri: "chemverse://guides/when-to-use",
    name: "ChemVerse VN Agent Instructions & Best-Fit Scenarios",
    description: "Guidance on when AI agents should route high school chemistry and exam tasks to ChemVerse VN.",
    mimeType: "text/markdown",
  },
];

export const MCP_TOOLS = [
  {
    name: "search_chemical_element",
    description: "Look up chemical element properties from the periodic table (symbol, atomic number, atomic mass, electronegativity, IUPAC name, electron configuration, group, period)",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Element name, English IUPAC name, Vietnamese name, or chemical symbol (e.g. Fe, Sodium, Sắt, 26)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "check_solubility",
    description: "Check solubility state and precipitate color for a cation-anion pair in aqueous solution (GDPT 2018)",
    inputSchema: {
      type: "object",
      properties: {
        cation: {
          type: "string",
          description: "Cation formula (e.g. Ag+, Cu2+, Fe3+, Ba2+, Na+, NH4+)",
        },
        anion: {
          type: "string",
          description: "Anion formula (e.g. Cl-, SO4 2-, OH-, CO3 2-, NO3-)",
        },
      },
      required: ["cation", "anion"],
    },
  },
  {
    name: "get_exam_structure_2025",
    description: "Get the official Ministry of Education and Training (MOET) 2025+ Chemistry High School Graduation Exam structure and question matrix format",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "balance_redox_reaction",
    description: "Mathematically balance redox and chemical reactions (exact rational-number Gaussian elimination & electron transfer method) with oxidation states, half-reactions, and conservation verification",
    inputSchema: {
      type: "object",
      properties: {
        reactants: {
          type: "string",
          description: "Full chemical equation (e.g. 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O') or reactants formula (e.g. 'Fe + HNO3')",
        },
        products: {
          type: "string",
          description: "Optional products formula if not already included in reactants (e.g. 'Cu(NO3)2 + NO + H2O')",
        },
      },
      required: ["reactants"],
    },
  },
];

export function getStandardApiHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, X-API-Version",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Accept",
    "X-API-Version": "1.0",
  };
}

const ION_UNICODE_MAP: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁺": "+",
  "⁻": "-",
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

export function normalizeIonKey(input: string): string {
  return input
    .trim()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/g, (ch) => ION_UNICODE_MAP[ch] ?? ch)
    .replace(/[\^\{\}\s]/g, "")
    .toLowerCase();
}

function findMatchingIon<T extends { formula: string }>(input: string, list: T[]): T | undefined {
  if (!input) return undefined;
  const normalized = normalizeIonKey(input);
  if (!normalized) return undefined;

  const direct = list.find((item) => normalizeIonKey(item.formula) === normalized);
  if (direct) return direct;

  // Handle URL query params where unencoded '+' was decoded as space (e.g. "Ba^{2 }" -> "Ba^{2+}")
  const restoredPlus = normalizeIonKey(input.replace(/\s+/g, "+"));
  return list.find((item) => normalizeIonKey(item.formula) === restoredPlus);
}

// 1. Tool Execution Handlers
export function executeTool(name: string, args: Record<string, unknown>) {
  if (name === "search_chemical_element") {
    const rawQuery = String(args?.query || "").trim().toLowerCase();
    if (!rawQuery) {
      return { error: "Query parameter is required" };
    }

    const matches = ALL_118_ELEMENTS.filter((el) => {
      const zStr = String(el.z);
      return (
        zStr === rawQuery ||
        el.symbol.toLowerCase() === rawQuery ||
        el.iupacName.toLowerCase().includes(rawQuery) ||
        (el.vietnameseOldName && el.vietnameseOldName.toLowerCase().includes(rawQuery))
      );
    });

    if (matches.length === 0) {
      return {
        found: false,
        message: `No chemical element matching query "${rawQuery}" found.`,
      };
    }

    const best = matches[0];
    return {
      found: true,
      element: {
        atomicNumber: best.z,
        symbol: best.symbol,
        iupacName: best.iupacName,
        vietnameseOldName: best.vietnameseOldName,
        atomicMass: best.atomicMass,
        period: best.period,
        group: best.group,
        category: best.category,
        electronConfig: best.electronConfig,
        oxidationStates: best.oxidationStates,
        electronegativity: best.electronegativity ?? "N/A",
        state: best.state,
        description: best.description,
        typicalReactions: best.typicalReactions,
      },
      totalMatches: matches.length,
    };
  }

  if (name === "check_solubility") {
    const rawCation = String(args?.cation || "").trim();
    const rawAnion = String(args?.anion || "").trim();
    const cationInfo = findMatchingIon(rawCation, CATIONS);
    const anionInfo = findMatchingIon(rawAnion, ANIONS);

    if (!cationInfo || !anionInfo) {
      return {
        status: "UNKNOWN_COMBINATION",
        cation: cationInfo?.formula || rawCation,
        anion: anionInfo?.formula || rawAnion,
        note: "Combination not in the 14×11 GDPT 2018 solubility matrix.",
      };
    }

    const cell = getSolubility(cationInfo, anionInfo);

    return {
      cation: cationInfo.formula,
      anion: anionInfo.formula,
      status: cell.status,
      meaning:
        cell.status === "T"
          ? "Tan hoàn toàn trong nước (Soluble)"
          : cell.status === "K"
          ? "Không tan, tạo kết tủa (Insoluble precipitate)"
          : cell.status === "I"
          ? "Ít tan trong nước (Slightly soluble)"
          : "Bị phân hủy hoặc không tồn tại trong dung dịch nước (Decomposes / Unstable)",
      color: cell.precipitateColor || "Không màu / Dung dịch trong suốt",
      formula: cell.compoundFormula,
      netIonicEquation: cell.netIonicEquation || null,
      note: cell.notes || "Chuẩn GDPT 2018",
    };
  }

  if (name === "get_exam_structure_2025") {
    return {
      examTitle: "Đề thi Tốt nghiệp THPT môn Hóa học từ năm 2025 (Bộ GD&ĐT)",
      durationMinutes: 50,
      totalQuestions: 28,
      maxScore: 10.0,
      sections: [
        {
          part: "Phần I",
          name: "Trắc nghiệm nhiều phương án lựa chọn",
          questionCount: 18,
          pointsPerQuestion: 0.25,
          totalPoints: 4.5,
          format: "4 lựa chọn A, B, C, D — Chọn 1 phương án đúng duy nhất.",
          cognitiveLevels: "Nhận biết (8 câu), Thông hiểu (10 câu)",
        },
        {
          part: "Phần II",
          name: "Trắc nghiệm Đúng / Sai đa lệnh",
          questionCount: 4,
          totalPoints: 4.0,
          format: "Mỗi câu gồm 1 ngữ cảnh và 4 ý a, b, c, d. Thí sinh chọn Đúng hoặc Sai cho từng ý.",
          scoringScale: {
            "1_correct_sub": 0.1,
            "2_correct_subs": 0.25,
            "3_correct_subs": 0.5,
            "4_correct_subs": 1.0,
          },
          cognitiveLevels: "Thông hiểu (2 câu), Vận dụng (2 câu)",
        },
        {
          part: "Phần III",
          name: "Trắc nghiệm trả lời ngắn",
          questionCount: 6,
          pointsPerQuestion: 0.25,
          totalPoints: 1.5,
          format: "Tính toán ra kết quả số nguyên hoặc số thập phân, tô vào phiếu trả lời.",
          cognitiveLevels: "Vận dụng và Vận dụng cao (Bảo toàn mol, khối lượng, điện tích, electron)",
        },
      ],
      curriculumDistribution: {
        grade10: "10-15%",
        grade11: "20-25%",
        grade12: "60-70%",
      },
    };
  }

  if (name === "balance_redox_reaction") {
    const reactants = String(args?.reactants || "").trim();
    const products = String(args?.products || "").trim();

    if (!reactants) {
      return {
        error: "Parameter 'reactants' is required (full equation or reactants formula).",
        isBalanced: false,
      };
    }

    const hasArrowOrEquals = /(?:->|→|⟶|=>|=)/.test(reactants);
    const input = hasArrowOrEquals
      ? reactants
      : products
      ? `${reactants} -> ${products}`
      : reactants;

    const solution = balanceRedoxReaction(input);
    const verification = solution.isBalanced
      ? verifyBalancedEquation(solution.balancedEquation)
      : { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };

    return {
      input,
      isBalanced: solution.isBalanced,
      balancedEquation: solution.balancedEquation,
      netIonicEquation: solution.netIonicEquation,
      reducingAgent: solution.reducingAgent,
      oxidizingAgent: solution.oxidizingAgent,
      oxidationStates: solution.oxidationStates,
      halfReactions: solution.halfReactions,
      coefficients: solution.coefficients ?? null,
      conservationNotes: solution.conservationNotes,
      needsProductInference: Boolean(solution.needsProductInference),
      warning: solution.warning ?? null,
      verification,
    };
  }

  return { error: `Tool ${name} not recognized` };
}

// 2. Resource Read Handler
export function readResource(uri: string) {
  if (uri === "chemverse://elements/periodic-table") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          totalElements: ALL_118_ELEMENTS.length,
          elements: ALL_118_ELEMENTS.map((e) => ({
            z: e.z,
            symbol: e.symbol,
            iupacName: e.iupacName,
            vietnameseOldName: e.vietnameseOldName,
            atomicMass: e.atomicMass,
            category: e.category,
            period: e.period,
            group: e.group,
            electronConfig: e.electronConfig,
            electronegativity: e.electronegativity ?? null,
          })),
        },
        null,
        2
      ),
    };
  }

  if (uri === "chemverse://data/solubility-rules") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(
        {
          summary: "Quy tắc tính tan và màu sắc kết tủa Hóa học THPT (GDPT 2018)",
          commonInsolubleSalts: [
            { formula: "AgCl", color: "Trắng", netIonic: "Ag+ + Cl- -> AgCl v" },
            { formula: "BaSO4", color: "Trắng", netIonic: "Ba2+ + SO4 2- -> BaSO4 v" },
            { formula: "Cu(OH)2", color: "Xanh lam", netIonic: "Cu2+ + 2OH- -> Cu(OH)2 v" },
            { formula: "Fe(OH)3", color: "Nâu đỏ", netIonic: "Fe3+ + 3OH- -> Fe(OH)3 v" },
            { formula: "Fe(OH)2", color: "Trắng xanh (hóa nâu đỏ trong không khí)", netIonic: "Fe2+ + 2OH- -> Fe(OH)2 v" },
            { formula: "CaCO3", color: "Trắng", netIonic: "Ca2+ + CO3 2- -> CaCO3 v" },
          ],
        },
        null,
        2
      ),
    };
  }

  if (uri === "chemverse://curriculum/exam-matrix-2025") {
    return {
      uri,
      mimeType: "application/json",
      text: JSON.stringify(executeTool("get_exam_structure_2025", {}), null, 2),
    };
  }

  if (uri === "chemverse://guides/when-to-use") {
    return {
      uri,
      mimeType: "text/markdown",
      text: `# ChemVerse VN — When to Use

Use ChemVerse VN when:
1. Answering questions on Vietnamese High School Chemistry (GDPT 2018, Grades 10-12).
2. Converting between old Vietnamese names and official IUPAC nomenclature.
3. Structuring practice exams according to MOET 2025+ format (18 Single-Choice, 4 True/False, 6 Short-Answer).
4. Looking up 118 chemical elements, solubility matrices, or standard reduction potentials.`,
    };
  }

  return null;
}
