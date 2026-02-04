import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

interface SearchMatch {
  field: string;
  text: string;
  isTitle: boolean;
}

interface ConceptResult {
  type: "concept";
  id: string;
  title: string;
  description: string | null;
  domain: string | null;
  conceptType: string;
  status: string;
  createdAt: Date;
  matches: SearchMatch[];
  relevanceScore: number;
}

interface DailyNoteResult {
  type: "dailyNote";
  id: string;
  date: Date;
  preview: string | null;
  createdAt: Date;
  matches: SearchMatch[];
  relevanceScore: number;
}

interface FlashcardResult {
  type: "flashcard";
  id: string;
  front: string;
  back: string;
  conceptTitle: string | null;
  conceptId: string | null;
  createdAt: Date;
  matches: SearchMatch[];
  relevanceScore: number;
}

interface SocratesResult {
  type: "socrates";
  id: string;
  stage: string;
  question: string;
  answer: string | null;
  conceptTitle: string | null;
  conceptId: string | null;
  createdAt: Date;
  matches: SearchMatch[];
  relevanceScore: number;
}

interface TagResult {
  type: "tag";
  id: string;
  name: string;
  conceptCount: number;
  relevanceScore: number;
}

type SearchResult = ConceptResult | DailyNoteResult | FlashcardResult | SocratesResult | TagResult;

