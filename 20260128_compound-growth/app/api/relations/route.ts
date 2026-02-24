import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { CreateRelationInput } from "@/types";

// GET /api/relations - 관계 목록 조회
export async function GET() {
  try {
    const relations = await prisma.relation.findMany({
      include: {
        from: true,
        to: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(relations);
  } catch (error) {
    console.error("Failed to fetch relations:", error);
    return NextResponse.json(
      { error: "관계 목록을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/relations - 관계 생성
export async function POST(request: NextRequest) {
  try {
    const body: CreateRelationInput = await request.json();

    if (!body.fromId || !body.toId || !body.relationType) {
      return NextResponse.json(
        { error: "fromId, toId, relationType은 필수입니다." },
        { status: 400 }
      );
    }

    if (body.fromId === body.toId) {
      return NextResponse.json(
        { error: "자기 자신과의 관계는 생성할 수 없습니다." },
        { status: 400 }
      );
    }

    // 두 개념이 존재하는지 확인
    const [fromConcept, toConcept] = await Promise.all([
      prisma.concept.findUnique({ where: { id: body.fromId } }),
      prisma.concept.findUnique({ where: { id: body.toId } }),
    ]);

    if (!fromConcept || !toConcept) {
      return NextResponse.json(
        { error: "존재하지 않는 개념입니다." },
        { status: 404 }
      );
    }

    // 중복 관계 확인
    const existing = await prisma.relation.findFirst({
      where: {
        fromId: body.fromId,
        toId: body.toId,
        relationType: body.relationType,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "이미 동일한 관계가 존재합니다." },
        { status: 409 }
      );
    }

    const relation = await prisma.relation.create({
      data: {
        fromId: body.fromId,
        toId: body.toId,
        relationType: body.relationType,
        label: body.label?.trim() || null,
      },
      include: {
        from: true,
        to: true,
      },
    });

    return NextResponse.json(relation, { status: 201 });
  } catch (error) {
    console.error("Failed to create relation:", error);
    return NextResponse.json(
      { error: "관계를 생성하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
