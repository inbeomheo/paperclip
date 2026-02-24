import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const DEFAULT_TEMPLATES = [
  {
    name: "기본 개념",
    description: "일반적인 개념 정리용",
    descriptionTpl: `## 정의

## 핵심 특징
-

## 예시

## 관련 개념`,
    definitionL5: "",
    type: "concept",
    domain: "",
    isDefault: true,
  },
  {
    name: "프로그래밍 개념",
    description: "프로그래밍/개발 관련 개념",
    descriptionTpl: `## 정의

## 문법/사용법
\`\`\`
// 코드 예시
\`\`\`

## 언제 사용하는가?

## 주의사항

## 관련 개념`,
    definitionL5: "",
    type: "concept",
    domain: "프로그래밍",
    isDefault: true,
  },
  {
    name: "디자인 패턴",
    description: "소프트웨어 디자인 패턴용",
    descriptionTpl: `## 문제
어떤 문제를 해결하는가?

## 해결책
패턴이 제시하는 해결 방법

## 구조
\`\`\`mermaid
classDiagram
    class Component {
    }
\`\`\`

## 장단점
**장점:**
-

**단점:**
-

## 실제 사용 예시`,
    definitionL5: "",
    type: "pattern",
    domain: "프로그래밍",
    isDefault: true,
  },
  {
    name: "수학 공식",
    description: "수학 개념 및 공식 정리",
    descriptionTpl: `## 공식
$$
f(x) =
$$

## 의미 설명

## 유도 과정

## 응용 예시`,
    definitionL5: "",
    type: "concept",
    domain: "수학",
    isDefault: true,
  },
]

// POST /api/templates/seed - 기본 템플릿 생성
export async function POST() {
  try {
    // 이미 기본 템플릿이 있는지 확인
    const existingDefault = await prisma.template.count({
      where: { isDefault: true },
    })

    if (existingDefault > 0) {
      return NextResponse.json({
        message: "Default templates already exist",
        count: existingDefault,
      })
    }

    // 기본 템플릿 생성
    const created = await prisma.template.createMany({
      data: DEFAULT_TEMPLATES,
    })

    return NextResponse.json({
      message: "Default templates created",
      count: created.count,
    })
  } catch (error) {
    console.error("Failed to seed templates:", error)
    return NextResponse.json(
      { error: "Failed to seed templates" },
      { status: 500 }
    )
  }
}
