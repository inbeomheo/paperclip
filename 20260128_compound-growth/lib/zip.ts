import JSZip from "jszip";
import type { Concept, Relation } from "@/types";
import { conceptsToMarkdownFiles, exportToJson } from "./export";
import { conceptsToCSV } from "./csv";

/**
 * 개념들을 ZIP 파일로 압축하여 다운로드
 */
export async function downloadConceptsAsZip(
  concepts: Concept[],
  relations: Relation[],
  includeJson: boolean = true,
  includeCsv: boolean = true
): Promise<void> {
  const zip = new JSZip();

  // 마크다운 파일들을 concepts 폴더에 추가
  const mdFolder = zip.folder("concepts");
  if (mdFolder) {
    const mdFiles = conceptsToMarkdownFiles(concepts, relations);
    for (const file of mdFiles) {
      // 파일명에서 특수문자 제거
      const safeFilename = file.filename.replace(/[<>:"/\\|?*]/g, "_");
      mdFolder.file(safeFilename, file.content);
    }
  }

  // JSON 백업 추가
  if (includeJson) {
    const jsonContent = exportToJson(concepts, relations);
    zip.file("backup.json", jsonContent);
  }

  // CSV 추가
  if (includeCsv) {
    const csvContent = conceptsToCSV(concepts);
    zip.file("concepts.csv", "\uFEFF" + csvContent); // UTF-8 BOM
  }

  // README 추가
  const readme = generateReadme(concepts.length, relations.length);
  zip.file("README.md", readme);

  // ZIP 생성 및 다운로드
  const blob = await zip.generateAsync({ type: "blob" });
  const timestamp = new Date().toISOString().split("T")[0];
  const filename = `compound-growth-export-${timestamp}.zip`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * README 파일 생성
 */
function generateReadme(conceptCount: number, relationCount: number): string {
  const timestamp = new Date().toISOString();
  return `# 복리 성장 내보내기

## 내보낸 날짜
${timestamp}

## 통계
- 개념: ${conceptCount}개
- 관계: ${relationCount}개

## 파일 구조
- \`concepts/\`: 개념별 마크다운 파일 (Obsidian 호환)
- \`backup.json\`: 전체 데이터 백업 (복원용)
- \`concepts.csv\`: CSV 형식 (엑셀 호환)

## 가져오기 방법

### Obsidian으로 가져오기
1. \`concepts/\` 폴더의 .md 파일들을 Obsidian vault에 복사

### 복원하기
1. 복리 성장 앱의 설정 > 가져오기
2. \`backup.json\` 파일 선택

### CSV로 편집
1. \`concepts.csv\`를 Excel이나 Google Sheets에서 열기
2. 편집 후 앱에서 CSV 가져오기
`;
}

/**
 * JSON 파일을 파싱하여 개념과 관계 추출
 */
export function parseJsonBackup(content: string): {
  concepts: Partial<Concept>[];
  relations: Partial<Relation>[];
  errors: string[];
} {
  const errors: string[] = [];

  try {
    const data = JSON.parse(content);

    if (!data.version) {
      errors.push("버전 정보가 없습니다. 올바른 백업 파일인지 확인하세요.");
    }

    const concepts: Partial<Concept>[] = (data.concepts || []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (c: any) => ({
        title: c.title,
        description: c.description,
        definitionL5: c.definitionL5,
        type: c.type || "concept",
        status: c.status || "seedling",
        domain: c.domain,
      })
    );

    const relations: Partial<Relation>[] = (data.relations || []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (r: any) => ({
        relationType: r.relationType,
        description: r.description,
        // fromId, toId는 import 시 제목 기반으로 매핑 필요
        _fromTitle: r.fromTitle || r._fromTitle,
        _toTitle: r.toTitle || r._toTitle,
      })
    );

    return { concepts, relations, errors };
  } catch (e) {
    errors.push(`JSON 파싱 오류: ${e instanceof Error ? e.message : "알 수 없는 오류"}`);
    return { concepts: [], relations: [], errors };
  }
}
