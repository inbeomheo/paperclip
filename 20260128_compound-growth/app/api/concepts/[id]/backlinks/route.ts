import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface BacklinkResult {
  id: string;
  title: string;
  status: string;
  domain: string | null;
  createdAt: Date;
  updatedAt: Date;
  contexts: {
    text: string;
    field: "description" | "definitionL5";
    isLinked: boolean; // true if [[link]], false if just mention
  }[];
  mentionCount: number;
}

// GET /api/concepts/[id]/backlinks - 해당 개념을 참조하는 모든 개념 조회
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const includeUnlinked = searchParams.get("includeUnlinked") !== "false";
    const sortBy = searchParams.get("sortBy") || "updatedAt"; // updatedAt, title, mentionCount
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // 현재 개념의 title 가져오기
    const concept = await prisma.concept.findUnique({
      where: { id },
      select: { title: true },
    });

    if (!concept) {
      return NextResponse.json({ error: "개념을 찾을 수 없습니다." }, { status: 404 });
    }

    const linkedPattern = `[[${concept.title}]]`;
    // 언링크드 멘션을 위한 정규식 패턴 (제목이 단독으로 사용된 경우)
    const titlePattern = concept.title;

    // 모든 개념 검색 (자기 자신 제외)
    const allConcepts = await prisma.concept.findMany({
      where: {
        id: { not: id },
      },
      select: {
        id: true,
        title: true,
        description: true,
        definitionL5: true,
        status: true,
        domain: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const backlinks: BacklinkResult[] = [];

    for (const bl of allConcepts) {
      const contexts: BacklinkResult["contexts"] = [];
      let mentionCount = 0;

      // 설명에서 검색
      if (bl.description) {
        // 링크된 참조 검색
        const linkedMatches = bl.description.match(new RegExp(escapeRegExp(linkedPattern), "g"));
        if (linkedMatches) {
          mentionCount += linkedMatches.length;
          const context = extractContext(bl.description, linkedPattern, 50);
          if (context) {
            contexts.push({ text: context, field: "description", isLinked: true });
          }
        }

        // 언링크드 멘션 검색 (제목이 포함되어 있지만 [[]] 없이)
        if (includeUnlinked && !linkedMatches) {
          const titleRegex = new RegExp(`(?<!\\[\\[)${escapeRegExp(titlePattern)}(?!\\]\\])`, "g");
          const unlinkedMatches = bl.description.match(titleRegex);
          if (unlinkedMatches) {
            mentionCount += unlinkedMatches.length;
            const context = extractContext(bl.description, titlePattern, 50);
            if (context) {
              contexts.push({ text: context, field: "description", isLinked: false });
            }
          }
        }
      }

      // 파인만 설명에서 검색
      if (bl.definitionL5) {
        const linkedMatches = bl.definitionL5.match(new RegExp(escapeRegExp(linkedPattern), "g"));
        if (linkedMatches) {
          mentionCount += linkedMatches.length;
          const context = extractContext(bl.definitionL5, linkedPattern, 50);
          if (context) {
            contexts.push({ text: context, field: "definitionL5", isLinked: true });
          }
        }

        if (includeUnlinked && !linkedMatches) {
          const titleRegex = new RegExp(`(?<!\\[\\[)${escapeRegExp(titlePattern)}(?!\\]\\])`, "g");
          const unlinkedMatches = bl.definitionL5.match(titleRegex);
          if (unlinkedMatches) {
            mentionCount += unlinkedMatches.length;
            const context = extractContext(bl.definitionL5, titlePattern, 50);
            if (context) {
              contexts.push({ text: context, field: "definitionL5", isLinked: false });
            }
          }
        }
      }

      if (contexts.length > 0) {
        backlinks.push({
          id: bl.id,
          title: bl.title,
          status: bl.status,
          domain: bl.domain,
          createdAt: bl.createdAt,
          updatedAt: bl.updatedAt,
          contexts,
          mentionCount,
        });
      }
    }

    // 정렬
    backlinks.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "mentionCount":
          comparison = a.mentionCount - b.mentionCount;
          break;
        case "updatedAt":
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortOrder === "desc" ? -comparison : comparison;
    });

    // 통계 계산
    const linkedCount = backlinks.filter((bl) => bl.contexts.some((c) => c.isLinked)).length;
    const unlinkedCount = backlinks.filter((bl) => bl.contexts.every((c) => !c.isLinked)).length;

    return NextResponse.json({
      backlinks,
      stats: {
        total: backlinks.length,
        linked: linkedCount,
        unlinked: unlinkedCount,
      },
    });
  } catch (error) {
    console.error("Failed to fetch backlinks:", error);
    return NextResponse.json(
      { error: "백링크를 가져오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// 정규식 특수문자 이스케이프
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 컨텍스트 추출 (주변 텍스트 포함)
function extractContext(text: string, pattern: string, padding: number): string | null {
  const idx = text.toLowerCase().indexOf(pattern.toLowerCase());
  if (idx === -1) return null;

  const start = Math.max(0, idx - padding);
  const end = Math.min(text.length, idx + pattern.length + padding);

  let result = text.slice(start, end);
  if (start > 0) result = "..." + result;
  if (end < text.length) result = result + "...";

  return result;
}
