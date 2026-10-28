import { NextResponse } from "next/server";
import { executeTool, getStandardApiHeaders } from "@/app/api/mcp/route";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = getStandardApiHeaders();
  const data = executeTool("get_exam_structure_2025", {});

  return NextResponse.json(
    {
      version: "v1",
      data,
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
