import { ALL_118_ELEMENTS, type ChemicalElement } from "./chem-data/elements";
import {
  CATIONS,
  ANIONS,
  getSolubility,
  type CationInfo,
  type AnionInfo,
  type SolubilityCell,
} from "./chem-data/solubility-electrochem";
import { balanceRedoxReaction, verifyBalancedEquation } from "./chem-redox";
import { MCP_TOOLS, MCP_RESOURCES, normalizeIonKey } from "./mcp-shared";

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const CLI_VERSION = "1.0.0";

const HELP_TEXT = `ChemVerse VN CLI — Official Local Chemistry Toolkit (v${CLI_VERSION})
https://chem-verse-vn.vercel.app

USAGE:
  npm run cli -- <command> [arguments]
  node bin/chemverse.js <command> [arguments]

COMMANDS:
  element <query>          Look up any of the 118 elements by Z, symbol, IUPAC or Vietnamese name
  solubility <cat> <an>    Check exact aqueous solubility & precipitate color (154-pair GDPT 2018 matrix)
  redox <equation...>      Balance redox/chemical equations with half-reactions & verification
  exam-2025                Display MOET 2025 chemistry high school graduation exam blueprint (28Q / 50m / 10pt)
  mcp                      Show Model Context Protocol (MCP) endpoints, all 4 tools & all 4 resources
  version, -v, --version   Show CLI version
  help, -h, --help         Show this help message

EXAMPLES:
  npm run cli -- element Au
  npm run cli -- element 79
  npm run cli -- solubility Ba2+ SO42-
  npm run cli -- solubility Ag+ ClO3-
  npm run cli -- redox "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"
  npm run cli -- exam-2025
  npm run cli -- mcp
`;

const EXTENDED_SOLUBLE_ANIONS: Record<
  string,
  { formula: string; base: string; name: string; iupacName: string; charge: number; note: string }
> = {
  "clo3-": {
    formula: "ClO3-",
    base: "ClO3",
    name: "Clorat",
    iupacName: "Chlorate",
    charge: -1,
    note: "Tất cả các muối chlorate (ClO3-) đều tan hoàn toàn trong nước.",
  },
  "hco3-": {
    formula: "HCO3-",
    base: "HCO3",
    name: "Hiđrocacbonat",
    iupacName: "Hydrogencarbonate",
    charge: -1,
    note: "Tất cả các muối hydrogencarbonate (HCO3-) đều tan tốt trong nước.",
  },
};

function stripLatexForTerminal(text: string): string {
  return text
    .replace(/\$\$|\\\[|\\\]/g, "")
    .replace(/\\quad|\\qquad/g, " ")
    .replace(/\^\{([^}]*)\}/g, "$1")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .replace(/\$\\ce\{([^}]*)\}\$/g, "$1")
    .replace(/\\ce\{([^}]*)\}/g, "$1")
    .replace(/\$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function findElement(query: string): ChemicalElement | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;

  const exact = ALL_118_ELEMENTS.find(
    (el) =>
      String(el.z) === q ||
      el.symbol.toLowerCase() === q ||
      el.iupacName.toLowerCase() === q ||
      el.vietnameseOldName.toLowerCase() === q
  );
  if (exact) return exact;

  return ALL_118_ELEMENTS.find(
    (el) =>
      el.iupacName.toLowerCase().includes(q) ||
      el.vietnameseOldName.toLowerCase().includes(q)
  );
}

function buildExtendedSaltFormula(cation: CationInfo, anionBase: string, anionChargeAbs: number): string {
  const cCharge = Math.abs(cation.charge) || 1;
  const cationBase = cation.formula.replace(/(?:\^\{\d*[+-]\}|[+-])$/, "");
  const isPolyCation = cationBase === "NH4";

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(cCharge, anionChargeAbs);
  const cCount = anionChargeAbs / d;
  const aCount = cCharge / d;

  const cPart = cCount > 1 ? (isPolyCation ? `(${cationBase})${cCount}` : `${cationBase}${cCount}`) : cationBase;
  const aPart = aCount > 1 ? `(${anionBase})${aCount}` : anionBase;
  return `${cPart}${aPart}`;
}

function formatSolubilityStatusLabel(status: SolubilityCell["status"]): string {
  switch (status) {
    case "T":
      return "Soluble (T — Tan hoàn toàn trong nước)";
    case "K":
      return "Insoluble (K — Không tan, tạo kết tủa)";
    case "I":
      return "Slightly Soluble (I — Ít tan trong nước)";
    case "B":
      return "Unstable / Decomposes (B — Thủy phân hoặc phân hủy trong nước)";
  }
}

