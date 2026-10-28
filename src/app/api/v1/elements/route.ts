import { NextRequest, NextResponse } from "next/server";
import { ALL_118_ELEMENTS } from "@/lib/chem-data/elements";
import { getStandardApiHeaders } from "@/app/api/mcp/route";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query")?.trim().toLowerCase();

  const headers = getStandardApiHeaders();

  if (!query) {
    return NextResponse.json(
      {
        total: ALL_118_ELEMENTS.length,
        version: "v1",
        data: ALL_118_ELEMENTS.map((el) => ({
          atomicNumber: el.z,
          symbol: el.symbol,
          iupacName: el.iupacName,
          vietnameseOldName: el.vietnameseOldName,
          atomicMass: el.atomicMass,
          period: el.period,
          group: el.group,
          category: el.category,
        })),
      },
      { status: 200, headers }
    );
  }

  const matches = ALL_118_ELEMENTS.filter((el) => {
    const zStr = String(el.z);
    return (
      zStr === query ||
      el.symbol.toLowerCase() === query ||
      el.iupacName.toLowerCase().includes(query) ||
      (el.vietnameseOldName && el.vietnameseOldName.toLowerCase().includes(query))
    );
  });

  if (matches.length === 0) {
    return NextResponse.json(
      {
        type: "https://chem-verse-vn.vercel.app/docs#errors",
        title: "Element Not Found",
        status: 404,
        code: "ELEMENT_NOT_FOUND",
        detail: `No chemical element matching query '${query}' was found in the periodic table.`,
        instance: req.nextUrl.pathname,
        timestamp: new Date().toISOString(),
      },
      {
        status: 404,
        headers: {
          ...headers,
          "Content-Type": "application/problem+json",
        },
      }
    );
  }

  return NextResponse.json(
    {
      version: "v1",
      totalMatches: matches.length,
      data: matches,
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
