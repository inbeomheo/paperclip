import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { CONCEPT_STATUS, RELATION_TYPES, SOCRATES_QUESTIONS } from "@/lib/constants";
import type { ConceptStatus, RelationType } from "@/types";

// GET /api/export - JSON 또는 마크다운 익스포트
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const formatType = searchParams.get("format") || "json";

    const [concepts, relations, dailyNotes, socratesLogs, tags, retrospectives, learningPaths] = await Promise.all([
      prisma.concept.findMany({
        orderBy: { createdAt: "asc" },
        include: {
          tags: {
            include: { tag: true }
          }
        }
      }),
      prisma.relation.findMany({
        include: { from: true, to: true },
      }),
      prisma.dailyNote.findMany({
        orderBy: { date: "desc" },
      }),
      prisma.socratesLog.findMany({
        include: { concept: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.tag.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.retrospective.findMany({
        orderBy: { periodStart: "desc" },
      }),
      prisma.learningPath.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // JSON 형식 응답
    if (formatType === "json") {
      return NextResponse.json({
        schemaVersion: "2.0",
        exportedAt: new Date().toISOString(),
        data: {
          concepts,
          relations,
          dailyNotes,
          socratesLogs,
          tags,
          retrospectives,
          learningPaths,
        },
      });
    }

    let markdown = `# 복리 성장 - 지식 익스포트\n\n`;
    markdown += `> 생성일: ${format(new Date(), "yyyy년 M월 d일 HH:mm", { locale: ko })}\n\n`;

    // 개념 노트 섹션
    markdown += `## 개념 노트 (${concepts.length}개)\n\n`;

    for (const concept of concepts) {
      const status = CONCEPT_STATUS[concept.status as ConceptStatus];
      markdown += `### ${concept.title}\n\n`;
      markdown += `- **상태**: ${status?.label || concept.status}\n`;
      if (concept.domain) markdown += `- **도메인**: ${concept.domain}\n`;
      if (concept.type !== "concept") markdown += `- **타입**: ${concept.type}\n`;
      markdown += `\n`;

      if (concept.description) {
        markdown += `#### 설명\n${concept.description}\n\n`;
      }

      if (concept.definitionL5) {
        markdown += `#### 5살에게 설명하기\n${concept.definitionL5}\n\n`;
      }

      // 관련 관계
      const relatedFrom = relations.filter((r: typeof relations[number]) => r.fromId === concept.id);
      const relatedTo = relations.filter((r: typeof relations[number]) => r.toId === concept.id);

      if (relatedFrom.length > 0) {
        markdown += `#### 연결된 개념 (발신)\n`;
        for (const rel of relatedFrom) {
          const typeLabel = RELATION_TYPES[rel.relationType as RelationType]?.label || rel.relationType;
          markdown += `- ${rel.to.title} (${typeLabel})\n`;
        }
        markdown += `\n`;
      }

      if (relatedTo.length > 0) {
        markdown += `#### 연결된 개념 (수신)\n`;
        for (const rel of relatedTo) {
          const typeLabel = RELATION_TYPES[rel.relationType as RelationType]?.label || rel.relationType;
          markdown += `- ${rel.from.title} (${typeLabel})\n`;
        }
        markdown += `\n`;
      }

      markdown += `---\n\n`;
    }

    // 소크라테스 로그 섹션
    if (socratesLogs.length > 0) {
      markdown += `## 소크라테스 질문 로그 (${socratesLogs.length}개)\n\n`;

      for (const log of socratesLogs) {
        markdown += `### ${log.concept.title}\n\n`;

        for (const q of SOCRATES_QUESTIONS) {
          const answerKey = `${q.key}Answer` as keyof typeof log;
          const answer = log[answerKey];
          if (answer) {
            markdown += `**${q.label}: ${q.question}**\n`;
            markdown += `${answer}\n\n`;
          }
        }

        markdown += `---\n\n`;
      }
    }

    // 일간 노트 섹션
    if (dailyNotes.length > 0) {
      markdown += `## 일간 노트 (${dailyNotes.length}개)\n\n`;

      for (const note of dailyNotes) {
        markdown += `### ${format(note.date, "yyyy년 M월 d일", { locale: ko })}\n\n`;

        if (note.curiosity) {
          markdown += `**오늘의 호기심**\n${note.curiosity}\n\n`;
        }
        if (note.execution) {
          markdown += `**실행한 것**\n${note.execution}\n\n`;
        }
        if (note.feedback) {
          markdown += `**피드백**\n${note.feedback}\n\n`;
        }
        if (note.insightL5) {
          markdown += `**인사이트 (5살 버전)**\n${note.insightL5}\n\n`;
        }

        markdown += `---\n\n`;
      }
    }

    // 응답 헤더 설정
    const filename = `compound-growth-export-${format(new Date(), "yyyyMMdd-HHmm")}.md`;

    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Failed to export:", error);
    return NextResponse.json(
      { error: "익스포트에 실패했습니다." },
      { status: 500 }
    );
  }
}
