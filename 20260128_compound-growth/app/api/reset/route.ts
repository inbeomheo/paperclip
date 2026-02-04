import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// DELETE /api/reset - 모든 데이터 삭제
export async function DELETE() {
  try {
    // 순서 중요: 외래 키 제약 조건을 고려하여 삭제
    await prisma.$transaction([
      prisma.flashcard.deleteMany(),
      prisma.socratesLog.deleteMany(),
      prisma.relation.deleteMany(),
      prisma.dailyLog.deleteMany(),
      prisma.dailyNote.deleteMany(),
      prisma.concept.deleteMany(),
    ]);

    return NextResponse.json({
      success: true,
      message: "모든 데이터가 삭제되었습니다.",
    });
  } catch (error) {
    console.error("Failed to reset data:", error);
    return NextResponse.json(
      { error: "데이터 삭제에 실패했습니다." },
      { status: 500 }
    );
  }
}
