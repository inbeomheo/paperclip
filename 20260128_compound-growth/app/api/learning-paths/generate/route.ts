import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/learning-paths/generate - 자동 학습 경로 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { domain, targetConceptId, maxConcepts = 10 } = body;

    // 도메인 기반 또는 특정 개념 기반 경로 생성
    let concepts;

    if (targetConceptId) {
      // 특정 개념을 목표로 하는 경로 - 선행 개념들 찾기
      concepts = await findPrerequisites(targetConceptId, maxConcepts);
    } else if (domain) {
      // 도메인 기반 경로 - 기초부터 고급까지
      concepts = await findDomainPath(domain, maxConcepts);
    } else {
      // 전체 개념 중 seedling 먼저, 관계 기반 정렬
      concepts = await findGeneralPath(maxConcepts);
    }

    if (concepts.length === 0) {
      return NextResponse.json(
        { error: "경로를 생성할 개념이 없습니다." },
        { status: 400 }
      );
    }

    // 학습 경로 생성
    const title = domain
      ? `${domain} 학습 경로`
      : targetConceptId
        ? `${concepts[concepts.length - 1]?.title || "개념"} 마스터 경로`
        : "추천 학습 경로";

    const path = await prisma.learningPath.create({
      data: {
        title,
        description: `자동 생성된 ${concepts.length}개 개념 학습 경로`,
        domain,
        conceptIds: concepts.map((c) => c.id),
        isAutoGen: true,
      },
    });

    return NextResponse.json({
      ...path,
      concepts,
      progress: 0,
    }, { status: 201 });
  } catch (error) {
    console.error("Failed to generate learning path:", error);
    return NextResponse.json(
      { error: "학습 경로 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}

// 특정 개념의 선행 개념 찾기 (is-a, has-part 관계 역추적)
async function findPrerequisites(targetId: string, maxConcepts: number) {
  const visited = new Set<string>();
  const result: Array<{ id: string; title: string; status: string }> = [];

  async function traverse(conceptId: string, depth: number) {
    if (visited.has(conceptId) || result.length >= maxConcepts || depth > 5) return;
    visited.add(conceptId);

    // 이 개념이 의존하는 개념들 찾기 (is-a, has-part의 to 방향)
    const relations = await prisma.relation.findMany({
      where: {
        fromId: conceptId,
        relationType: { in: ["is-a", "has-part"] },
      },
      include: {
        to: {
          select: { id: true, title: true, status: true },
        },
      },
    });

    for (const rel of relations) {
      if (rel.to && !visited.has(rel.to.id)) {
        await traverse(rel.to.id, depth + 1);
      }
    }

    // 현재 개념 추가
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
      select: { id: true, title: true, status: true },
    });

    if (concept) {
      result.push(concept);
    }
  }

  await traverse(targetId, 0);

  // 결과를 뒤집어서 기초부터 시작하도록
  return result;
}

// 도메인 기반 학습 경로 (상태 순서: seedling -> growing -> evergreen)
async function findDomainPath(domain: string, maxConcepts: number) {
  const concepts = await prisma.concept.findMany({
    where: { domain },
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      relationsFrom: {
        where: { relationType: { in: ["is-a", "has-part"] } },
        select: { toId: true },
      },
    },
    take: maxConcepts * 2, // 더 많이 가져와서 정렬 후 자르기
  });

  // 상태 우선순위 + 관계 수 기반 정렬
  const statusOrder = { seedling: 0, growing: 1, evergreen: 2 };

  return concepts
    .sort((a, b) => {
      const statusDiff =
        (statusOrder[a.status as keyof typeof statusOrder] || 0) -
        (statusOrder[b.status as keyof typeof statusOrder] || 0);
      if (statusDiff !== 0) return statusDiff;

      // 다른 개념을 참조하는 수가 적은 것이 더 기초적
      return a.relationsFrom.length - b.relationsFrom.length;
    })
    .slice(0, maxConcepts)
    .map(({ id, title, status }) => ({ id, title, status }));
}

// 일반 학습 경로 (전체 개념에서 추천)
async function findGeneralPath(maxConcepts: number) {
  const concepts = await prisma.concept.findMany({
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      relationsFrom: {
        where: { relationType: { in: ["is-a", "has-part"] } },
        select: { toId: true },
      },
      flashcards: {
        select: { nextReview: true },
      },
    },
    take: maxConcepts * 3,
  });

  const now = new Date();
  const statusOrder = { seedling: 0, growing: 1, evergreen: 2 };

  return concepts
    .sort((a, b) => {
      // 1. 복습 예정 플래시카드가 있는 개념 우선
      const aDue = a.flashcards.some((f) => new Date(f.nextReview) <= now);
      const bDue = b.flashcards.some((f) => new Date(f.nextReview) <= now);
      if (aDue !== bDue) return aDue ? -1 : 1;

      // 2. seedling 우선
      const statusDiff =
        (statusOrder[a.status as keyof typeof statusOrder] || 0) -
        (statusOrder[b.status as keyof typeof statusOrder] || 0);
      if (statusDiff !== 0) return statusDiff;

      // 3. 기초 개념 우선 (참조하는 관계가 적은 것)
      return a.relationsFrom.length - b.relationsFrom.length;
    })
    .slice(0, maxConcepts)
    .map(({ id, title, status }) => ({ id, title, status }));
}
