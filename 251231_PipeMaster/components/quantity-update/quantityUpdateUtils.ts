/**
 * 전체 물량 업데이트 — 엑셀 파싱 및 매칭 유틸리티
 *
 * 엑셀 파일에서 자재명/규격/수량을 추출하고,
 * 기존 자재 목록과 비교하여 변경/추가/삭제 diff를 생성한다.
 */

import type { Material } from '@/types/material';
import { MaterialCategory } from '@/types/common';

// ─── 타입 정의 ───────────────────────────────────────────────

export type DiffType = 'changed' | 'added' | 'removed';

export interface DiffRow {
  id: string;
  diffType: DiffType;
  name: string;
  spec: string;
  newQty: number;
  oldQty: number;
  materialId?: string;
  checked: boolean;
  category?: MaterialCategory;
  unit?: string;
}

export interface ColumnMapping {
  name: number;
  spec: number;
  qty: number;
}

interface DetectColumnsResult {
  headerRowIndex: number;
  mapping: ColumnMapping;
}

// ─── 내부 상수 ───────────────────────────────────────────────

const NAME_KEYWORDS = ['자재명', '품명', '명칭', '자재', 'name'];
const SPEC_KEYWORDS = ['규격', '사이즈', 'spec', 'size'];
const QTY_KEYWORDS = ['수량', '물량', '전체물량', '계약물량', 'qty', 'quantity'];

// ─── 내부 헬퍼 ───────────────────────────────────────────────

/** 매칭 키 생성: 이름 + 규격을 소문자·공백제거로 정규화 */
function makeMatchKey(name: string, spec: string): string {
  return `${name.trim().toLowerCase().replace(/\s+/g, '')}|${spec.trim().toLowerCase().replace(/\s+/g, '')}`;
}

/** 셀 값을 문자열로 변환 */
function cellToString(cell: unknown): string {
  if (cell == null) return '';
  return String(cell).trim();
}

/** 셀 값이 키워드 목록 중 하나와 일치하는지 확인 */
function matchesKeyword(cell: string, keywords: string[]): boolean {
  const normalized = cell.trim().toLowerCase().replace(/\s+/g, '');
  return keywords.some((kw) => normalized === kw.toLowerCase().replace(/\s+/g, ''));
}

/** 안전한 수량 파싱: 음수 → 0, 소수 → 반올림 */
function safeQty(value: unknown): number {
  const num = Number(value);
  if (isNaN(num)) return 0;
  return Math.max(0, Math.round(num));
}

// ─── 공개 함수 ───────────────────────────────────────────────

/**
 * 엑셀 데이터에서 헤더 행과 컬럼 매핑을 자동 탐지한다.
 *
 * 1~5행(인덱스 0~4)을 순회하며 키워드 매칭:
 * - 자재명 컬럼 필수
 * - 전체 2개 이상 매칭 필요
 *
 * @param rows 엑셀에서 읽은 2차원 문자열 배열
 * @returns 탐지 결과 또는 null (실패 시)
 */
export function detectColumns(rows: string[][]): DetectColumnsResult | null {
  const scanLimit = Math.min(rows.length, 5);

  for (let rowIdx = 0; rowIdx < scanLimit; rowIdx++) {
    const row = rows[rowIdx];
    if (!row) continue;

    let nameIdx = -1;
    let specIdx = -1;
    let qtyIdx = -1;

    for (let colIdx = 0; colIdx < row.length; colIdx++) {
      const cell = cellToString(row[colIdx]);
      if (!cell) continue;

      if (nameIdx === -1 && matchesKeyword(cell, NAME_KEYWORDS)) {
        nameIdx = colIdx;
      } else if (specIdx === -1 && matchesKeyword(cell, SPEC_KEYWORDS)) {
        specIdx = colIdx;
      } else if (qtyIdx === -1 && matchesKeyword(cell, QTY_KEYWORDS)) {
        qtyIdx = colIdx;
      }
    }

    // 자재명 필수 + 2개 이상 매칭
    const matchCount = [nameIdx, specIdx, qtyIdx].filter((i) => i !== -1).length;
    if (nameIdx !== -1 && matchCount >= 2) {
      return {
        headerRowIndex: rowIdx,
        mapping: {
          name: nameIdx,
          spec: specIdx,
          qty: qtyIdx,
        },
      };
    }
  }

  return null;
}