function handleElementCommand(args: string[]): CliResult {
  const query = args.join(" ").trim();
  if (!query) {
    return {
      exitCode: 1,
      stdout: "",
      stderr: "Error: Missing element query. Example: npm run cli -- element Au\n",
    };
  }

  const match = findElement(query);
  if (!match) {
    return {
      exitCode: 1,
      stdout: "",
      stderr: `Error: Element "${query}" not found in the 118-element periodic table. Try an atomic number (1-118), symbol (e.g. Au, Fe), IUPAC name (e.g. Gold, Iron), or Vietnamese name.\n`,
    };
  }

  const lines = [
    "--- ChemVerse VN Element Data (118-Element SSOT) ---",
    `Symbol:           ${match.symbol}`,
    `Atomic Number Z:  ${match.z}`,
    `IUPAC Name:       ${match.iupacName}`,
    `Vietnamese Name:  ${match.vietnameseOldName}`,
    `Atomic Mass:      ${match.atomicMass} u`,
    `Position:         Group ${match.group}, Period ${match.period}`,
    `Category:         ${match.category}`,
    `State (25°C):     ${match.state}`,
    `Electron Config:  ${match.electronConfig}`,
    `Oxidation States: ${match.oxidationStates}`,
    `Electronegativity:${match.electronegativity !== undefined ? ` ${match.electronegativity}` : " N/A"}`,
    "----------------------------------------------------",
  ];

  return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
}

function handleSolubilityCommand(args: string[]): CliResult {
  const rawCation = args[0]?.trim();
  const rawAnion = args[1]?.trim();

  if (!rawCation || !rawAnion) {
    return {
      exitCode: 1,
      stdout: "",
      stderr:
        "Error: Both <cation> and <anion> are required.\n" +
        "Example: npm run cli -- solubility Ba2+ SO42-\n",
    };
  }

  const normCation = normalizeIonKey(rawCation);
  const normAnion = normalizeIonKey(rawAnion);

  const cationInfo: CationInfo | undefined = CATIONS.find(
    (c) => normalizeIonKey(c.formula) === normCation
  );
  if (!cationInfo) {
    const supportedCations = CATIONS.map((c) => stripLatexForTerminal(c.formula)).join(", ");
    return {
      exitCode: 1,
      stdout: "",
      stderr: `Error: Unknown cation "${rawCation}".\nSupported cations: ${supportedCations}\n`,
    };
  }

  const anionInfo: AnionInfo | undefined = ANIONS.find(
    (a) => normalizeIonKey(a.formula) === normAnion
  );

  if (anionInfo) {
    const cell = getSolubility(cationInfo, anionInfo);
    const lines = [
      "--- ChemVerse VN Solubility Lookup (154-Pair GDPT 2018 SSOT) ---",
      `Cation:     ${stripLatexForTerminal(cationInfo.formula)} (${cationInfo.iupacName} / ${cationInfo.name})`,
      `Anion:      ${stripLatexForTerminal(anionInfo.formula)} (${anionInfo.iupacName} / ${anionInfo.name})`,
      `Compound:   ${stripLatexForTerminal(cell.compoundFormula)}`,
      `Status:     ${formatSolubilityStatusLabel(cell.status)}`,
      `Appearance: ${cell.precipitateColor ? stripLatexForTerminal(cell.precipitateColor) : "Dung dịch trong suốt / Không màu"}`,
    ];
    if (cell.netIonicEquation) {
      lines.push(`Net Ionic:  ${stripLatexForTerminal(cell.netIonicEquation)}`);
    }
    if (cell.notes) {
      lines.push(`Notes:      ${stripLatexForTerminal(cell.notes)}`);
    }
    lines.push("----------------------------------------------------------------");
    return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
  }

  const extendedAnion = EXTENDED_SOLUBLE_ANIONS[normAnion];
  if (extendedAnion) {
    const formula = buildExtendedSaltFormula(cationInfo, extendedAnion.base, Math.abs(extendedAnion.charge));
    const lines = [
      "--- ChemVerse VN Solubility Lookup (GDPT 2018 Extended Rule) ---",
      `Cation:     ${stripLatexForTerminal(cationInfo.formula)} (${cationInfo.iupacName} / ${cationInfo.name})`,
      `Anion:      ${extendedAnion.formula} (${extendedAnion.iupacName} / ${extendedAnion.name})`,
      `Compound:   ${formula}`,
      `Status:     ${formatSolubilityStatusLabel("T")}`,
      `Appearance: Dung dịch trong suốt / Không màu`,
      `Notes:      ${extendedAnion.note}`,
      "----------------------------------------------------------------",
    ];
    return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
  }

  const supportedAnions = [
    ...ANIONS.map((a) => stripLatexForTerminal(a.formula)),
    "ClO3-",
    "HCO3-",
  ].join(", ");

  return {
    exitCode: 1,
    stdout: "",
    stderr: `Error: Unknown anion "${rawAnion}".\nSupported anions: ${supportedAnions}\n`,
  };
}

