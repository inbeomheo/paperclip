import { openai } from "./openai";
import type { Concept } from "@/types";

/**
 * 텍스트를 임베딩 벡터로 변환
 */
export async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

/**
 * 개념의 텍스트 내용 생성
 */
export function conceptToText(concept: Concept): string {
  const parts = [
    `제목: ${concept.title}`,
    concept.description ? `설명: ${concept.description}` : null,
    concept.definitionL5 ? `파인만 설명: ${concept.definitionL5}` : null,
    concept.domain ? `도메인: ${concept.domain}` : null,
    concept.type ? `유형: ${concept.type}` : null,
  ].filter(Boolean);

  return parts.join("\n");
}

/**
 * 코사인 유사도 계산
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  if (magnitude === 0) return 0;

  return dotProduct / magnitude;
}

/**
 * 여러 임베딩 중 가장 유사한 것 찾기
 */
export function findMostSimilar(
  queryEmbedding: number[],
  embeddings: { id: string; conceptId: string; vector: number[]; content: string }[],
  topK: number = 5
): { conceptId: string; content: string; similarity: number }[] {
  const similarities = embeddings.map((e) => ({
    conceptId: e.conceptId,
    content: e.content,
    similarity: cosineSimilarity(queryEmbedding, e.vector),
  }));

  // 유사도 높은 순으로 정렬
  similarities.sort((a, b) => b.similarity - a.similarity);

  return similarities.slice(0, topK);
}