/**
 * 전체 물량 업데이트용 엑셀 템플릿(.xlsx)을 생성하여 다운로드한다.
 * 헤더: 자재명, 규격, 수량 (detectColumns가 인식하는 키워드)
 */
export async function downloadQuantityTemplate(): Promise<void> {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('물량');

  sheet.columns = [
    { header: '자재명', key: 'name', width: 25 },
    { header: '규격', key: 'spec', width: 15 },
    { header: '수량', key: 'qty', width: 12 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2EFDA' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  sheet.addRow({ name: 'PVC 파이프', spec: '100A', qty: 150 });
  sheet.addRow({ name: '90도 엘보', spec: '50A', qty: 80 });
  sheet.addRow({ name: '볼 밸브(나사)', spec: '15A', qty: 200 });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = '물량_업데이트_템플릿.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

/**
 * 엑셀 데이터 행과 기존 자재 목록을 비교하여 diff를 생성한다.
 *
 * - 매칭 기준: name.trim() + spec.trim() 공백 제거 소문자 비교
 * - changed: 매칭 성공 + 수량 다름
 * - added: 엑셀에만 존재
 * - removed: 기존 자재에만 존재 (maxStockLevel > 0, deletedAt 없음)
 *
 * @param dataRows 헤더 이후 데이터 행 (2차원 문자열 배열)
 * @param mapping 컬럼 매핑 정보
 * @param materials 기존 자재 목록
 * @returns DiffRow 배열
 */
export function buildDiff(
  dataRows: string[][],
  mapping: ColumnMapping,
  materials: Material[],
): DiffRow[] {
  const diff: DiffRow[] = [];

  // 기존 자재를 매칭 키 → Material 맵으로 변환
  const materialMap = new Map<string, Material>();
  for (const mat of materials) {
    if (mat.deletedAt) continue;
    const key = makeMatchKey(mat.name, mat.spec);
    materialMap.set(key, mat);
  }

  // 엑셀에서 매칭된 기존 자재 ID를 추적
  const matchedIds = new Set<string>();

  // 엑셀 데이터 행 순회
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row) continue;

    const name = cellToString(row[mapping.name]);
    if (!name) continue; // 이름 없는 행 무시

    const spec = mapping.spec !== -1 ? cellToString(row[mapping.spec]) : '';
    const newQty = mapping.qty !== -1 ? safeQty(row[mapping.qty]) : 0;

    const key = makeMatchKey(name, spec);
    const existing = materialMap.get(key);

    if (existing) {
      matchedIds.add(existing.id);
      const oldQty = existing.maxStockLevel;

      if (newQty !== oldQty) {
        diff.push({
          id: `changed-${existing.id}`,
          diffType: 'changed',
          name: existing.name,
          spec: existing.spec,
          newQty,
          oldQty,
          materialId: existing.id,
          checked: true,
        });
      }
      // 수량 동일 → diff에 포함하지 않음
    } else {
      diff.push({
        id: `added-${i}`,
        diffType: 'added',
        name,
        spec,
        newQty,
        oldQty: 0,
        checked: true,
        category: MaterialCategory.OTHER,
        unit: 'EA',
      });
    }
  }

  // 기존 자재 중 엑셀에 없는 것 → removed
  for (const mat of materials) {
    if (mat.deletedAt) continue;
    if (mat.maxStockLevel <= 0) continue;
    if (matchedIds.has(mat.id)) continue;

    diff.push({
      id: `removed-${mat.id}`,
      diffType: 'removed',
      name: mat.name,
      spec: mat.spec,
      newQty: 0,
      oldQty: mat.maxStockLevel,
      materialId: mat.id,
      checked: true,
    });
  }

  return diff;
}
