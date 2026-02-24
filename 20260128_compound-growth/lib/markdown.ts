// 마크다운 유틸리티 함수들

/**
 * 마크다운 단축키 삽입 헬퍼
 */
export interface InsertResult {
  newValue: string;
  newCursorStart: number;
  newCursorEnd: number;
}

export function insertMarkdown(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  type: 'bold' | 'italic' | 'code' | 'link' | 'heading' | 'list' | 'checklist' | 'quote' | 'codeblock' | 'table'
): InsertResult {
  const before = text.slice(0, selectionStart);
  const selected = text.slice(selectionStart, selectionEnd);
  const after = text.slice(selectionEnd);

  let insert: string;
  let cursorOffset: number;

  switch (type) {
    case 'bold':
      insert = `**${selected || '굵은 텍스트'}**`;
      cursorOffset = selected ? insert.length : 2;
      break;
    case 'italic':
      insert = `*${selected || '기울임 텍스트'}*`;
      cursorOffset = selected ? insert.length : 1;
      break;
    case 'code':
      insert = `\`${selected || '코드'}\``;
      cursorOffset = selected ? insert.length : 1;
      break;
    case 'link':
      insert = `[${selected || '링크 텍스트'}](url)`;
      cursorOffset = selected ? insert.length - 5 : 1;
      break;
    case 'heading':
      insert = `## ${selected || '제목'}`;
      cursorOffset = selected ? insert.length : 3;
      break;
    case 'list':
      insert = `- ${selected || '목록 항목'}`;
      cursorOffset = selected ? insert.length : 2;
      break;
    case 'checklist':
      insert = `- [ ] ${selected || '할 일'}`;
      cursorOffset = selected ? insert.length : 6;
      break;
    case 'quote':
      insert = `> ${selected || '인용'}`;
      cursorOffset = selected ? insert.length : 2;
      break;
    case 'codeblock':
      insert = `\`\`\`\n${selected || '코드 블록'}\n\`\`\``;
      cursorOffset = selected ? insert.length : 4;
      break;
    case 'table':
      insert = `| 헤더1 | 헤더2 | 헤더3 |
|-------|-------|-------|
| 셀1   | 셀2   | 셀3   |
| 셀4   | 셀5   | 셀6   |`;
      cursorOffset = 2;
      break;
    default:
      insert = selected;
      cursorOffset = 0;
  }

  const newValue = before + insert + after;
  const newCursorPos = selectionStart + (selected ? insert.length : cursorOffset);

  return {
    newValue,
    newCursorStart: selected ? selectionStart : newCursorPos,
    newCursorEnd: selected ? selectionStart + insert.length : newCursorPos,
  };
}

/**
 * 체크리스트 토글
 */
export function toggleChecklistItem(text: string, lineIndex: number): string {
  const lines = text.split('\n');
  const line = lines[lineIndex];

  if (!line) return text;

  if (line.match(/^(\s*)-\s*\[\s*\]/)) {
    // 빈 체크박스 -> 체크됨
    lines[lineIndex] = line.replace(/^(\s*)-\s*\[\s*\]/, '$1- [x]');
  } else if (line.match(/^(\s*)-\s*\[x\]/i)) {
    // 체크됨 -> 빈 체크박스
    lines[lineIndex] = line.replace(/^(\s*)-\s*\[x\]/i, '$1- [ ]');
  }

  return lines.join('\n');
}

/**
 * 현재 커서가 위치한 라인 인덱스
 */
export function getLineIndex(text: string, cursorPos: number): number {
  return text.slice(0, cursorPos).split('\n').length - 1;
}
