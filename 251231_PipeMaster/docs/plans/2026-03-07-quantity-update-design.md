# 전체 물량 업데이트 — 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 엑셀 파일 업로드로 전체 자재의 물량(maxStockLevel)을 일괄 업데이트하는 전용 모달 구현

**Architecture:** QuantityUpdateModal 단일 컴포넌트. 엑셀 파싱 → 자재명+규격 매칭 → 변경/추가/삭제 diff 미리보기 → 체크박스 선택 후 일괄 적용. 기존 `updateMaterial`, `addMaterial` API 재활용.

**Tech Stack:** React 19, TypeScript, ExcelJS (동적 import), Tailwind CSS

---

### Task 1: 엑셀 파싱 + 매칭 로직 (순수 함수)

**Files:**
- Create: `components/quantity-update/quantityUpdateUtils.ts`

**Step 1: 타입 정의 + 매칭 함수 작성**

```typescript
// components/quantity-update/quantityUpdateUtils.ts
import { Material, MaterialCategory } from '../../types';

// --- 타입 ---

export type DiffType = 'changed' | 'added' | 'removed';

export interface DiffRow {
  id: string;           // 렌더링 key
  diffType: DiffType;
  name: string;
  spec: string;
  newQty: number;
  oldQty: number;       // added=0, removed=기존값
  materialId?: string;  // 기존 자재 ID (changed/removed)
  checked: boolean;
  // 신규 자재 옵션
  category?: MaterialCategory;
  unit?: string;
}

export interface ColumnMapping {
  name: number;   // 자재명 컬럼 인덱스
  spec: number;   // 규격 컬럼 인덱스
  qty: number;    // 수량 컬럼 인덱스
}

// --- 컬럼 자동 감지 ---

const NAME_KEYWORDS = ['자재명', '품명', '명칭', '자재', 'name'];
const SPEC_KEYWORDS = ['규격', '사이즈', 'spec', 'size'];
const QTY_KEYWORDS = ['수량', '물량', '전체물량', '계약물량', 'qty', 'quantity'];

function matchKeywords(cell: string, keywords: string[]): boolean {
  const lower = cell.toLowerCase().trim();
  return keywords.some(kw => lower.includes(kw.toLowerCase()));
}

/**
 * 헤더 행 자동 탐색 (1~5행)
 * 키워드 2개 이상 매칭되면 해당 행을 헤더로 판정
 * @returns { headerRowIndex, mapping } 또는 null (감지 실패)
 */
export function detectColumns(
  rows: string[][]
): { headerRowIndex: number; mapping: ColumnMapping } | null {
  const searchLimit = Math.min(rows.length, 5);

  for (let i = 0; i < searchLimit; i++) {
    const row = rows[i];
    let nameIdx = -1, specIdx = -1, qtyIdx = -1;

    row.forEach((cell, colIdx) => {
      if (nameIdx === -1 && matchKeywords(cell, NAME_KEYWORDS)) nameIdx = colIdx;
      if (specIdx === -1 && matchKeywords(cell, SPEC_KEYWORDS)) specIdx = colIdx;
      if (qtyIdx === -1 && matchKeywords(cell, QTY_KEYWORDS)) qtyIdx = colIdx;
    });

    const matchCount = [nameIdx, specIdx, qtyIdx].filter(v => v !== -1).length;
    if (matchCount >= 2 && nameIdx !== -1) {
      return {
        headerRowIndex: i,
        mapping: { name: nameIdx, spec: Math.max(specIdx, 0), qty: Math.max(qtyIdx, 0) }
      };
    }
  }
  return null;
}

// --- 매칭 & Diff 생성 ---

function normalize(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase();
}

/**
 * 엑셀 데이터와 기존 자재를 비교하여 diff 목록 생성
 */
export function buildDiff(
  dataRows: string[][],
  mapping: ColumnMapping,
  materials: Material[]
): DiffRow[] {
  const diff: DiffRow[] = [];
  const matchedIds = new Set<string>();

  // 1) 엑셀 행 순회 → 변경 or 추가
  dataRows.forEach((row, idx) => {
    const name = (row[mapping.name] || '').trim();
    const spec = (row[mapping.spec] || '').trim();
    const qty = Math.max(0, Math.round(Number(row[mapping.qty]) || 0));

    if (!name) return; // 이름 없는 행 무시

    const match = materials.find(
      m => normalize(m.name) === normalize(name) && normalize(m.spec) === normalize(spec)
    );

    if (match) {
      matchedIds.add(match.id);
      if (match.maxStockLevel !== qty) {
        diff.push({
          id: `chg-${match.id}`,
          diffType: 'changed',
          name: match.name,
          spec: match.spec,
          oldQty: match.maxStockLevel,
          newQty: qty,
          materialId: match.id,
          checked: true,
        });
      }
      // 동일하면 diff에 포함하지 않음
    } else {
      diff.push({
        id: `add-${idx}`,
        diffType: 'added',
        name,
        spec,
        oldQty: 0,
        newQty: qty,
        checked: true,
        category: MaterialCategory.OTHER,
        unit: 'ea',
      });
    }
  });

  // 2) 기존 자재 중 엑셀에 없는 것 → 삭제 후보
  materials.forEach(m => {
    if (!matchedIds.has(m.id) && m.maxStockLevel > 0 && !m.deletedAt) {
      diff.push({
        id: `del-${m.id}`,
        diffType: 'removed',
        name: m.name,
        spec: m.spec,
        oldQty: m.maxStockLevel,
        newQty: 0,
        materialId: m.id,
        checked: true,
      });
    }
  });

  return diff;
}
```

