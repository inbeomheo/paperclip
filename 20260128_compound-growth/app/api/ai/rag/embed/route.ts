import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createEmbedding, conceptToText } from "@/lib/embeddings";
import type { Concept } from "@/types";

// POST /api/ai/rag/embed - 개념 임베딩 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { conceptId, refreshAll = false } = body as {
      conceptId?: string;
      refreshAll?: boolean;
    };

    // 특정 개념만 임베딩
    if (conceptId) {
      const concept = await prisma.concept.findUnique({
        where: { id: conceptId },
      });

      if (!concept) {
        return NextResponse.json(
          { error: "개념을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      const content = conceptToText(concept as unknown as Concept);
      const vector = await createEmbedding(content);

      await prisma.embedding.upsert({
        where: { conceptId },
        update: { vector, content, updatedAt: new Date() },
        create: { conceptId, vector, content },
      });

      return NextResponse.json({ success: true, conceptId });
    }

    // 모든 개념 임베딩 (배치)
    if (refreshAll) {
      const concepts = await prisma.concept.findMany();
      let processed = 0;
      let errors = 0;

      for (const concept of concepts) {
        try {
          const content = conceptToText(concept as unknown as Concept);
          const vector = await createEmbedding(content);

          await prisma.embedding.upsert({
            where: { conceptId: concept.id },
            update: { vector, content, updatedAt: new Date() },
            create: { conceptId: concept.id, vector, content },
          });

          processed++;
        } catch (e) {
          console.error(`Failed to embed concept ${concept.id}:`, e);
          errors++;
        }

        // Rate limiting
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      return NextResponse.json({ success: true, processed, errors });
    }

    // 임베딩이 없는 개념만 처리
    const conceptsWithoutEmbedding = await prisma.concept.findMany({
      where: {
        NOT: {
          id: {
            in: (await prisma.embedding.findMany({ select: { conceptId: true } })).map(
              (e) => e.conceptId
            ),
          },
        },
      },
    });

    let processed = 0;
    for (const concept of conceptsWithoutEmbedding) {
      try {
        const content = conceptToText(concept as unknown as Concept);
        const vector = await createEmbedding(content);

        await prisma.embedding.create({
          data: { conceptId: concept.id, vector, content },
        });

        processed++;
      } catch (e) {
        console.error(`Failed to embed concept ${concept.id}:`, e);
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    return NextResponse.json({ success: true, processed });
  } catch (error) {
    console.error("Failed to create embeddings:", error);
    return NextResponse.json(
      { error: "임베딩 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
