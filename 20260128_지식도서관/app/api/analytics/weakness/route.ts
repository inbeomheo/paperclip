import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  calculateWeakness,
  determineWeaknessGrade,
} from "@/lib/weakness-calculator"
import type {
  ConceptWeakness,
  WeaknessSummary,
  DomainWeakness,
  TagWeakness,
} from "@/types"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    // 모든 개념과 복습 기록 조회
    const concepts = await prisma.concept.findMany({
      include: {
        reviewHistory: {
          orderBy: { reviewedAt: "desc" },
        },
        tags: { include: { tag: true } },
      },
    })

    // 각 개념의 취약도 계산
    const conceptsWithWeakness: ConceptWeakness[] = concepts.map((concept) => {
      const reviews = concept.reviewHistory.map((r) => ({
        rating: r.rating,
        quality: r.quality,
        interval: r.interval,
        reviewedAt: r.reviewedAt,
      }))

      const latestReview = concept.reviewHistory[0]
      const lapses = latestReview?.lapses || 0

      return {
        conceptId: concept.id,
        concept: {
          id: concept.id,
          title: concept.title,
          domain: concept.domain,
          status: concept.status,
        },
        weakness: calculateWeakness(reviews, lapses),
        lastReviewAt: latestReview?.reviewedAt || null,
        totalReviews: reviews.length,
      }
    })

    // 요약 통계
    const summary: WeaknessSummary = {
      totalConcepts: conceptsWithWeakness.length,
      dangerCount: conceptsWithWeakness.filter(
        (c) => c.weakness.grade === "danger"
      ).length,
      warningCount: conceptsWithWeakness.filter(
        (c) => c.weakness.grade === "warning"
      ).length,
      goodCount: conceptsWithWeakness.filter((c) => c.weakness.grade === "good")
        .length,
      avgWeaknessScore:
        conceptsWithWeakness.length > 0
          ? Math.round(
              (conceptsWithWeakness.reduce(
                (sum, c) => sum + c.weakness.score,
                0
              ) /
                conceptsWithWeakness.length) *
                10
            ) / 10
          : 0,
    }

    // 도메인별 집계
    const domainMap = new Map<string, number[]>()
    conceptsWithWeakness.forEach((c) => {
      const domain = c.concept.domain || "미분류"
      if (!domainMap.has(domain)) domainMap.set(domain, [])
      domainMap.get(domain)!.push(c.weakness.score)
    })

    const byDomain: DomainWeakness[] = Array.from(domainMap.entries())
      .map(([domain, scores]) => {
        const avgScore =
          Math.round(
            (scores.reduce((a, b) => a + b, 0) / scores.length) * 10
          ) / 10
        return {
          domain,
          avgScore,
          conceptCount: scores.length,
          grade: determineWeaknessGrade(avgScore),
        }
      })
      .sort((a, b) => b.avgScore - a.avgScore)

    // 태그별 집계
    const tagMap = new Map<
      string,
      { tag: { id: string; name: string; color: string }; scores: number[] }
    >()
    concepts.forEach((concept, idx) => {
      const weakness = conceptsWithWeakness[idx].weakness.score
      concept.tags.forEach(({ tag }) => {
        if (!tagMap.has(tag.id)) {
          tagMap.set(tag.id, {
            tag: { id: tag.id, name: tag.name, color: tag.color },
            scores: [],
          })
        }
        tagMap.get(tag.id)!.scores.push(weakness)
      })
    })

    const byTag: TagWeakness[] = Array.from(tagMap.values())
      .map(({ tag, scores }) => {
        const avgScore =
          Math.round(
            (scores.reduce((a, b) => a + b, 0) / scores.length) * 10
          ) / 10
        return {
          tag,
          avgScore,
          conceptCount: scores.length,
          grade: determineWeaknessGrade(avgScore),
        }
      })
      .sort((a, b) => b.avgScore - a.avgScore)

    // 상위 취약 개념
    const topWeakConcepts = conceptsWithWeakness
      .filter((c) => c.weakness.grade !== "good")
      .sort((a, b) => b.weakness.score - a.weakness.score)
      .slice(0, 10)

    return NextResponse.json({
      summary,
      topWeakConcepts,
      byDomain,
      byTag,
      allConcepts: conceptsWithWeakness,
    })
  } catch (error) {
    console.error("Weakness analysis failed:", error)
    return NextResponse.json(
      { error: "취약도 분석에 실패했습니다." },
      { status: 500 }
    )
  }
}
