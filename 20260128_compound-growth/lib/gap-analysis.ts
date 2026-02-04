import type { Concept, Relation } from "@/types";

/**
 * 지식 갭 분석 결과
 */
export interface GapAnalysisResult {
  // 연결이 부족한 개념들
  isolatedConcepts: {
    concept: Concept;
    relationCount: number;
    suggestion: string;
  }[];
  // 도메인별 균형 분석
  domainBalance: {
    domain: string;
    count: number;
    percentage: number;
    status: "balanced" | "strong" | "weak";
  }[];
  // 성숙도 분포
  maturityDistribution: {
    seedling: number;
    growing: number;
    evergreen: number;
  };
  // 전반적인 인사이트
  insights: string[];
  // 추천 액션
  recommendations: {
    type: "connect" | "deepen" | "explore" | "review";
    priority: "high" | "medium" | "low";
    title: string;
    description: string;
    conceptIds?: string[];
  }[];
}

/**
 * 기본 갭 분석 (로컬)
 */
export function analyzeKnowledgeGaps(
  concepts: Concept[],
  relations: Relation[]
): GapAnalysisResult {
  // 개념별 연결 수 계산
  const connectionCounts = new Map<string, number>();
  concepts.forEach((c) => connectionCounts.set(c.id, 0));

  relations.forEach((r) => {
    connectionCounts.set(r.fromId, (connectionCounts.get(r.fromId) || 0) + 1);
    connectionCounts.set(r.toId, (connectionCounts.get(r.toId) || 0) + 1);
  });

  // 연결이 부족한 개념 찾기 (2개 이하)
  const isolatedConcepts = concepts
    .filter((c) => (connectionCounts.get(c.id) || 0) <= 2)
    .map((concept) => ({
      concept,
      relationCount: connectionCounts.get(concept.id) || 0,
      suggestion: generateConnectionSuggestion(concept, connectionCounts.get(concept.id) || 0),
    }))
    .sort((a, b) => a.relationCount - b.relationCount)
    .slice(0, 5);

  // 도메인별 분포
  const domainCounts = new Map<string, number>();
  concepts.forEach((c) => {
    const domain = c.domain || "미분류";
    domainCounts.set(domain, (domainCounts.get(domain) || 0) + 1);
  });

  const totalConcepts = concepts.length || 1;
  const avgPercentage = 100 / (domainCounts.size || 1);

  const domainBalance = Array.from(domainCounts.entries())
    .map(([domain, count]) => {
      const percentage = (count / totalConcepts) * 100;
      let status: "balanced" | "strong" | "weak" = "balanced";
      if (percentage > avgPercentage * 1.5) status = "strong";
      else if (percentage < avgPercentage * 0.5) status = "weak";
      return { domain, count, percentage, status };
    })
    .sort((a, b) => b.count - a.count);

  // 성숙도 분포
  const maturityDistribution = {
    seedling: concepts.filter((c) => c.status === "seedling").length,
    growing: concepts.filter((c) => c.status === "growing").length,
    evergreen: concepts.filter((c) => c.status === "evergreen").length,
  };

  // 인사이트 생성
  const insights: string[] = [];

  if (isolatedConcepts.length > 0) {
    insights.push(
      `${isolatedConcepts.length}개의 개념이 충분히 연결되지 않았습니다. 이 개념들과 다른 개념 사이의 관계를 탐구해보세요.`
    );
  }

  const weakDomains = domainBalance.filter((d) => d.status === "weak");
  if (weakDomains.length > 0) {
    insights.push(
      `${weakDomains.map((d) => d.domain).join(", ")} 분야의 학습이 상대적으로 부족합니다.`
    );
  }

  const seedlingRatio = maturityDistribution.seedling / totalConcepts;
  if (seedlingRatio > 0.5) {
    insights.push(
      "씨앗 단계의 개념이 많습니다. 기존 개념을 더 깊이 탐구하여 성장시켜보세요."
    );
  }

  const avgConnections = relations.length / (totalConcepts || 1);
  if (avgConnections < 2) {
    insights.push(
      "개념 간 연결이 전반적으로 부족합니다. 연결을 늘리면 지식이 더 견고해집니다."
    );
  }

  // 추천 생성
  const recommendations: GapAnalysisResult["recommendations"] = [];

  if (isolatedConcepts.length > 0) {
    recommendations.push({
      type: "connect",
      priority: "high",
      title: "고립된 개념 연결하기",
      description: `${isolatedConcepts[0].concept.title}을(를) 다른 개념과 연결해보세요`,
      conceptIds: isolatedConcepts.slice(0, 3).map((ic) => ic.concept.id),
    });
  }

  if (maturityDistribution.seedling > maturityDistribution.evergreen * 2) {
    recommendations.push({
      type: "deepen",
      priority: "high",
      title: "개념 성숙시키기",
      description: "씨앗 단계 개념들의 소크라테스 질문에 답변해보세요",
    });
  }

  if (weakDomains.length > 0) {
    recommendations.push({
      type: "explore",
      priority: "medium",
      title: `${weakDomains[0].domain} 분야 탐구`,
      description: "균형 잡힌 지식을 위해 이 분야를 더 탐구해보세요",
    });
  }

  return {
    isolatedConcepts,
    domainBalance,
    maturityDistribution,
    insights,
    recommendations,
  };
}

function generateConnectionSuggestion(concept: Concept, count: number): string {
  if (count === 0) {
    return "이 개념과 관련된 다른 개념을 찾아 연결해보세요";
  }
  if (count <= 2) {
    return "더 많은 개념과 연결하면 이해가 깊어집니다";
  }
  return "";
}
