import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// DELETE /api/relations/[id] - 관계 삭제
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.relation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "관계를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    await prisma.relation.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete relation:", error);
    return NextResponse.json(
      { error: "관계를 삭제하는데 실패했습니다." },
      { status: 500 }
    );
  }
}
