import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// CORS 헤더
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// OPTIONS - CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// POST /api/clipper - 웹 클리퍼에서 개념 저장
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, url, selectedText, domain } = body as {
      title: string;
      content?: string;
      url?: string;
      selectedText?: string;
      domain?: string;
    };

    if (!title) {
      return NextResponse.json(
        { error: "제목이 필요합니다." },
        { status: 400, headers: corsHeaders }
      );
    }

    // 설명 생성 (URL과 선택 텍스트 포함)
    const descriptionParts: string[] = [];

    if (url) {
      descriptionParts.push(`📎 출처: ${url}`);
    }

    if (selectedText) {
      descriptionParts.push(`\n> ${selectedText}`);
    }

    if (content) {
      descriptionParts.push(`\n${content}`);
    }

    const description = descriptionParts.join("\n") || null;

    // 개념 생성
    const concept = await prisma.concept.create({
      data: {
        title,
        description,
        type: "concept",
        status: "seedling",
        domain: domain || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        concept: {
          id: concept.id,
          title: concept.title,
        },
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("Failed to save from clipper:", error);
    return NextResponse.json(
      { error: "저장에 실패했습니다." },
      { status: 500, headers: corsHeaders }
    );
  }
}
