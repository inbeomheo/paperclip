import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateGarden, type GardenConfig, type ConceptWithTags } from "@/lib/garden-generator"
import type { Relation } from "@/types"
import JSZip from "jszip"

export const dynamic = "force-dynamic"

// GET /api/garden/export - 정적 HTML 가든 내보내기 (ZIP)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // 가든 설정
    const config: GardenConfig = {
      title: searchParams.get("title") || "나의 디지털 가든",
      description: searchParams.get("description") || "개인 지식 관리 시스템",
      author: searchParams.get("author") || undefined,
      baseUrl: searchParams.get("baseUrl") || undefined,
    }

    // 데이터 조회
    const [concepts, relations] = await Promise.all([
      prisma.concept.findMany({
        include: {
          tags: {
            include: { tag: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.relation.findMany(),
    ])

    // 개념 데이터 변환
    const conceptsWithTags: ConceptWithTags[] = concepts.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      definitionL5: c.definitionL5,
      type: c.type as "concept" | "pattern",
      status: c.status as "seedling" | "growing" | "evergreen",
      domain: c.domain,
      isPinned: c.isPinned,
      pinnedAt: c.pinnedAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      tags: c.tags,
    }))

    // 관계 데이터 변환
    const relationsData: Relation[] = relations.map((r) => ({
      id: r.id,
      fromId: r.fromId,
      toId: r.toId,
      relationType: r.relationType as "is-a" | "has-part" | "causes" | "analogous-to",
      label: r.label,
      createdAt: r.createdAt,
    }))

    // 가든 생성
    const files = await generateGarden(conceptsWithTags, relationsData, config)

    // ZIP 파일 생성
    const zip = new JSZip()

    files.forEach((content, path) => {
      zip.file(path, content)
    })

    // README 추가
    const readme = generateReadme(config, concepts.length)
    zip.file("README.md", readme)

    // ZIP 생성 (blob으로 생성하여 NextResponse 호환)
    const zipBlob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 9 },
    })

    const filename = `digital-garden-${new Date().toISOString().split("T")[0]}.zip`

    // Blob을 ArrayBuffer로 변환
    const arrayBuffer = await zipBlob.arrayBuffer()

    return new NextResponse(arrayBuffer, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error("Garden export failed:", error)
    return NextResponse.json(
      { error: "디지털 가든 내보내기에 실패했습니다." },
      { status: 500 }
    )
  }
}

// README.md 생성
function generateReadme(config: GardenConfig, conceptCount: number): string {
  return `# ${config.title}

${config.description || "개인 지식 관리 시스템"}

## 개요

이 디지털 가든은 총 **${conceptCount}개**의 개념을 포함하고 있습니다.

## 사용 방법

### 로컬에서 보기

1. 이 ZIP 파일의 압축을 해제합니다.
2. \`index.html\` 파일을 웹 브라우저에서 엽니다.

### GitHub Pages로 배포하기

1. GitHub에 새 저장소를 생성합니다.
2. 이 파일들을 저장소에 업로드합니다.
3. Settings > Pages로 이동합니다.
4. Source를 "Deploy from a branch"로 설정합니다.
5. Branch를 "main" (또는 "master"), 폴더를 "/ (root)"로 선택합니다.
6. Save를 클릭합니다.
7. 몇 분 후 \`https://[사용자명].github.io/[저장소명]\`에서 확인할 수 있습니다.

### Netlify로 배포하기

1. [Netlify](https://netlify.com)에 로그인합니다.
2. "Sites" 탭에서 이 폴더를 드래그 앤 드롭합니다.
3. 자동으로 배포됩니다.

### Vercel로 배포하기

1. [Vercel](https://vercel.com)에 GitHub 저장소를 연결합니다.
2. Framework Preset을 "Other"로 선택합니다.
3. 배포합니다.

## 파일 구조

\`\`\`
.
├── index.html          # 홈페이지 (개념 목록)
├── concepts/           # 개념 상세 페이지
│   ├── concept-1.html
│   ├── concept-2.html
│   └── ...
├── css/
│   └── style.css       # 스타일시트
├── js/
│   └── garden.js       # 검색 및 필터 기능
└── README.md           # 이 파일
\`\`\`

## 기능

- 개념 검색
- 상태별 필터링 (씨앗, 성장중, 상록수)
- WikiLink 연결
- 다크/라이트 모드 자동 지원
- 반응형 디자인

## 생성 정보

- 생성일: ${new Date().toISOString().split("T")[0]}
- 생성 도구: 복리 성장 시스템 (Compound Growth System)
${config.author ? `- 저자: ${config.author}` : ""}

---

Powered by [복리 성장 시스템](https://github.com/compound-growth)
`
}
