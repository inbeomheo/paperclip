import type { Concept, Relation } from '@/types';

/**
 * 단일 개념을 Obsidian 호환 마크다운으로 변환
 */
export function conceptToMarkdown(
  concept: Concept,
  relations: Relation[],
  allConcepts: Concept[]
): string {
  const lines: string[] = [];

  // 제목
  lines.push(`# ${concept.title}`);
  lines.push('');

  // 메타데이터
  const metadata = [
    `**Type**: ${concept.type}`,
    `**Status**: ${concept.status}`,
  ];
  if (concept.domain) {
    metadata.push(`**Domain**: ${concept.domain}`);
  }
  lines.push(metadata.join(' | '));
  lines.push('');

  // 한 문장 정의 (L5)
  if (concept.definitionL5) {
    lines.push('## 한 문장 정의 (L5)');
    lines.push(concept.definitionL5);
    lines.push('');
  }

  // 설명
  if (concept.description) {
    lines.push('## 설명');
    lines.push(concept.description);
    lines.push('');
  }

  // 연결된 개념 (관계별로 그룹화)
  const outgoingRelations = relations.filter((r) => r.fromId === concept.id);
  const incomingRelations = relations.filter((r) => r.toId === concept.id);

  if (outgoingRelations.length > 0 || incomingRelations.length > 0) {
    lines.push('## 연결된 개념');

    // fromId -> toId 관계
    const relationsByType = new Map<string, string[]>();
    for (const rel of outgoingRelations) {
      const targetConcept = allConcepts.find((c) => c.id === rel.toId);
      if (targetConcept) {
        const wikilink = `[[${targetConcept.title}]]`;
        if (!relationsByType.has(rel.relationType)) {
          relationsByType.set(rel.relationType, []);
        }
        relationsByType.get(rel.relationType)!.push(wikilink);
      }
    }

    // toId <- fromId 관계 (역방향)
    for (const rel of incomingRelations) {
      const sourceConcept = allConcepts.find((c) => c.id === rel.fromId);
      if (sourceConcept) {
        const wikilink = `[[${sourceConcept.title}]]`;
        const reverseType = `${rel.relationType} (inverse)`;
        if (!relationsByType.has(reverseType)) {
          relationsByType.set(reverseType, []);
        }
        relationsByType.get(reverseType)!.push(wikilink);
      }
    }

    // 관계 타입별로 출력
    for (const [relationType, wikilinks] of relationsByType) {
      lines.push(`- **${relationType}**: ${wikilinks.join(', ')}`);
    }
    lines.push('');
  }

  // 타임스탬프
  lines.push('---');
  lines.push(`Created: ${concept.createdAt.toISOString()}`);
  lines.push(`Updated: ${concept.updatedAt.toISOString()}`);

  return lines.join('\n');
}

/**
 * 여러 개념을 마크다운 파일 배열로 변환 (ZIP 익스포트용)
 */
export function conceptsToMarkdownFiles(
  concepts: Concept[],
  relations: Relation[]
): { filename: string; content: string }[] {
  return concepts.map((concept) => ({
    filename: `${concept.title}.md`,
    content: conceptToMarkdown(concept, relations, concepts),
  }));
}

/**
 * 전체 데이터를 JSON 문자열로 변환 (백업용)
 */
export function exportToJson(
  concepts: Concept[],
  relations: Relation[]
): string {
  const data = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    concepts,
    relations,
  };

  return JSON.stringify(data, null, 2);
}

/**
 * 브라우저에서 마크다운 파일 다운로드
 */
export function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 브라우저에서 JSON 파일 다운로드
 */
export function downloadJson(data: object, filename: string): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