function handleRedoxCommand(args: string[]): CliResult {
  const equation = args.join(" ").trim();
  if (!equation) {
    return {
      exitCode: 1,
      stdout: "",
      stderr:
        'Error: Missing chemical equation.\nExample: npm run cli -- redox "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"\n',
    };
  }

  const solution = balanceRedoxReaction(equation);
  const verification = solution.isBalanced
    ? verifyBalancedEquation(solution.balancedEquation)
    : { isBalanced: false, leftAtoms: {}, rightAtoms: {}, leftCharge: 0, rightCharge: 0 };

  if (!solution.isBalanced || !verification.isBalanced) {
    return {
      exitCode: 1,
      stdout: "",
      stderr:
        `Error: Could not mathematically balance "${equation}".\n` +
        `${solution.warning || "Please provide both reactants and valid products (e.g. A + B -> C + D)."}\n`,
    };
  }

  const lines = [
    "--- ChemVerse VN Redox Equation Balancer (Exact Rational RREF) ---",
    `Balanced Equation: ${stripLatexForTerminal(solution.balancedEquation)}`,
  ];

  if (solution.netIonicEquation) {
    lines.push(`Net Ionic:         ${stripLatexForTerminal(solution.netIonicEquation)}`);
  }

  lines.push(
    `Reducing Agent:    ${stripLatexForTerminal(solution.reducingAgent)}`,
    `Oxidizing Agent:   ${stripLatexForTerminal(solution.oxidizingAgent)}`,
    `Oxidation Half:    ${stripLatexForTerminal(solution.halfReactions.oxidation)} (x${solution.halfReactions.multiplierOx})`,
    `Reduction Half:    ${stripLatexForTerminal(solution.halfReactions.reduction)} (x${solution.halfReactions.multiplierRed})`,
    `Electrons (LCM):   ${solution.halfReactions.lcmElectrons}e`,
    `Verified:          YES (Left charge = ${verification.leftCharge}, Right charge = ${verification.rightCharge})`,
    "------------------------------------------------------------------"
  );

  return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
}

function handleExam2025Command(): CliResult {
  const lines = [
    "--- CẤU TRÚC ĐỀ THI TỐT NGHIỆP THPT MÔN HÓA HỌC TỪ NĂM 2025 ---",
    "Thời gian làm bài: 50 phút | Tổng số câu: 28 câu | Thang điểm: 10.0",
    "Phần I:   18 câu trắc nghiệm nhiều lựa chọn (4.5 điểm) — 0.25đ/câu",
    "Phần II:  4 câu trắc nghiệm Đúng/Sai đa lệnh (4.0 điểm) — 4 ý a,b,c,d (0.1 / 0.25 / 0.5 / 1.0đ)",
    "Phần III: 6 câu trắc nghiệm trả lời ngắn (1.5 điểm) — 0.25đ/câu",
    "Phân bố chương trình: Lớp 10 (10-15%) | Lớp 11 (20-25%) | Lớp 12 (60-70%)",
    "Luyện đề online: https://chem-verse-vn.vercel.app/student/exams",
  ];
  return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
}

function handleMcpCommand(): CliResult {
  const toolNames = MCP_TOOLS.map((t) => t.name).join(", ");
  const resourceLines = MCP_RESOURCES.map((r) => `  - ${r.uri} (${r.name})`);
  const lines = [
    "--- MODEL CONTEXT PROTOCOL (MCP) CONFIGURATION ---",
    "Server URL:  https://chem-verse-vn.vercel.app/api/v1/mcp",
    "Manifest:    https://chem-verse-vn.vercel.app/.well-known/mcp",
    "Transport:   Streamable HTTP (JSON-RPC 2.0)",
    `Tools (${MCP_TOOLS.length}):   ${toolNames}`,
    `Resources (${MCP_RESOURCES.length}):`,
    ...resourceLines,
    "--------------------------------------------------",
  ];
  return { exitCode: 0, stdout: `${lines.join("\n")}\n`, stderr: "" };
}

export function runChemVerseCli(argv: string[]): CliResult {
  const command = argv[0]?.trim().toLowerCase();

  if (!command || command === "help" || command === "-h" || command === "--help") {
    return { exitCode: 0, stdout: HELP_TEXT, stderr: "" };
  }

  if (command === "version" || command === "-v" || command === "--version") {
    return { exitCode: 0, stdout: `ChemVerse VN CLI v${CLI_VERSION}\n`, stderr: "" };
  }

  switch (command) {
    case "element":
      return handleElementCommand(argv.slice(1));
    case "solubility":
      return handleSolubilityCommand(argv.slice(1));
    case "redox":
      return handleRedoxCommand(argv.slice(1));
    case "exam-2025":
      return handleExam2025Command();
    case "mcp":
      return handleMcpCommand();
    default:
      return {
        exitCode: 1,
        stdout: "",
        stderr: `Unknown command: ${command}\n\n${HELP_TEXT}`,
      };
  }
}
