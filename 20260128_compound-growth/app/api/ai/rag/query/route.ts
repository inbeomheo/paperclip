import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openai } from "@/lib/openai";
import { createEmbedding, findMostSimilar } from "@/lib/embeddings";

// POST /api/ai/rag/query - 지식베이스 질문응답
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { question, topK = 5 } = body as {
      question: string;
      topK?: number;
    };

    if (!question || question.trim().length === 0) {
      return NextResponse.json(
        { error: "질문을 입력해주세요." },
        { status: 400 }
      );
    }

    // 질문 임베딩 생성
    const questionEmbedding = await createEmbedding(question);

    // 모든 임베딩 조회
    const embeddings = await prisma.embedding.findMany();

    if (embeddings.length === 0) {
      return NextResponse.json({
        answer: "아직 지식베이스에 데이터가 없습니다. 먼저 개념을 추가하고 임베딩을 생성해주세요.",
        sources: [],
        noData: true,
      });
    }

    // 유사한 개념 찾기
    const similar = findMostSimilar(
      questionEmbedding,
      embeddings.map((e) => ({
        id: e.id,
        conceptId: e.conceptId,
        vector: e.vector as unknown as number[],
        content: e.content,
      })),
      topK
    );

    // 관련 개념 상세 조회
    const relevantConceptIds = similar.map((s) => s.conceptId);
    const relevantConcepts = await prisma.concept.findMany({
      where: { id: { in: relevantConceptIds } },
    });

    // 컨텍스트 생성
    const context = similar
      .map((s, index) => {
        const concept = relevantConcepts.find((c) => c.id === s.conceptId);
        if (!concept) return "";
        return `[${index + 1}] ${concept.title}
유사도: ${(s.similarity * 100).toFixed(1)}%
내용: ${s.content}`;
      })
      .filter(Boolean)
      .join("\n\n");

    // GPT로 답변 생성
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `당신은 사용자의 개인 지식베이스를 기반으로 질문에 답변하는 AI 비서입니다.
아래 제공된 지식을 바탕으로 질문에 답변해주세요.
답변할 때:
1. 제공된 지식에 기반하여 정확하게 답변
2. 관련 개념을 [[개념명]] 형식으로 참조
3. 지식베이스에 없는 내용은 솔직히 "해당 정보가 지식베이스에 없습니다"라고 말함
4. 간결하고 명확하게 답변`,
        },
        {
          role: "user",
          content: `내 지식베이스:
---
${context}
---

질문: ${question}`,
        },
      ],
      temperature: 0.7,
    });

    const answer = response.choices[0]?.message?.content || "답변을 생성할 수 없습니다.";

    // 소스 정보 생성
    const sources = similar.slice(0, 3).map((s) => {
      const concept = relevantConcepts.find((c) => c.id === s.conceptId);
      return {
        conceptId: s.conceptId,
        title: concept?.title || "Unknown",
        similarity: s.similarity,
      };
    });

    return NextResponse.json({
      answer,
      sources,
      totalSearched: embeddings.length,
    });
  } catch (error) {
    console.error("Failed to process RAG query:", error);
    return NextResponse.json(
      { error: "질문 처리에 실패했습니다." },
      { status: 500 }
    );
  }
}
