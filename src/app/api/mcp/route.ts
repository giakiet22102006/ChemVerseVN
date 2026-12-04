import { NextRequest, NextResponse } from "next/server";
import {
  MCP_SERVER_INFO,
  MCP_RESOURCES,
  MCP_TOOLS,
  getStandardApiHeaders,
  executeTool,
  readResource,
} from "@/lib/mcp-shared";

export const dynamic = "force-dynamic";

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
    const { id, method, params } = body;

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
  } catch (error: unknown) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: "Parse error: Invalid JSON payload received.",
          details: error instanceof Error ? error.message : String(error),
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
