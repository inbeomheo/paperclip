import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { suggestConceptConnections } from "@/lib/openai";

// POST /api/ai/connections - 개념 연결 제안
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId } = body;

    if (!conceptId) {
      return NextResponse.json(
        { error: "conceptId is required" },
        { status: 400 }
      );
    }

    // OpenAI API 키 확인
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "your-openai-api-key-here") {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    // 현재 개념 조회
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
      include: {
        relationsFrom: { select: { toId: true } },
        relationsTo: { select: { fromId: true } },
      },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    // 이미 연결된 개념 ID 목록
    const connectedIds = new Set([
      conceptId,
      ...concept.relationsFrom.map((r) => r.toId),
      ...concept.relationsTo.map((r) => r.fromId),
    ]);

    // 아직 연결되지 않은 개념들 조회
    const otherConcepts = await prisma.concept.findMany({
      where: {
        id: { notIn: Array.from(connectedIds) },
      },
      select: {
        id: true,
        title: true,
        description: true,
      },
      take: 50, // 최대 50개까지만 검토
    });

    if (otherConcepts.length === 0) {
      return NextResponse.json({
        conceptId,
        conceptTitle: concept.title,
        connections: [],
        message: "모든 개념이 이미 연결되어 있습니다.",
      });
    }

    // AI로 연결 제안
    const connections = await suggestConceptConnections(
      concept.title,
      concept.description,
      otherConcepts
    );

    return NextResponse.json({
      conceptId,
      conceptTitle: concept.title,
      connections,
    });
  } catch (error) {
    console.error("Failed to suggest connections:", error);
    return NextResponse.json(
      { error: "Failed to suggest connections" },
      { status: 500 }
    );
  }
}
