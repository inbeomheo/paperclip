import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { CreateConceptInput } from "@/types";

// GET /api/concepts - 개념 목록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const domain = searchParams.get("domain");
    const search = searchParams.get("search");
    const tag = searchParams.get("tag");

    const concepts = await prisma.concept.findMany({
      where: {
        ...(status && { status }),
        ...(domain && { domain }),
        ...(search && {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }),
        ...(tag && {
          tags: {
            some: {
              tag: {
                name: {
                  equals: tag,
                  mode: "insensitive",
                },
              },
            },
          },
        }),
      },
      include: {
        relationsFrom: {
          include: { to: true },
        },
        relationsTo: {
          include: { from: true },
        },
        tags: {
          include: { tag: true },
        },
        _count: {
          select: { socratesLogs: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(concepts);
  } catch (error) {
    console.error("Failed to fetch concepts:", error);
    return NextResponse.json(
      { error: "개념 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/concepts - 개념 생성
export async function POST(request: NextRequest) {
  try {
    const body: CreateConceptInput = await request.json();

    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "제목은 필수입니다." },
        { status: 400 }
      );
    }

    // 설명에서 #태그 자동 추출
    const tagPattern = /#([가-힣a-zA-Z0-9_-]+)/g;
    const extractedTags: string[] = [];
    const description = body.description?.trim() || "";

    let match;
    while ((match = tagPattern.exec(description)) !== null) {
      extractedTags.push(match[1]);
    }

    // 명시적으로 전달된 태그와 추출된 태그 합치기
    const allTags = [...new Set([...(body.tags || []), ...extractedTags])];

    const concept = await prisma.$transaction(async (tx) => {
      // 개념 생성
      const newConcept = await tx.concept.create({
        data: {
          title: body.title.trim(),
          description: body.description?.trim() || null,
          definitionL5: body.definitionL5?.trim() || null,
          type: body.type || "concept",
          status: body.status || "seedling",
          domain: body.domain || null,
        },
      });

      // 태그 처리
      if (allTags.length > 0) {
        for (const tagName of allTags) {
          // 태그가 없으면 생성
          const tag = await tx.tag.upsert({
            where: { name: tagName.toLowerCase() },
            update: {},
            create: { name: tagName.toLowerCase() },
          });

          // 개념-태그 연결
          await tx.conceptTag.create({
            data: {
              conceptId: newConcept.id,
              tagId: tag.id,
            },
          });
        }
      }

      return newConcept;
    });

    // 태그 포함해서 반환
    const conceptWithTags = await prisma.concept.findUnique({
      where: { id: concept.id },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    });

    return NextResponse.json(conceptWithTags, { status: 201 });
  } catch (error) {
    console.error("Failed to create concept:", error);
    return NextResponse.json(
      { error: "개념을 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
