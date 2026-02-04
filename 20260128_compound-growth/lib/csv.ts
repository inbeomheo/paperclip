import Papa from "papaparse";
import type { Concept } from "@/types";

/**
 * 개념 배열을 CSV 문자열로 변환
 */
export function conceptsToCSV(concepts: Concept[]): string {
  const data = concepts.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description || "",
    definitionL5: c.definitionL5 || "",
    type: c.type,
    status: c.status,
    domain: c.domain || "",
    createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : c.updatedAt,
  }));

  return Papa.unparse(data, {
    header: true,
    quotes: true,
  });
}

/**
 * CSV 문자열을 개념 배열로 파싱
 */
export function parseCSVToConcepts(
  csvContent: string
): { concepts: Partial<Concept>[]; errors: string[] } {
  const errors: string[] = [];

  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (result.errors.length > 0) {
    errors.push(...result.errors.map((e) => `Row ${e.row}: ${e.message}`));
  }

  const concepts: Partial<Concept>[] = [];

  for (let i = 0; i < result.data.length; i++) {
    const row = result.data[i] as Record<string, string>;

    // 필수 필드 검증
    if (!row.title || row.title.trim() === "") {
      errors.push(`Row ${i + 2}: title 필드가 필요합니다`);
      continue;
    }

    concepts.push({
      title: row.title.trim(),
      description: row.description?.trim() || undefined,
      definitionL5: row.definitionL5?.trim() || undefined,
      type: row.type?.trim() || "concept",
      status: (row.status?.trim() as Concept["status"]) || "seedling",
      domain: row.domain?.trim() || undefined,
    });
  }

  return { concepts, errors };
}

/**
 * CSV 파일 다운로드
 */
export function downloadCSV(content: string, filename: string): void {
  const BOM = "\uFEFF"; // UTF-8 BOM for Excel compatibility
  const blob = new Blob([BOM + content], { type: "text/csv;charset=utf-8" });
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
 * CSV 템플릿 생성
 */
export function generateCSVTemplate(): string {
  const template = [
    {
      title: "예시 개념",
      description: "개념에 대한 설명을 여기에 입력하세요",
      definitionL5: "5살도 이해할 수 있는 간단한 설명",
      type: "concept",
      status: "seedling",
      domain: "개발",
    },
  ];

  return Papa.unparse(template, {
    header: true,
    quotes: true,
  });
}
