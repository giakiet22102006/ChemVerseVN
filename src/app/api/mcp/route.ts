import { NextRequest, NextResponse } from "next/server";
import { ALL_118_ELEMENTS } from "@/lib/chem-data/elements";
import { SOLUBILITY_DATABASE, REDOX_SERIES } from "@/lib/chem-data/solubility-electrochem";

export const dynamic = "force-dynamic";

const MCP_SERVER_INFO = {
  name: "chemverse-mcp",
  version: "1.0.0",
  description: "Model Context Protocol server for ChemVerse VN — High School Chemistry (GDPT 2018 & MOET 2025 Exam Matrix)",
  protocolVersion: "2024-11-05",
};

const MCP_TOOLS = [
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

function getCorsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept",
    "Content-Type": "application/json; charset=utf-8",
  };
}

// 1. Tool Execution Handlers
function executeTool(name: string, args: Record<string, unknown>) {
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
    const cation = String(args?.cation || "").trim();
    const anion = String(args?.anion || "").trim();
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
      status: cell.status, // "T" (Tan), "K" (Không tan), "I" (Ít tan), "-" (Bị thủy phân / Không tồn tại)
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

// 2. GET: Discovery Manifest / Server Card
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
        endpoint: `${baseUrl}/api/mcp`,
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
  };

  return NextResponse.json(manifest, {
    status: 200,
    headers: getCorsHeaders(),
  });
}

// 3. POST: Live Protocol Handshake & JSON-RPC 2.0 Handler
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
              "ChemVerse VN MCP server allows AI agents to look up 118 chemical elements, query solubility & precipitation data, explore the 2025 Vietnamese MOET chemistry exam blueprint, and balance redox reactions.",
          },
        },
        { headers: getCorsHeaders() }
      );
    }

    if (method === "notifications/initialized") {
      return NextResponse.json(
        { jsonrpc: "2.0", id: id ?? null, result: {} },
        { headers: getCorsHeaders() }
      );
    }

    if (method === "ping") {
      return NextResponse.json(
        { jsonrpc: "2.0", id: id ?? 1, result: {} },
        { headers: getCorsHeaders() }
      );
    }

    if (method === "tools/list") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            tools: MCP_TOOLS,
          },
        },
        { headers: getCorsHeaders() }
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
        { headers: getCorsHeaders() }
      );
    }

    // Fallback for unhandled method
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: id ?? null,
        error: {
          code: -32601,
          message: `Method '${method}' not found. Supported methods: initialize, ping, notifications/initialized, tools/list, tools/call.`,
        },
      },
      { status: 400, headers: getCorsHeaders() }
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
      { status: 400, headers: getCorsHeaders() }
    );
  }
}

// 4. OPTIONS: Preflight Handler
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(),
  });
}
