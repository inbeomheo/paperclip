import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { subDays, format, startOfDay, endOfDay } from "date-fns";

// GET /api/stats/activity - 활동 캘린더 데이터
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get("days") || "84");

    const today = new Date();
    const startDate = subDays(today, days - 1);

    // DailyLog에서 활동 데이터 조회
    const logs = await prisma.dailyLog.findMany({
      where: {
        logDate: {
          gte: startOfDay(startDate),
          lte: endOfDay(today),
        },
      },
      select: {
        logDate: true,
        conceptsCreated: true,
        conceptsReviewed: true,
        relationsCreated: true,
      },
    });

    // 날짜별 활동 여부 매핑
    const activityMap: Record<string, boolean> = {};

    logs.forEach((log) => {
      const dateKey = format(log.logDate, "yyyy-MM-dd");
      // 하나라도 활동이 있으면 true
      const hasActivity =
        log.conceptsCreated > 0 ||
        log.conceptsReviewed > 0 ||
        log.relationsCreated > 0;

      activityMap[dateKey] = hasActivity;
    });

    return NextResponse.json(activityMap);
  } catch (error) {
    console.error("Failed to fetch activity data:", error);
    return NextResponse.json({}, { status: 500 });
  }
}
