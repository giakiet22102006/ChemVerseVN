import { NextRequest, NextResponse } from "next/server";
import { executeTool, getStandardApiHeaders } from "@/app/api/mcp/route";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const cation = searchParams.get("cation")?.trim();
  const anion = searchParams.get("anion")?.trim();

  const headers = getStandardApiHeaders();

  if (!cation || !anion) {
    return NextResponse.json(
      {
        type: "https://chem-verse-vn.vercel.app/docs#errors",
        title: "Bad Request: Missing Query Parameters",
        status: 400,
        code: "INVALID_PARAMETERS",
        detail: "Both 'cation' (e.g. Ag+, Ba2+) and 'anion' (e.g. Cl-, SO4 2-) query parameters are required.",
        instance: req.nextUrl.pathname,
        timestamp: new Date().toISOString(),
      },
      {
        status: 400,
        headers: {
          ...headers,
          "Content-Type": "application/problem+json",
        },
      }
    );
  }

  const result = executeTool("check_solubility", { cation, anion });

  return NextResponse.json(
    {
      version: "v1",
      data: result,
    },
    { status: 200, headers }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: getStandardApiHeaders(),
  });
}
