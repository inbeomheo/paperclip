import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/learning-paths - 학습 경로 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const domain = searchParams.get("domain");
    const includeCompleted = searchParams.get("includeCompleted") === "true";

    const where: Record<string, unknown> = {};
    if (domain) where.domain = domain;
    if (!includeCompleted) where.completed = false;

    const paths = await prisma.learningPath.findMany({
      where,
      orderBy: { updatedAt: "desc" },
    });

    // 각 경로에 대해 개념 정보 조회
    const pathsWithConcepts = await Promise.all(
      paths.map(async (path) => {
        const conceptIds = path.conceptIds as string[];
        const concepts = await prisma.concept.findMany({
          where: { id: { in: conceptIds } },
          select: {
            id: true,
            title: true,
            status: true,
            domain: true,
          },
        });

        // 원래 순서대로 정렬
        const orderedConcepts = conceptIds
          .map((id) => concepts.find((c) => c.id === id))
          .filter(Boolean);

        return {
          ...path,
          concepts: orderedConcepts,
          progress: conceptIds.length > 0
            ? Math.round((path.currentIdx / conceptIds.length) * 100)
            : 0,
        };
      })
    );

    return NextResponse.json(pathsWithConcepts);
  } catch (error) {
    console.error("Failed to fetch learning paths:", error);
    return NextResponse.json(
      { error: "학습 경로를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/learning-paths - 새 학습 경로 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, domain, conceptIds } = body;

    if (!title || !conceptIds || conceptIds.length === 0) {
      return NextResponse.json(
        { error: "title과 conceptIds가 필요합니다." },
        { status: 400 }
      );
    }

    const path = await prisma.learningPath.create({
      data: {
        title,
        description,
        domain,
        conceptIds,
        isAutoGen: false,
      },
    });

    return NextResponse.json(path, { status: 201 });
  } catch (error) {
    console.error("Failed to create learning path:", error);
    return NextResponse.json(
      { error: "학습 경로를 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
