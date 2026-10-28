import { NextRequest, NextResponse } from "next/server";
import { ALL_118_ELEMENTS } from "@/lib/chem-data/elements";
import {
  CATIONS,
  ANIONS,
  SOLUBILITY_DATABASE,
  REDOX_SERIES,
} from "@/lib/chem-data/solubility-electrochem";

export const dynamic = "force-dynamic";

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
    description: "Provide guidance, oxidation states, and electron transfer steps for balancing redox reactions",
    inputSchema: {
      type: "object",
      properties: {
        reactants: {
          type: "string",
          description: "Reactants formula (e.g. Fe + HNO3 or Cu + AgNO3)",
        },
        products: {
          type: "string",
          description: "Optional products formula if known",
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
    "RateLimit-Limit": "120",
    "RateLimit-Remaining": "119",
    "RateLimit-Reset": "60",
    "RateLimit-Policy": "120;w=60",
    "X-RateLimit-Limit": "120",
    "X-RateLimit-Remaining": "119",
    "X-RateLimit-Reset": "60",
  };
}

function findMatchingIonFormula(input: string, list: { formula: string }[]): string {
  if (!input) return "";
  const raw = input.trim();
  const exact = list.find((item) => item.formula.toLowerCase() === raw.toLowerCase());
  if (exact) return exact.formula;

  const withPlus = raw.replace(/\s+/g, "+");
  const exactWithPlus = list.find((item) => item.formula.toLowerCase() === withPlus.toLowerCase());
  if (exactWithPlus) return exactWithPlus.formula;

  const strippedInput = raw
    .replace(/[\^\{\}\s]/g, "")
    .toLowerCase();
  const found = list.find(
    (item) => item.formula.replace(/[\^\{\}\s]/g, "").toLowerCase() === strippedInput
  );
  if (found) return found.formula;

  return raw;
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
    const cation = findMatchingIonFormula(rawCation, CATIONS);
    const anion = findMatchingIonFormula(rawAnion, ANIONS);
    const key = `${cation}_${anion}`;
    const cell = SOLUBILITY_DATABASE[key];

    if (!cell) {
      return {
        status: "UNKNOWN_COMBINATION",
        cation,
        anion,
        note: "Combination not in database or uncommon at high school level.",
      };
    }

    return {
      cation,
      anion,
      status: cell.status,
      meaning:
        cell.status === "T"
          ? "Tan hoàn toàn trong nước (Soluble)"
          : cell.status === "K"
          ? "Không tan, tạo kết tủa (Insoluble precipitate)"
          : cell.status === "I"
          ? "Ít tan trong nước (Slightly soluble)"
          : "Bị phân hủy hoặc không tồn tại trong dung dịch nước (Decomposes / Unstable)",
      color: cell.precipitateColor || "Không màu / Trắng",
      formula: cell.compoundFormula || `${cation}${anion}`,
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
    const reactants = String(args?.reactants || "");
    const products = String(args?.products || "");

    return {
      reactants,
      products,
      method: "Phương pháp Thăng bằng Electron (Electron Transfer Method)",
      steps: [
        "1. Xác định số oxi hóa của các nguyên tố có sự thay đổi trước và sau phản ứng.",
        "2. Viết quá trình oxi hóa (chất khử nhường e) và quá trình khử (chất oxi hóa nhận e).",
        "3. Tìm hệ số chung nhỏ nhất sao cho Tổng số e nhường = Tổng số e nhận.",
        "4. Đặt hệ số vào các chất tương ứng trong phương trình phản ứng.",
        "5. Kiểm tra cân bằng các nguyên tố còn lại theo thứ tự: Kim loại -> Phi kim -> Hydro -> Oxy.",
      ],
      conservationRule: "Σ mol e nhường = Σ mol e nhận",
      redoxCouplesReference: REDOX_SERIES.slice(0, 5).map((r) => ({
        couple: r.displayName || `${r.oxidizedForm}/${r.reducedForm}`,
        standardPotentialE0: `${r.standardPotential} V`,
      })),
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

// 3. GET: Discovery Manifest / Server Card
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const baseUrl = `${url.protocol}//${url.host}`;

  const manifest = {
    version: "1.0",
    name: MCP_SERVER_INFO.name,
    description: MCP_SERVER_INFO.description,
    protocolVersion: MCP_SERVER_INFO.protocolVersion,
    servers: [
      {
        name: MCP_SERVER_INFO.name,
        description: MCP_SERVER_INFO.description,
        endpoint: `${baseUrl}/api/v1/mcp`,
        transport: "streamable-http",
        capabilities: {
          tools: {
            listChanged: false,
          },
          resources: {
            subscribe: false,
            listChanged: false,
          },
          prompts: {
            listChanged: false,
          },
        },
      },
    ],
    capabilities: {
      tools: {
        listChanged: false,
      },
      resources: {
        subscribe: false,
        listChanged: false,
      },
      prompts: {
        listChanged: false,
      },
    },
    tools: MCP_TOOLS,
    resources: MCP_RESOURCES,
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: getStandardApiHeaders(),
  });
}

// 4. POST: Live Protocol Handshake & JSON-RPC 2.0 Handler
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { jsonrpc, id, method, params } = body;

    // Handle MCP protocol handshake
    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            protocolVersion: MCP_SERVER_INFO.protocolVersion,
            capabilities: {
              tools: {
                listChanged: false,
              },
              resources: {
                subscribe: false,
                listChanged: false,
              },
              prompts: {
                listChanged: false,
              },
            },
            serverInfo: {
              name: MCP_SERVER_INFO.name,
              version: MCP_SERVER_INFO.version,
            },
            instructions:
              "ChemVerse VN MCP server allows AI agents to query 118 chemical elements, explore aqueous solubility rules, access resources, and retrieve the official MOET 2025 chemistry exam blueprint.",
          },
        },
        { headers: getStandardApiHeaders() }
      );
    }

    if (method === "notifications/initialized") {
      return NextResponse.json(
        { jsonrpc: "2.0", id: id ?? null, result: {} },
        { headers: getStandardApiHeaders() }
      );
    }

    if (method === "ping") {
      return NextResponse.json(
        { jsonrpc: "2.0", id: id ?? 1, result: {} },
        { headers: getStandardApiHeaders() }
      );
    }

    // Tools
    if (method === "tools/list") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            tools: MCP_TOOLS,
          },
        },
        { headers: getStandardApiHeaders() }
      );
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const toolResult = executeTool(toolName, toolArgs);

      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(toolResult, null, 2),
              },
            ],
          },
        },
        { headers: getStandardApiHeaders() }
      );
    }

    // Resources
    if (method === "resources/list") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            resources: MCP_RESOURCES,
          },
        },
        { headers: getStandardApiHeaders() }
      );
    }

    if (method === "resources/read") {
      const uri = params?.uri;
      const resource = readResource(uri);

      if (!resource) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id: id ?? 1,
            error: {
              code: -32602,
              message: `Resource with URI '${uri}' not found. Available resources can be queried via resources/list.`,
            },
          },
          { status: 404, headers: getStandardApiHeaders() }
        );
      }

      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            contents: [resource],
          },
        },
        { headers: getStandardApiHeaders() }
      );
    }

    // Fallback for unhandled method
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: id ?? null,
        error: {
          code: -32601,
          message: `Method '${method}' not found. Supported methods: initialize, ping, notifications/initialized, tools/list, tools/call, resources/list, resources/read.`,
        },
      },
      { status: 400, headers: getStandardApiHeaders() }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: "Parse error: Invalid JSON payload received.",
          details: error?.message,
        },
      },
      { status: 400, headers: getStandardApiHeaders() }
    );
  }
}

// 5. OPTIONS: Preflight Handler
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getStandardApiHeaders(),
  });
}
