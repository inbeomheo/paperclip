import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface GeneratedFlashcard {
  front: string;
  back: string;
}

export interface ConceptSummary {
  summary: string;
  keyPoints: string[];
  difficulty: "beginner" | "intermediate" | "advanced";
}

export interface ConceptConnection {
  conceptId: string;
  conceptTitle: string;
  relationType: string;
  reason: string;
  confidence: number;
}

export interface LearningInsight {
  type: "strength" | "weakness" | "suggestion" | "pattern";
  title: string;
  description: string;
  actionable?: string;
}

// 개념 요약 생성
export async function generateConceptSummary(
  title: string,
  description: string | null,
  definitionL5: string | null
): Promise<ConceptSummary> {
  const content = [
    `제목: ${title}`,
    description ? `설명: ${description}` : null,
    definitionL5 ? `파인만 설명: ${definitionL5}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "당신은 학습 내용을 효과적으로 요약하는 교육 전문가입니다. 핵심 개념을 간결하게 정리하고 학습자가 이해하기 쉽게 설명합니다.",
      },
      {
        role: "user",
        content: `다음 개념을 분석해주세요:

${content}

JSON 형식으로 응답해주세요:
{
  "summary": "2-3문장의 핵심 요약",
  "keyPoints": ["핵심 포인트 1", "핵심 포인트 2", "핵심 포인트 3"],
  "difficulty": "beginner" | "intermediate" | "advanced"
}`,
      },
    ],
    temperature: 0.5,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    return JSON.parse(text);
  } catch {
    return {
      summary: "요약을 생성할 수 없습니다.",
      keyPoints: [],
      difficulty: "beginner",
    };
  }
}

// 개념 연결 제안
export async function suggestConceptConnections(
  conceptTitle: string,
  conceptDescription: string | null,
  existingConcepts: { id: string; title: string; description: string | null }[]
): Promise<ConceptConnection[]> {
  if (existingConcepts.length === 0) return [];

  const conceptList = existingConcepts
    .map((c) => `- ID: ${c.id}, 제목: ${c.title}${c.description ? `, 설명: ${c.description.slice(0, 100)}` : ""}`)
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "당신은 지식 그래프를 구축하는 전문가입니다. 개념들 사이의 관계를 파악하고 의미 있는 연결을 제안합니다.",
      },
      {
        role: "user",
        content: `다음 개념과 관련될 수 있는 개념을 찾아주세요:

현재 개념:
- 제목: ${conceptTitle}
${conceptDescription ? `- 설명: ${conceptDescription}` : ""}

기존 개념 목록:
${conceptList}

관련될 수 있는 상위 3개 개념을 JSON 형식으로 응답해주세요:
{
  "connections": [
    {
      "conceptId": "ID",
      "conceptTitle": "제목",
      "relationType": "is-a" | "has-part" | "causes" | "analogous-to",
      "reason": "연결 이유 설명",
      "confidence": 0.0-1.0
    }
  ]
}`,
      },
    ],
    temperature: 0.5,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(text);
    return parsed.connections || [];
  } catch {
    return [];
  }
}

// 학습 인사이트 생성
export async function generateLearningInsights(data: {
  conceptCount: number;
  dailyNoteCount: number;
  flashcardCount: number;
  recentConcepts: { title: string; domain: string | null; status: string }[];
  streakDays: number;
  domainDistribution: { domain: string; count: number }[];
}): Promise<LearningInsight[]> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "당신은 개인 학습 분석 전문가입니다. 학습 데이터를 분석하여 개인화된 인사이트와 개선 제안을 제공합니다.",
      },
      {
        role: "user",
        content: `다음 학습 데이터를 분석하고 인사이트를 생성해주세요:

- 총 개념 수: ${data.conceptCount}
- 일간 노트 수: ${data.dailyNoteCount}
- 플래시카드 수: ${data.flashcardCount}
- 연속 학습일: ${data.streakDays}일
- 도메인 분포: ${data.domainDistribution.map((d) => `${d.domain}(${d.count})`).join(", ")}
- 최근 학습한 개념: ${data.recentConcepts.map((c) => c.title).join(", ")}

3-4개의 학습 인사이트를 JSON 형식으로 응답해주세요:
{
  "insights": [
    {
      "type": "strength" | "weakness" | "suggestion" | "pattern",
      "title": "인사이트 제목",
      "description": "상세 설명",
      "actionable": "실행 가능한 조언 (선택사항)"
    }
  ]
}`,
      },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(text);
    return parsed.insights || [];
  } catch {
    return [];
  }
}

// 태그 및 도메인 자동 제안
export interface TagSuggestion {
  tags: string[];
  domain: string | null;
  type: string;
  confidence: number;
}

export async function suggestTags(
  title: string,
  description: string | null,
  existingTags: string[] = []
): Promise<TagSuggestion> {
  const domainOptions = [
    "programming",
    "design",
    "business",
    "psychology",
    "philosophy",
    "science",
    "other",
  ];

  const typeOptions = ["concept", "principle", "framework", "model", "technique"];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "당신은 지식 분류 전문가입니다. 개념의 제목과 설명을 분석하여 적절한 태그, 도메인, 유형을 제안합니다.",
      },
      {
        role: "user",
        content: `다음 개념을 분석하고 분류해주세요:

제목: ${title}
${description ? `설명: ${description}` : ""}
${existingTags.length > 0 ? `기존 태그: ${existingTags.join(", ")}` : ""}

도메인 옵션: ${domainOptions.join(", ")}
유형 옵션: ${typeOptions.join(", ")}

JSON 형식으로 응답해주세요:
{
  "tags": ["태그1", "태그2", "태그3"],
  "domain": "가장 적합한 도메인 또는 null",
  "type": "가장 적합한 유형",
  "confidence": 0.0-1.0
}

규칙:
- 태그는 3-5개, 한국어 명사 또는 영어 소문자
- 기존 태그와 중복되지 않게
- domain은 위 옵션 중 하나만 사용
- type은 위 옵션 중 하나만 사용`,
      },
    ],
    temperature: 0.5,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(text);
    return {
      tags: parsed.tags || [],
      domain: domainOptions.includes(parsed.domain) ? parsed.domain : null,
      type: typeOptions.includes(parsed.type) ? parsed.type : "concept",
      confidence: parsed.confidence || 0.5,
    };
  } catch {
    return {
      tags: [],
      domain: null,
      type: "concept",
      confidence: 0,
    };
  }
}

// AI 기반 갭 분석
export interface AIGapAnalysis {
  hiddenConnections: {
    conceptA: string;
    conceptB: string;
    suggestedRelation: string;
    reason: string;
  }[];
  learningPriorities: {
    conceptTitle: string;
    priority: "high" | "medium" | "low";
    reason: string;
  }[];
  newTopicSuggestions: string[];
  overallAssessment: string;
}

export async function generateGapAnalysis(
  concepts: { title: string; domain: string | null; status: string }[],
  relationCount: number,
  domainDistribution: { domain: string; count: number }[]
): Promise<AIGapAnalysis> {
  const conceptList = concepts
    .slice(0, 30) // 최대 30개
    .map((c) => `- ${c.title} (${c.domain || "미분류"}, ${c.status})`)
    .join("\n");

  const domainList = domainDistribution
    .map((d) => `${d.domain}: ${d.count}개`)
    .join(", ");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "당신은 개인 지식 관리 전문가입니다. 학습자의 지식 구조를 분석하고 성장을 위한 실질적인 조언을 제공합니다.",
      },
      {
        role: "user",
        content: `다음 지식 베이스를 분석하고 개선점을 제안해주세요:

개념 목록:
${conceptList}

총 연결 수: ${relationCount}
도메인 분포: ${domainList}

JSON 형식으로 응답해주세요:
{
  "hiddenConnections": [
    {
      "conceptA": "개념1",
      "conceptB": "개념2",
      "suggestedRelation": "is-a/has-part/causes/analogous-to 중 하나",
      "reason": "연결 이유"
    }
  ],
  "learningPriorities": [
    {
      "conceptTitle": "개념명",
      "priority": "high/medium/low",
      "reason": "이유"
    }
  ],
  "newTopicSuggestions": ["추천 새 주제1", "추천 새 주제2"],
  "overallAssessment": "전반적인 평가 및 조언 (2-3문장)"
}`,
      },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(text);
    return {
      hiddenConnections: parsed.hiddenConnections || [],
      learningPriorities: parsed.learningPriorities || [],
      newTopicSuggestions: parsed.newTopicSuggestions || [],
      overallAssessment: parsed.overallAssessment || "",
    };
  } catch {
    return {
      hiddenConnections: [],
      learningPriorities: [],
      newTopicSuggestions: [],
      overallAssessment: "분석을 생성할 수 없습니다.",
    };
  }
}

export async function generateFlashcardsFromContent(
  title: string,
  content: string,
  count: number = 5
): Promise<GeneratedFlashcard[]> {
  const prompt = `다음 학습 내용을 바탕으로 ${count}개의 플래시카드를 생성해주세요.

제목: ${title}
내용: ${content}

규칙:
1. 각 카드는 핵심 개념을 테스트하는 질문(앞면)과 명확한 답변(뒷면)으로 구성
2. 질문은 구체적이고 명확하게
3. 답변은 간결하지만 완전하게
4. 암기하기 좋은 형태로 작성
5. 중요도 순으로 정렬

JSON 형식으로만 응답해주세요:
[
  { "front": "질문", "back": "답변" },
  ...
]`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "당신은 효과적인 학습 자료를 만드는 교육 전문가입니다. 간격 반복 학습에 최적화된 플래시카드를 생성합니다.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.7,
    response_format: { type: "json_object" },
  });

  const text = response.choices[0]?.message?.content || "[]";

  try {
    const parsed = JSON.parse(text);
    // 배열이 직접 반환되거나 cards 키로 감싸져 있을 수 있음
    const cards = Array.isArray(parsed) ? parsed : parsed.cards || [];
    return cards.filter(
      (card: unknown): card is GeneratedFlashcard =>
        typeof card === "object" &&
        card !== null &&
        "front" in card &&
        "back" in card
    );
  } catch {
    console.error("Failed to parse AI response:", text);
    return [];
  }
}
