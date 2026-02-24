import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { subDays, differenceInDays, addDays, format } from "date-fns";

interface Milestone {
  days: number;
  label: string;
  projectedConcepts: number;
  projectedConnections: number;
  date: string;
}

interface GrowthProjection {
  // 현재 상태
  current: {
    totalConcepts: number;
    totalRelations: number;
    daysSinceStart: number;
    avgConceptsPerDay: number;
    avgRelationsPerConcept: number;
  };
  // 예측
  projection: {
    dailyRate: number; // 사용자 입력 또는 현재 페이스
    conceptsIn30Days: number;
    conceptsIn90Days: number;
    conceptsIn180Days: number;
    conceptsIn365Days: number;
    connectionsIn365Days: number;
  };
  // 마일스톤
  milestones: Milestone[];
  // 차트 데이터 (일별)
  chartData: {
    date: string;
    actual: number | null;
    projected: number;
  }[];
}

// GET /api/growth/projection - 성장 예측 데이터
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const dailyRate = parseFloat(searchParams.get("rate") || "0");

    // 현재 통계
    const [totalConcepts, totalRelations, firstConcept] = await Promise.all([
      prisma.concept.count(),
      prisma.relation.count(),
      prisma.concept.findFirst({ orderBy: { createdAt: "asc" } }),
    ]);

    // 시작일 계산
    const startDate = firstConcept?.createdAt || new Date();
    const daysSinceStart = Math.max(1, differenceInDays(new Date(), startDate));

    // 평균 계산
    const avgConceptsPerDay = totalConcepts / daysSinceStart;
    const avgRelationsPerConcept = totalConcepts > 0 ? totalRelations / totalConcepts : 0;

    // 사용할 일일 속도 (사용자 입력 또는 현재 페이스)
    const effectiveRate = dailyRate > 0 ? dailyRate : avgConceptsPerDay;

    // 복리 효과 계산 (연결이 많을수록 새 개념 추가 시 연결도 증가)
    const compoundFactor = 1 + (avgRelationsPerConcept * 0.1); // 연결당 10% 보너스

    // 마일스톤 정의
    const milestonesDays = [30, 90, 180, 365];
    const today = new Date();

    const milestones: Milestone[] = milestonesDays.map((days) => {
      // 단순 선형이 아닌 복리 효과 적용
      const projectedConcepts = Math.round(
        totalConcepts + effectiveRate * days * Math.pow(compoundFactor, days / 365)
      );
      const projectedConnections = Math.round(projectedConcepts * avgRelationsPerConcept * 1.2);

      return {
        days,
        label: days === 30 ? "1개월" : days === 90 ? "3개월" : days === 180 ? "6개월" : "1년",
        projectedConcepts,
        projectedConnections,
        date: format(addDays(today, days), "yyyy-MM-dd"),
      };
    });

    // 차트 데이터 (과거 30일 + 미래 90일)
    const chartData: GrowthProjection["chartData"] = [];

    // 과거 30일 실제 데이터
    for (let i = 29; i >= 0; i--) {
      const date = subDays(today, i);
      const conceptsUntilDate = await prisma.concept.count({
        where: { createdAt: { lte: date } },
      });

      chartData.push({
        date: format(date, "yyyy-MM-dd"),
        actual: conceptsUntilDate,
        projected: conceptsUntilDate,
      });
    }

    // 미래 90일 예측
    for (let i = 1; i <= 90; i++) {
      const date = addDays(today, i);
      const projected = Math.round(
        totalConcepts + effectiveRate * i * Math.pow(compoundFactor, i / 365)
      );

      chartData.push({
        date: format(date, "yyyy-MM-dd"),
        actual: null,
        projected,
      });
    }

    const projection: GrowthProjection = {
      current: {
        totalConcepts,
        totalRelations,
        daysSinceStart,
        avgConceptsPerDay: Math.round(avgConceptsPerDay * 100) / 100,
        avgRelationsPerConcept: Math.round(avgRelationsPerConcept * 100) / 100,
      },
      projection: {
        dailyRate: Math.round(effectiveRate * 100) / 100,
        conceptsIn30Days: milestones[0].projectedConcepts,
        conceptsIn90Days: milestones[1].projectedConcepts,
        conceptsIn180Days: milestones[2].projectedConcepts,
        conceptsIn365Days: milestones[3].projectedConcepts,
        connectionsIn365Days: milestones[3].projectedConnections,
      },
      milestones,
      chartData,
    };

    return NextResponse.json(projection);
  } catch (error) {
    console.error("Failed to calculate growth projection:", error);
    return NextResponse.json(
      { error: "성장 예측 계산에 실패했습니다." },
      { status: 500 }
    );
  }
}
