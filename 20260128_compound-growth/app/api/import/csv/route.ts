import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseCSVToConcepts } from "@/lib/csv";

// POST /api/import/csv - CSV 데이터 가져오기
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { csvContent, mode = "merge" } = body as {
      csvContent: string;
      mode?: "merge" | "replace";
    };

    if (!csvContent) {
      return NextResponse.json(
        { error: "CSV 내용이 필요합니다." },
        { status: 400 }
      );
    }

    // CSV 파싱
    const { concepts, errors } = parseCSVToConcepts(csvContent);

    if (errors.length > 0 && concepts.length === 0) {
      return NextResponse.json(
        { error: "CSV 파싱 오류", details: errors },
        { status: 400 }
      );
    }

    // 트랜잭션으로 가져오기
    const result = await prisma.$transaction(async (tx) => {
      let created = 0;
      let updated = 0;
      let skipped = 0;

      for (const concept of concepts) {
        if (!concept.title) {
          skipped++;
          continue;
        }

        // 같은 제목의 개념이 있는지 확인
        const existing = await tx.concept.findFirst({
          where: { title: concept.title },
        });

        if (existing) {
          if (mode === "merge") {
            // 기존 개념 업데이트
            await tx.concept.update({
              where: { id: existing.id },
              data: {
                description: concept.description || existing.description,
                definitionL5: concept.definitionL5 || existing.definitionL5,
                type: concept.type || existing.type,
                status: concept.status || existing.status,
                domain: concept.domain || existing.domain,
              },
            });
            updated++;
          } else {
            skipped++;
          }
        } else {
          // 새 개념 생성
          await tx.concept.create({
            data: {
              title: concept.title,
              description: concept.description || null,
              definitionL5: concept.definitionL5 || null,
              type: concept.type || "concept",
              status: concept.status || "seedling",
              domain: concept.domain || null,
            },
          });
          created++;
        }
      }

      return { created, updated, skipped };
    });

    return NextResponse.json({
      success: true,
      message: "CSV 데이터를 성공적으로 가져왔습니다.",
      ...result,
      warnings: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Failed to import CSV:", error);
    return NextResponse.json(
      { error: "CSV 가져오기에 실패했습니다." },
      { status: 500 }
    );
  }
}
