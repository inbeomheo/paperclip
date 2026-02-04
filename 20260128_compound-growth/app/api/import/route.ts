import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface ImportData {
  schemaVersion: string;
  exportedAt: string;
  data: {
    concepts: Array<{
      id: string;
      title: string;
      description: string | null;
      definitionL5: string | null;
      type: string;
      status: string;
      domain: string | null;
      createdAt: string;
      updatedAt: string;
      tags?: Array<{ tag: { name: string } }>;
    }>;
    relations: Array<{
      id: string;
      fromId: string;
      toId: string;
      relationType: string;
      label: string | null;
      createdAt: string;
    }>;
    dailyNotes: Array<{
      id: string;
      date: string;
      curiosity: string | null;
      execution: string | null;
      feedback: string | null;
      insightL5: string | null;
      flywheelProgress: Record<string, boolean> | null;
      createdAt: string;
      updatedAt: string;
    }>;
    socratesLogs: Array<{
      id: string;
      conceptId: string;
      whatAnswer: string | null;
      howAnswer: string | null;
      whyAnswer: string | null;
      whatIfAnswer: string | null;
      soWhatAnswer: string | null;
      createdAt: string;
      updatedAt: string;
    }>;
    tags?: Array<{
      id: string;
      name: string;
      createdAt: string;
    }>;
    retrospectives?: Array<{
      id: string;
      type: string;
      startDate: string;
      endDate: string;
      reflection: string | null;
      wins: string | null;
      challenges: string | null;
      learnings: string | null;
      goals: string | null;
      stats: Record<string, number> | null;
      createdAt: string;
      updatedAt: string;
    }>;
    learningPaths?: Array<{
      id: string;
      title: string;
      description: string | null;
      conceptIds: string[];
      currentIndex: number;
      completed: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
  };
}

// POST /api/import - 데이터 가져오기
export async function POST(request: NextRequest) {
  try {
    const body: ImportData = await request.json();

    // 스키마 버전 확인
    if (!body.schemaVersion || !body.data) {
      return NextResponse.json(
        { error: "유효하지 않은 백업 파일입니다." },
        { status: 400 }
      );
    }

    const { concepts, relations, dailyNotes, socratesLogs, tags, retrospectives, learningPaths } = body.data;

    // 트랜잭션으로 모든 데이터 가져오기
    const result = await prisma.$transaction(async (tx) => {
      let importedConcepts = 0;
      let importedRelations = 0;
      let importedDailyNotes = 0;
      let importedSocratesLogs = 0;
      let importedTags = 0;
      let importedRetrospectives = 0;
      let importedLearningPaths = 0;

      // 1. 개념 가져오기 (upsert)
      for (const concept of concepts || []) {
        await tx.concept.upsert({
          where: { id: concept.id },
          update: {
            title: concept.title,
            description: concept.description,
            definitionL5: concept.definitionL5,
            type: concept.type,
            status: concept.status,
            domain: concept.domain,
          },
          create: {
            id: concept.id,
            title: concept.title,
            description: concept.description,
            definitionL5: concept.definitionL5,
            type: concept.type,
            status: concept.status,
            domain: concept.domain,
            createdAt: new Date(concept.createdAt),
          },
        });
        importedConcepts++;
      }

      // 2. 관계 가져오기 (기존 삭제 후 새로 생성)
      for (const relation of relations || []) {
        // 관련 개념이 있는지 확인
        const fromExists = await tx.concept.findUnique({ where: { id: relation.fromId } });
        const toExists = await tx.concept.findUnique({ where: { id: relation.toId } });

        if (fromExists && toExists) {
          await tx.relation.upsert({
            where: { id: relation.id },
            update: {
              fromId: relation.fromId,
              toId: relation.toId,
              relationType: relation.relationType,
              label: relation.label,
            },
            create: {
              id: relation.id,
              fromId: relation.fromId,
              toId: relation.toId,
              relationType: relation.relationType,
              label: relation.label,
              createdAt: new Date(relation.createdAt),
            },
          });
          importedRelations++;
        }
      }

      // 3. 일간 노트 가져오기
      for (const note of dailyNotes || []) {
        await tx.dailyNote.upsert({
          where: { id: note.id },
          update: {
            curiosity: note.curiosity,
            execution: note.execution,
            feedback: note.feedback,
            insightL5: note.insightL5,
            flywheelProgress: note.flywheelProgress ?? undefined,
          },
          create: {
            id: note.id,
            date: new Date(note.date),
            curiosity: note.curiosity,
            execution: note.execution,
            feedback: note.feedback,
            insightL5: note.insightL5,
            flywheelProgress: note.flywheelProgress ?? undefined,
            createdAt: new Date(note.createdAt),
          },
        });
        importedDailyNotes++;
      }

      // 4. 소크라테스 로그 가져오기
      for (const log of socratesLogs || []) {
        // 관련 개념이 있는지 확인
        const conceptExists = await tx.concept.findUnique({ where: { id: log.conceptId } });

        if (conceptExists) {
          await tx.socratesLog.upsert({
            where: { id: log.id },
            update: {
              whatAnswer: log.whatAnswer,
              howAnswer: log.howAnswer,
              whyAnswer: log.whyAnswer,
              whatIfAnswer: log.whatIfAnswer,
              soWhatAnswer: log.soWhatAnswer,
            },
            create: {
              id: log.id,
              conceptId: log.conceptId,
              whatAnswer: log.whatAnswer,
              howAnswer: log.howAnswer,
              whyAnswer: log.whyAnswer,
              whatIfAnswer: log.whatIfAnswer,
              soWhatAnswer: log.soWhatAnswer,
              createdAt: new Date(log.createdAt),
            },
          });
          importedSocratesLogs++;
        }
      }

      // 5. 태그 가져오기
      for (const tag of tags || []) {
        await tx.tag.upsert({
          where: { id: tag.id },
          update: { name: tag.name },
          create: {
            id: tag.id,
            name: tag.name,
            createdAt: new Date(tag.createdAt),
          },
        });
        importedTags++;
      }

      // 6. 회고 가져오기
      for (const retro of retrospectives || []) {
        // 이전 스키마(startDate/endDate)와 새 스키마(periodStart/periodEnd) 모두 지원
        const r = retro as Record<string, unknown>;
        const periodStart = r.periodStart || r.startDate;
        const periodEnd = r.periodEnd || r.endDate;

        await tx.retrospective.upsert({
          where: { id: r.id as string },
          update: {
            type: r.type as string,
            periodStart: new Date(periodStart as string),
            periodEnd: new Date(periodEnd as string),
            wins: r.wins as string | null,
            challenges: r.challenges as string | null,
            learnings: r.learnings as string | null,
            improvements: r.improvements as string | null,
            nextGoals: (r.nextGoals || r.goals) as string | null,
            gratitude: r.gratitude as string | null,
            stats: (r.stats ?? undefined) as object | undefined,
            mood: r.mood as number | null,
            energy: r.energy as number | null,
          },
          create: {
            id: r.id as string,
            type: r.type as string,
            periodStart: new Date(periodStart as string),
            periodEnd: new Date(periodEnd as string),
            wins: r.wins as string | null,
            challenges: r.challenges as string | null,
            learnings: r.learnings as string | null,
            improvements: r.improvements as string | null,
            nextGoals: (r.nextGoals || r.goals) as string | null,
            gratitude: r.gratitude as string | null,
            stats: (r.stats ?? undefined) as object | undefined,
            mood: r.mood as number | null,
            energy: r.energy as number | null,
            createdAt: new Date(r.createdAt as string),
          },
        });
        importedRetrospectives++;
      }

      // 7. 학습 경로 가져오기
      for (const path of learningPaths || []) {
        const p = path as Record<string, unknown>;
        const currentIdx = (p.currentIdx ?? p.currentIndex ?? 0) as number;

        await tx.learningPath.upsert({
          where: { id: p.id as string },
          update: {
            title: p.title as string,
            description: p.description as string | null,
            domain: p.domain as string | null,
            isAutoGen: (p.isAutoGen ?? false) as boolean,
            conceptIds: p.conceptIds as string[],
            currentIdx,
            completed: (p.completed ?? false) as boolean,
          },
          create: {
            id: p.id as string,
            title: p.title as string,
            description: p.description as string | null,
            domain: p.domain as string | null,
            isAutoGen: (p.isAutoGen ?? false) as boolean,
            conceptIds: p.conceptIds as string[],
            currentIdx,
            completed: (p.completed ?? false) as boolean,
            createdAt: new Date(p.createdAt as string),
          },
        });
        importedLearningPaths++;
      }

      return {
        importedConcepts,
        importedRelations,
        importedDailyNotes,
        importedSocratesLogs,
        importedTags,
        importedRetrospectives,
        importedLearningPaths,
      };
    });

    return NextResponse.json({
      success: true,
      message: "데이터를 성공적으로 가져왔습니다.",
      ...result,
    });
  } catch (error) {
    console.error("Failed to import:", error);
    return NextResponse.json(
      { error: "데이터 가져오기에 실패했습니다." },
      { status: 500 }
    );
  }
}