// GET /api/search?q=keyword&type=concept,dailyNote,flashcard,socrates,tag&status=&domain=
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get("q");
    const types = searchParams.get("type")?.split(",") || ["concept", "dailyNote", "flashcard", "socrates", "tag"];
    const status = searchParams.get("status");
    const domain = searchParams.get("domain");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!query || query.trim().length < 2) {
      return NextResponse.json({
        results: [],
        counts: { concept: 0, dailyNote: 0, flashcard: 0, socrates: 0, tag: 0 },
        total: 0,
      });
    }

    const searchTerm = query.trim();
    const results: SearchResult[] = [];

    // 1. 개념 검색
    if (types.includes("concept")) {
      const conceptWhere: Prisma.ConceptWhereInput = {
        OR: [
          { title: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
          { definitionL5: { contains: searchTerm, mode: "insensitive" } },
          { domain: { contains: searchTerm, mode: "insensitive" } },
        ],
      };

      if (status) {
        conceptWhere.status = status;
      }
      if (domain) {
        conceptWhere.domain = domain;
      }

      const concepts = await prisma.concept.findMany({
        where: conceptWhere,
        select: {
          id: true,
          title: true,
          description: true,
          definitionL5: true,
          type: true,
          domain: true,
          status: true,
          createdAt: true,
        },
        orderBy: { updatedAt: "desc" },
        take: limit,
      });

      for (const concept of concepts) {
        const matches: SearchMatch[] = [];
        let relevanceScore = 0;

        if (concept.title.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "제목", text: highlightMatch(concept.title, searchTerm), isTitle: true });
          relevanceScore += 100; // Title match is most important
        }
        if (concept.description?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "설명", text: extractContext(concept.description, searchTerm, 60), isTitle: false });
          relevanceScore += 50;
        }
        if (concept.definitionL5?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "파인만 설명", text: extractContext(concept.definitionL5, searchTerm, 60), isTitle: false });
          relevanceScore += 30;
        }

        results.push({
          type: "concept",
          id: concept.id,
          title: concept.title,
          description: concept.description,
          domain: concept.domain,
          conceptType: concept.type,
          status: concept.status,
          createdAt: concept.createdAt,
          matches,
          relevanceScore,
        });
      }
    }

    // 2. 일간 노트 검색
    if (types.includes("dailyNote")) {
      const dailyNotes = await prisma.dailyNote.findMany({
        where: {
          OR: [
            { curiosity: { contains: searchTerm, mode: "insensitive" } },
            { execution: { contains: searchTerm, mode: "insensitive" } },
            { feedback: { contains: searchTerm, mode: "insensitive" } },
            { insightL5: { contains: searchTerm, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          date: true,
          curiosity: true,
          execution: true,
          feedback: true,
          insightL5: true,
          createdAt: true,
        },
        orderBy: { date: "desc" },
        take: limit,
      });

      for (const note of dailyNotes) {
        const matches: SearchMatch[] = [];
        let relevanceScore = 0;

        if (note.curiosity?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "호기심", text: extractContext(note.curiosity, searchTerm, 60), isTitle: false });
          relevanceScore += 50;
        }
        if (note.execution?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "실행", text: extractContext(note.execution, searchTerm, 60), isTitle: false });
          relevanceScore += 50;
        }
        if (note.feedback?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "피드백", text: extractContext(note.feedback, searchTerm, 60), isTitle: false });
          relevanceScore += 30;
        }
        if (note.insightL5?.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "인사이트", text: extractContext(note.insightL5, searchTerm, 60), isTitle: false });
          relevanceScore += 30;
        }

        results.push({
          type: "dailyNote",
          id: note.id,
          date: note.date,
          preview: note.curiosity || note.execution || null,
          createdAt: note.createdAt,
          matches,
          relevanceScore,
        });
      }
    }

    // 3. 플래시카드 검색
    if (types.includes("flashcard")) {
      const flashcards = await prisma.flashcard.findMany({
        where: {
          OR: [
            { front: { contains: searchTerm, mode: "insensitive" } },
            { back: { contains: searchTerm, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          front: true,
          back: true,
          createdAt: true,
          concept: {
            select: { id: true, title: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
      });

      for (const card of flashcards) {
        const matches: SearchMatch[] = [];
        let relevanceScore = 0;

        if (card.front.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "질문", text: highlightMatch(card.front, searchTerm), isTitle: true });
          relevanceScore += 80;
        }
        if (card.back.toLowerCase().includes(searchTerm.toLowerCase())) {
          matches.push({ field: "답변", text: extractContext(card.back, searchTerm, 60), isTitle: false });
          relevanceScore += 40;
        }

        results.push({
          type: "flashcard",
          id: card.id,
          front: card.front,
          back: card.back,
          conceptTitle: card.concept?.title || null,
          conceptId: card.concept?.id || null,
          createdAt: card.createdAt,
          matches,
          relevanceScore,
        });
      }
    }

    // 4. 소크라테스 로그 검색
    if (types.includes("socrates")) {
      const socratesLogs = await prisma.socratesLog.findMany({
        where: {
          OR: [
            { whatAnswer: { contains: searchTerm, mode: "insensitive" } },
            { howAnswer: { contains: searchTerm, mode: "insensitive" } },
            { whyAnswer: { contains: searchTerm, mode: "insensitive" } },
            { whatIfAnswer: { contains: searchTerm, mode: "insensitive" } },
            { soWhatAnswer: { contains: searchTerm, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          whatAnswer: true,
          howAnswer: true,
          whyAnswer: true,
          whatIfAnswer: true,
          soWhatAnswer: true,
          createdAt: true,
          concept: {
            select: { id: true, title: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
      });

      for (const log of socratesLogs) {
        const matches: SearchMatch[] = [];
        let relevanceScore = 0;

        // 모든 답변 필드에서 검색
        const answerFields = [
          { field: "WHAT", text: log.whatAnswer },
          { field: "HOW", text: log.howAnswer },
          { field: "WHY", text: log.whyAnswer },
          { field: "WHAT IF", text: log.whatIfAnswer },
          { field: "SO WHAT", text: log.soWhatAnswer },
        ];

        for (const { field, text } of answerFields) {
          if (text?.toLowerCase().includes(searchTerm.toLowerCase())) {
            matches.push({
              field,
              text: extractContext(text, searchTerm, 60),
              isTitle: matches.length === 0,
            });
            relevanceScore += 40;
          }
        }

        // 첫 번째 비어있지 않은 답변을 대표로 사용
        const firstAnswer = log.whatAnswer || log.howAnswer || log.whyAnswer || log.whatIfAnswer || log.soWhatAnswer;

        results.push({
          type: "socrates",
          id: log.id,
          stage: "WHAT", // 기본 스테이지
          question: log.concept?.title || "소크라테스 질문",
          answer: firstAnswer,
          conceptTitle: log.concept?.title || null,
          conceptId: log.concept?.id || null,
          createdAt: log.createdAt,
          matches,
          relevanceScore,
        });
      }
    }

    // 5. 태그 검색
    if (types.includes("tag")) {
      const tags = await prisma.tag.findMany({
        where: {
          name: { contains: searchTerm, mode: "insensitive" },
        },
        select: {
          id: true,
          name: true,
          _count: {
            select: { concepts: true },
          },
        },
        orderBy: { name: "asc" },
        take: limit,
      });

      for (const tag of tags) {
        results.push({
          type: "tag",
          id: tag.id,
          name: tag.name,
          conceptCount: tag._count.concepts,
          relevanceScore: tag.name.toLowerCase() === searchTerm.toLowerCase() ? 100 : 50,
        });
      }
    }

    // 관련성 점수로 정렬
    results.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // 타입별 카운트
    const counts = {
      concept: results.filter((r) => r.type === "concept").length,
      dailyNote: results.filter((r) => r.type === "dailyNote").length,
      flashcard: results.filter((r) => r.type === "flashcard").length,
      socrates: results.filter((r) => r.type === "socrates").length,
      tag: results.filter((r) => r.type === "tag").length,
    };

    return NextResponse.json({
      results: results.slice(0, limit),
      counts,
      total: results.length,
    });
  } catch (error) {
    console.error("Failed to search:", error);
    return NextResponse.json(
      { error: "검색에 실패했습니다." },
      { status: 500 }
    );
  }
}

// 매칭 부분 하이라이트 (<<match>>로 감싸기)
function highlightMatch(text: string, searchTerm: string): string {
  const regex = new RegExp(`(${escapeRegExp(searchTerm)})`, "gi");
  return text.replace(regex, "<<$1>>");
}

// 컨텍스트 추출 (매칭 부분 주변 텍스트)
function extractContext(text: string, searchTerm: string, padding: number): string {
  const idx = text.toLowerCase().indexOf(searchTerm.toLowerCase());
  if (idx === -1) return text.slice(0, padding * 2);

  const start = Math.max(0, idx - padding);
  const end = Math.min(text.length, idx + searchTerm.length + padding);

  let result = text.slice(start, end);
  if (start > 0) result = "..." + result;
  if (end < text.length) result = result + "...";

  // 매칭 부분 하이라이트
  return highlightMatch(result, searchTerm);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
