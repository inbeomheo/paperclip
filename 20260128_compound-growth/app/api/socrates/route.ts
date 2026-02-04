import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/socrates - 소크라테스 로그 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const conceptId = searchParams.get("conceptId");

    const socratesLogs = await prisma.socratesLog.findMany({
      where: conceptId ? { conceptId } : undefined,
      include: {
        concept: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(socratesLogs);
  } catch (error) {
    console.error("Failed to fetch socrates logs:", error);
    return NextResponse.json(
      { error: "소크라테스 로그를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}