**Step 2: 빌드 확인**

Run: `npm run build`
Expected: 성공 (새 파일이므로 아직 import하는 곳 없음)

**Step 3: Commit**

```bash
git add components/quantity-update/quantityUpdateUtils.ts
git commit -m "feat: 전체 물량 업데이트 — 엑셀 파싱/매칭 유틸 추가"
```

---

### Task 2: QuantityUpdateModal 컴포넌트

**Files:**
- Create: `components/quantity-update/QuantityUpdateModal.tsx`

**Step 1: 모달 컴포넌트 작성**

엑셀 업로드 → 파싱 → diff 미리보기 → 적용의 3-step UI.

```typescript
// components/quantity-update/QuantityUpdateModal.tsx
import React, { useState, useRef, useMemo, useCallback } from 'react';
import { Material, MaterialCategory } from '../../types';
import { X, Upload, FileSpreadsheet, Check, AlertTriangle, ChevronDown, RefreshCw, ArrowRight } from 'lucide-react';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { showToast } from '../../utils/toast';
import { DiffRow, DiffType, ColumnMapping, detectColumns, buildDiff } from './quantityUpdateUtils';

interface QuantityUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  onUpdateMaterial: (id: string, updates: Partial<Material>) => Promise<void>;
  onAddMaterial: (material: Omit<Material, 'id'>) => Promise<void>;
}

type Step = 'upload' | 'preview';
type PreviewTab = 'changed' | 'added' | 'removed';

const TAB_CONFIG: { key: PreviewTab; label: string; color: string; bgColor: string }[] = [
  { key: 'changed', label: '변경', color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  { key: 'added', label: '추가', color: 'text-emerald-600 dark:text-emerald-400', bgColor: 'bg-emerald-100 dark:bg-emerald-900/30' },
  { key: 'removed', label: '삭제', color: 'text-red-600 dark:text-red-400', bgColor: 'bg-red-100 dark:bg-red-900/30' },
];

const QuantityUpdateModal: React.FC<QuantityUpdateModalProps> = ({
  isOpen, onClose, materials, onUpdateMaterial, onAddMaterial
}) => {
  const [step, setStep] = useState<Step>('upload');
  const [diff, setDiff] = useState<DiffRow[]>([]);
  const [activeTab, setActiveTab] = useState<PreviewTab>('changed');
  const [isApplying, setIsApplying] = useState(false);
  const [fileName, setFileName] = useState('');
  const [allColumns, setAllColumns] = useState<string[]>([]);
  const [manualMapping, setManualMapping] = useState<ColumnMapping | null>(null);
  const [showManualMapping, setShowManualMapping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEscapeKey(isOpen, onClose);

  // Diff 통계
  const counts = useMemo(() => ({
    changed: diff.filter(r => r.diffType === 'changed').length,
    added: diff.filter(r => r.diffType === 'added').length,
    removed: diff.filter(r => r.diffType === 'removed').length,
  }), [diff]);

  const checkedCounts = useMemo(() => ({
    changed: diff.filter(r => r.diffType === 'changed' && r.checked).length,
    added: diff.filter(r => r.diffType === 'added' && r.checked).length,
    removed: diff.filter(r => r.diffType === 'removed' && r.checked).length,
  }), [diff]);

  const filteredRows = useMemo(
    () => diff.filter(r => r.diffType === activeTab),
    [diff, activeTab]
  );

  // 엑셀 파싱
  const parseExcel = useCallback(async (file: File) => {
    const ExcelJS = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const buffer = await file.arrayBuffer();
    await workbook.xlsx.load(buffer);

    const worksheet = workbook.worksheets[0];
    const rows: string[][] = [];
    worksheet.eachRow((row) => {
      const vals = (row.values as (string | number | null)[]).slice(1);
      rows.push(vals.map(c => c?.toString() || ''));
    });
    return rows;
  }, []);

  // 파일 처리
  const handleFile = useCallback(async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'xlsx' && ext !== 'xls') {
      showToast.error('Excel 파일(.xlsx)만 지원합니다.');
      return;
    }

    try {
      setFileName(file.name);
      const rows = await parseExcel(file);
      if (rows.length === 0) {
        showToast.error('빈 파일입니다.');
        return;
      }

      // 모든 컬럼명 저장 (수동 매핑용)
      setAllColumns(rows[0]);

      const detected = detectColumns(rows);
      if (!detected) {
        setShowManualMapping(true);
        showToast.warning('컬럼을 자동으로 감지하지 못했습니다. 수동으로 지정해주세요.');
        return;
      }

      const dataRows = rows.slice(detected.headerRowIndex + 1);
      const result = buildDiff(dataRows, detected.mapping, materials);
      setDiff(result);
      setStep('preview');

      // 첫 탭 자동 선택 (데이터 있는 탭)
      if (result.some(r => r.diffType === 'changed')) setActiveTab('changed');
      else if (result.some(r => r.diffType === 'added')) setActiveTab('added');
      else if (result.some(r => r.diffType === 'removed')) setActiveTab('removed');

      if (result.length === 0) showToast.success('변경사항이 없습니다.');
    } catch (err) {
      console.error('Excel 파싱 오류:', err);
      showToast.error('Excel 파일 파싱 중 오류가 발생했습니다.');
    }
  }, [materials, parseExcel]);

  // 수동 매핑 적용
  const applyManualMapping = useCallback(async (file: File, mapping: ColumnMapping) => {
    try {
      const rows = await parseExcel(file);
      // 첫 번째 행을 헤더로 간주
      const dataRows = rows.slice(1);
      const result = buildDiff(dataRows, mapping, materials);
      setDiff(result);
      setStep('preview');
      setShowManualMapping(false);
    } catch (err) {
      showToast.error('파싱 오류');
    }
  }, [materials, parseExcel]);

  // 체크박스 토글
  const toggleRow = useCallback((id: string) => {
    setDiff(prev => prev.map(r => r.id === id ? { ...r, checked: !r.checked } : r));
  }, []);

  const toggleAll = useCallback((type: DiffType, checked: boolean) => {
    setDiff(prev => prev.map(r => r.diffType === type ? { ...r, checked } : r));
  }, []);

  // 신규 자재 카테고리/단위 변경
  const updateAddedRow = useCallback((id: string, field: 'category' | 'unit', value: string) => {
    setDiff(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  }, []);

  // 적용
  const handleApply = useCallback(async () => {
    const checkedRows = diff.filter(r => r.checked);
    if (checkedRows.length === 0) {
      showToast.warning('적용할 항목을 선택해주세요.');
      return;
    }

    setIsApplying(true);
    try {
      // 1) 변경
      const changed = checkedRows.filter(r => r.diffType === 'changed' && r.materialId);
      for (const row of changed) {
        await onUpdateMaterial(row.materialId!, { maxStockLevel: row.newQty });
      }

      // 2) 추가
      const added = checkedRows.filter(r => r.diffType === 'added');
      for (const row of added) {
        await onAddMaterial({
          name: row.name,
          spec: row.spec,
          category: row.category || MaterialCategory.OTHER,
          unit: row.unit || 'ea',
          quantity: 0,
          minStockLevel: 0,
          maxStockLevel: row.newQty,
        });
      }

      // 3) 삭제 (maxStockLevel = 0)
      const removed = checkedRows.filter(r => r.diffType === 'removed' && r.materialId);
      for (const row of removed) {
        await onUpdateMaterial(row.materialId!, { maxStockLevel: 0 });
      }

      showToast.success(`변경 ${changed.length}건, 추가 ${added.length}건, 삭제 ${removed.length}건 적용 완료`);
      onClose();
    } catch (err) {
      console.error('적용 오류:', err);
      showToast.error('적용 중 오류가 발생했습니다.');
    } finally {
      setIsApplying(false);
    }
  }, [diff, onUpdateMaterial, onAddMaterial, onClose]);

  // 리셋
  const handleReset = useCallback(() => {
    setStep('upload');
    setDiff([]);
    setFileName('');
    setShowManualMapping(false);
    setManualMapping(null);
  }, []);

  // 드래그앤드롭
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  if (!isOpen) return null;

  const totalChecked = checkedCounts.changed + checkedCounts.added + checkedCounts.removed;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
         onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              전체 물량 업데이트
            </h2>
            {fileName && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{fileName}</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-6">
          {step === 'upload' && (
            <div
              className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-12 text-center
                         hover:border-blue-400 dark:hover:border-blue-500 transition-colors cursor-pointer"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileSpreadsheet size={48} className="mx-auto text-slate-400 mb-4" />
              <p className="text-lg font-medium text-slate-700 dark:text-slate-200 mb-2">
                Excel 파일을 드래그하거나 클릭하여 선택
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                자재명, 규격, 수량 컬럼이 포함된 .xlsx 파일
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
            </div>
          )}

          {step === 'preview' && (
            <>
              {/* 탭 */}
              <div className="flex gap-2 mb-4">
                {TAB_CONFIG.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                      ${activeTab === tab.key
                        ? `${tab.bgColor} ${tab.color}`
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                  >
                    {tab.label} ({counts[tab.key]})
                  </button>
                ))}
              </div>

              {/* 전체 선택 */}
              <div className="flex items-center gap-2 mb-3">
                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filteredRows.length > 0 && filteredRows.every(r => r.checked)}
                    onChange={(e) => toggleAll(activeTab, e.target.checked)}
                    className="rounded"
                  />
                  전체 선택 ({checkedCounts[activeTab]}/{counts[activeTab]})
                </label>
                <button onClick={handleReset} className="ml-auto text-sm text-slate-500 hover:text-blue-600 flex items-center gap-1">
                  <RefreshCw size={14} /> 다시 업로드
                </button>
              </div>

              {/* 테이블 */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="w-10 p-3"></th>
                      <th className="text-left p-3 font-medium text-slate-600 dark:text-slate-300">자재명</th>
                      <th className="text-left p-3 font-medium text-slate-600 dark:text-slate-300">규격</th>
                      {activeTab === 'changed' && (
                        <>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">기존</th>
                          <th className="text-center p-3 w-8"></th>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">변경</th>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">차이</th>
                        </>
                      )}
                      {activeTab === 'added' && (
                        <>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">수량</th>
                          <th className="text-left p-3 font-medium text-slate-600 dark:text-slate-300">카테고리</th>
                          <th className="text-left p-3 font-medium text-slate-600 dark:text-slate-300">단위</th>
                        </>
                      )}
                      {activeTab === 'removed' && (
                        <>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">기존 물량</th>
                          <th className="text-center p-3 w-8"></th>
                          <th className="text-right p-3 font-medium text-slate-600 dark:text-slate-300">변경 후</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {filteredRows.length === 0 ? (
                      <tr><td colSpan={7} className="p-8 text-center text-slate-400">해당 항목 없음</td></tr>
                    ) : filteredRows.map(row => (
                      <tr key={row.id} className={`${row.checked ? '' : 'opacity-50'} hover:bg-slate-50 dark:hover:bg-slate-800/50`}>
                        <td className="p-3 text-center">
                          <input type="checkbox" checked={row.checked} onChange={() => toggleRow(row.id)} className="rounded" />
                        </td>
                        <td className="p-3 text-slate-800 dark:text-slate-200">{row.name}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-400">{row.spec}</td>

                        {activeTab === 'changed' && (
                          <>
                            <td className="p-3 text-right text-slate-500">{row.oldQty.toLocaleString()}</td>
                            <td className="p-3 text-center"><ArrowRight size={14} className="mx-auto text-slate-400" /></td>
                            <td className="p-3 text-right font-medium text-blue-600 dark:text-blue-400">{row.newQty.toLocaleString()}</td>
                            <td className={`p-3 text-right font-medium ${row.newQty - row.oldQty > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {row.newQty - row.oldQty > 0 ? '+' : ''}{(row.newQty - row.oldQty).toLocaleString()}
                            </td>
                          </>
                        )}
                        {activeTab === 'added' && (
                          <>
                            <td className="p-3 text-right font-medium text-emerald-600">{row.newQty.toLocaleString()}</td>
                            <td className="p-3">
                              <select
                                value={row.category}
                                onChange={(e) => updateAddedRow(row.id, 'category', e.target.value)}
                                className="text-xs border rounded px-2 py-1 dark:bg-slate-700 dark:border-slate-600"
                              >
                                {Object.values(MaterialCategory).map(c => (
                                  <option key={c} value={c}>{c}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-3">
                              <input
                                value={row.unit}
                                onChange={(e) => updateAddedRow(row.id, 'unit', e.target.value)}
                                className="text-xs border rounded px-2 py-1 w-16 dark:bg-slate-700 dark:border-slate-600"
                              />
                            </td>
                          </>
                        )}
                        {activeTab === 'removed' && (
                          <>
                            <td className="p-3 text-right text-slate-500">{row.oldQty.toLocaleString()}</td>
                            <td className="p-3 text-center"><ArrowRight size={14} className="mx-auto text-slate-400" /></td>
                            <td className="p-3 text-right font-medium text-red-600">0</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {step === 'preview' && (
          <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              선택: 변경 {checkedCounts.changed} / 추가 {checkedCounts.added} / 삭제 {checkedCounts.removed}
            </p>
            <button
              onClick={handleApply}
              disabled={isApplying || totalChecked === 0}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600
                         text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              {isApplying ? (
                <><RefreshCw size={16} className="animate-spin" /> 적용 중...</>
              ) : (
                <><Check size={16} /> {totalChecked}건 적용</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuantityUpdateModal;
```

**Step 2: 빌드 확인**

Run: `npm run build`
Expected: 성공

**Step 3: Commit**

```bash
git add components/quantity-update/
git commit -m "feat: 전체 물량 업데이트 모달 컴포넌트 추가"
```

---

### Task 3: InventoryList에 버튼 추가 + App.tsx 연결

**Files:**
- Modify: `components/InventoryList.tsx` — import + 버튼 + 모달 state
- Modify: `App.tsx` — `addMaterial` prop 전달

**Step 1: InventoryList에 모달 state + 버튼 추가**

`InventoryList.tsx` 수정:

1. Props에 `onAddMaterial` 추가:
```typescript
// InventoryListProps에 추가
onAddMaterial?: (material: Omit<Material, 'id'>) => Promise<void>;
```

2. Import 추가:
```typescript
import QuantityUpdateModal from './quantity-update/QuantityUpdateModal';
```

3. State 추가:
```typescript
const [isQuantityUpdateOpen, setIsQuantityUpdateOpen] = useState(false);
```

4. 툴바 영역에 버튼 추가 (기존 "자재 등록" 버튼 근처):
```tsx
<button
  onClick={() => setIsQuantityUpdateOpen(true)}
  className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300
             hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
>
  <RefreshCw size={16} />
  <span className="hidden md:inline">전체 물량 업데이트</span>
</button>
```

5. 모달 렌더링 (컴포넌트 return 마지막):
```tsx
<QuantityUpdateModal
  isOpen={isQuantityUpdateOpen}
  onClose={() => setIsQuantityUpdateOpen(false)}
  materials={materials}
  onUpdateMaterial={onUpdateMaterial!}
  onAddMaterial={onAddMaterial!}
/>
```

**Step 2: App.tsx에서 addMaterial prop 전달**

`App.tsx` InventoryList 렌더 부분에 추가:
```tsx
<InventoryList
  ...
  onAddMaterial={addMaterial}
/>
```

**Step 3: 빌드 확인**

Run: `npm run build`
Expected: 성공

**Step 4: 수동 테스트**

Run: `npm run dev`
- 자재 현황 탭 → 툴바에 "전체 물량 업데이트" 버튼 확인
- 클릭 → 모달 열림 확인
- 엑셀 업로드 → 미리보기 표시 확인
- 체크박스 선택/해제 → 적용 버튼 동작 확인

**Step 5: Commit**

```bash
git add components/InventoryList.tsx App.tsx
git commit -m "feat: 자재 현황에 전체 물량 업데이트 버튼 연결"
```
