import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/templates - 템플릿 목록
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type");

    const templates = await prisma.template.findMany({
      where: type ? { type } : undefined,
      orderBy: [
        { isDefault: "desc" },
        { name: "asc" },
      ],
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Failed to fetch templates:", error);
    return NextResponse.json(
      { error: "템플릿을 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}

// POST /api/templates - 새 템플릿 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, type, content, isDefault } = body;

    if (!name || !type || !content) {
      return NextResponse.json(
        { error: "이름, 타입, 내용은 필수입니다." },
        { status: 400 }
      );
    }

    // 기본 템플릿으로 설정 시 다른 기본 템플릿 해제
    if (isDefault) {
      await prisma.template.updateMany({
        where: { type, isDefault: true },
        data: { isDefault: false },
      });
    }

    const template = await prisma.template.create({
      data: {
        name,
        type,
        content,
        isDefault: isDefault || false,
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Failed to create template:", error);
    return NextResponse.json(
      { error: "템플릿 생성에 실패했습니다." },
      { status: 500 }
    );
  }
}
