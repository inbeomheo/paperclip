import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeKnowledgeGaps } from "@/lib/gap-analysis";
import { generateGapAnalysis } from "@/lib/openai";
import type { Concept, Relation } from "@/types";

// GET /api/ai/gap-analysis - 지식 갭 분석
export async function GET() {
  try {
    // 모든 개념과 관계 조회
    const [concepts, relations] = await Promise.all([
      prisma.concept.findMany({
        select: {
          id: true,
          title: true,
          description: true,
          definitionL5: true,
          type: true,
          status: true,
          domain: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.relation.findMany({
        select: {
          id: true,
          fromId: true,
          toId: true,
          relationType: true,
          label: true,
          createdAt: true,
        },
      }),
    ]);

    // 로컬 분석 수행
    const localAnalysis = analyzeKnowledgeGaps(
      concepts as unknown as Concept[],
      relations as unknown as Relation[]
    );

    // 도메인 분포 계산
    const domainCounts = new Map<string, number>();
    concepts.forEach((c) => {
      const domain = c.domain || "미분류";
      domainCounts.set(domain, (domainCounts.get(domain) || 0) + 1);
    });
    const domainDistribution = Array.from(domainCounts.entries()).map(
      ([domain, count]) => ({ domain, count })
    );

    // AI 분석 시도 (실패해도 로컬 분석은 반환)
    let aiAnalysis = null;
    try {
      if (concepts.length > 0) {
        aiAnalysis = await generateGapAnalysis(
          concepts.map((c) => ({
            title: c.title,
            domain: c.domain,
            status: c.status,
          })),
          relations.length,
          domainDistribution
        );
      }
    } catch (error) {
      console.error("AI gap analysis failed:", error);
    }

    return NextResponse.json({
      local: localAnalysis,
      ai: aiAnalysis,
      stats: {
        totalConcepts: concepts.length,
        totalRelations: relations.length,
        avgConnectionsPerConcept:
          concepts.length > 0 ? relations.length / concepts.length : 0,
      },
    });
  } catch (error) {
    console.error("Failed to analyze gaps:", error);
    return NextResponse.json(
      { error: "갭 분석에 실패했습니다." },
      { status: 500 }
    );
  }
}
