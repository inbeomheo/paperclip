/**
 * 전체 물량 업데이트 모달
 *
 * 엑셀 파일을 업로드하면 기존 자재와 비교하여
 * 변경/추가/삭제 diff를 보여주고, 선택 적용한다.
 */

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  X,
  FileSpreadsheet,
  Check,
  RefreshCw,
  ArrowRight,
  Upload,
  Download,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import type { Material } from '@/types/material';
import { MaterialCategory } from '@/types/common';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { showToast } from '@/utils/toast';
import {
  detectColumns,
  buildDiff,
  downloadQuantityTemplate,
  type DiffRow,
  type DiffType,
} from './quantityUpdateUtils';

// ─── Props ─────────────────────────────────────────────────

interface QuantityUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  onUpdateMaterial: (id: string, updates: Partial<Material>) => Promise<void>;
  onAddMaterial: (material: Omit<Material, 'id'>) => Promise<void>;
}

// ─── 탭 정의 ───────────────────────────────────────────────

type TabKey = 'changed' | 'added' | 'removed';

interface TabDef {
  key: TabKey;
  label: string;
  color: string;          // Tailwind bg 색상 (선택 시)
  textColor: string;      // 선택 시 텍스트
  badgeBg: string;        // 뱃지 bg
  badgeText: string;      // 뱃지 text
}

const TABS: TabDef[] = [
  {
    key: 'changed',
    label: '변경',
    color: 'bg-blue-50 dark:bg-blue-500/20',
    textColor: 'text-blue-700 dark:text-blue-300',
    badgeBg: 'bg-blue-100 dark:bg-blue-500/30',
    badgeText: 'text-blue-700 dark:text-blue-300',
  },
  {
    key: 'added',
    label: '추가',
    color: 'bg-emerald-50 dark:bg-emerald-500/20',
    textColor: 'text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-500/30',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    key: 'removed',
    label: '삭제',
    color: 'bg-red-50 dark:bg-red-500/20',
    textColor: 'text-red-700 dark:text-red-300',
    badgeBg: 'bg-red-100 dark:bg-red-500/30',
    badgeText: 'text-red-700 dark:text-red-300',
  },
];

// ─── 헬퍼 ──────────────────────────────────────────────────

const ACCEPTED_EXTENSIONS = ['.xlsx', '.xls'];

function isAcceptedFile(filename: string): boolean {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return ACCEPTED_EXTENSIONS.includes(ext);
}

// ─── 컴포넌트 ──────────────────────────────────────────────

const QuantityUpdateModal: React.FC<QuantityUpdateModalProps> = ({
  isOpen,
  onClose,
  materials,
  onUpdateMaterial,
  onAddMaterial,
}) => {
  // ── 상태 ──
  const [step, setStep] = useState<'upload' | 'preview'>('upload');
  const [diff, setDiff] = useState<DiffRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('changed');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ESC로 닫기
  useEscapeKey(isOpen, onClose);

  // 모달 열림/닫힘 시 상태 리셋
  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen]);

  const resetState = useCallback(() => {
    setStep('upload');
    setDiff([]);
    setFileName('');
    setIsDragging(false);
    setIsParsing(false);
    setIsApplying(false);
    setActiveTab('changed');
  }, []);

  // ── 탭별 필터된 데이터 ──
  const grouped = useMemo(() => {
    const changed = diff.filter((r) => r.diffType === 'changed');
    const added = diff.filter((r) => r.diffType === 'added');
    const removed = diff.filter((r) => r.diffType === 'removed');
    return { changed, added, removed };
  }, [diff]);

  const currentRows = grouped[activeTab];

  // ── 선택 카운트 ──
  const checkedCounts = useMemo(() => {
    return {
      changed: grouped.changed.filter((r) => r.checked).length,
      added: grouped.added.filter((r) => r.checked).length,
      removed: grouped.removed.filter((r) => r.checked).length,
    };
  }, [grouped]);

  const totalChecked = checkedCounts.changed + checkedCounts.added + checkedCounts.removed;

  // ── 파일 처리 ──
  const processFile = useCallback(
    async (file: File) => {
      if (!isAcceptedFile(file.name)) {
        showToast.warning('엑셀 파일(.xlsx, .xls)만 업로드 가능합니다.');
        return;
      }

      setIsParsing(true);
      setFileName(file.name);

      try {
        const ExcelJS = await import('exceljs');
        const workbook = new ExcelJS.Workbook();
        const buffer = await file.arrayBuffer();
        await workbook.xlsx.load(buffer);

        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
          showToast.warning('시트를 찾을 수 없습니다.');
          setIsParsing(false);
          return;
        }

        // 2차원 배열로 변환
        const rows: string[][] = [];
        worksheet.eachRow((row) => {
          const vals = row.values as (string | number | null)[];
          rows.push(vals.slice(1).map((c) => (c != null ? String(c) : '')));
        });

        // 컬럼 탐지
        const detected = detectColumns(rows);
        if (!detected) {
          showToast.warning(
            '자재명/규격/수량 컬럼을 찾을 수 없습니다. 헤더에 "자재명", "규격", "수량" 키워드가 필요합니다.',
          );
          setIsParsing(false);
          return;
        }

        // 데이터 행 추출 (헤더 이후)
        const dataRows = rows.slice(detected.headerRowIndex + 1);
        const result = buildDiff(dataRows, detected.mapping, materials);

        if (result.length === 0) {
          showToast.warning('변경 사항이 없습니다. 엑셀 데이터와 기존 자재가 동일합니다.');
          setIsParsing(false);
          return;
        }

        setDiff(result);

        // 첫 번째로 데이터가 있는 탭 활성화
        if (result.some((r) => r.diffType === 'changed')) {
          setActiveTab('changed');
        } else if (result.some((r) => r.diffType === 'added')) {
          setActiveTab('added');
        } else {
          setActiveTab('removed');
        }

        setStep('preview');
      } catch (err) {
        console.error('엑셀 파싱 오류:', err);
        showToast.error('엑셀 파일을 읽는 중 오류가 발생했습니다.');
      } finally {
        setIsParsing(false);
      }
    },
    [materials],
  );

  // ── 드래그앤드롭 ──
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      // input 초기화 (같은 파일 재선택 허용)
      e.target.value = '';
    },
    [processFile],
  );

  // ── 체크박스 제어 ──
  const toggleRow = useCallback((id: string) => {
    setDiff((prev) =>
      prev.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)),
    );
  }, []);

  const toggleAllCurrentTab = useCallback(() => {
    const allChecked = currentRows.every((r) => r.checked);
    const idsInTab = new Set(currentRows.map((r) => r.id));
    setDiff((prev) =>
      prev.map((r) => (idsInTab.has(r.id) ? { ...r, checked: !allChecked } : r)),
    );
  }, [currentRows]);

  // ── 추가 행 필드 수정 ──
  const updateAddedRow = useCallback(
    (id: string, field: 'category' | 'unit', value: string) => {
      setDiff((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          if (field === 'category') return { ...r, category: value as MaterialCategory };
          return { ...r, unit: value };
        }),
      );
    },
    [],
  );

  // ── 적용 ──
  const handleApply = useCallback(async () => {
    setIsApplying(true);
    try {
      const checkedRows = diff.filter((r) => r.checked);

      for (const row of checkedRows) {
        if (row.diffType === 'changed' && row.materialId) {
          await onUpdateMaterial(row.materialId, { maxStockLevel: row.newQty });
        } else if (row.diffType === 'added') {
          await onAddMaterial({
            name: row.name,
            spec: row.spec,
            category: row.category ?? MaterialCategory.OTHER,
            unit: row.unit ?? 'EA',
            quantity: 0,
            minStockLevel: 0,
            maxStockLevel: row.newQty,
          });
        } else if (row.diffType === 'removed' && row.materialId) {
          await onUpdateMaterial(row.materialId, { maxStockLevel: 0 });
        }
      }

      showToast.success(`${checkedRows.length}건 적용 완료`);
      onClose();
    } catch (err) {
      console.error('물량 업데이트 오류:', err);
      showToast.error('적용 중 오류가 발생했습니다.');
    } finally {
      setIsApplying(false);
    }
  }, [diff, onUpdateMaterial, onAddMaterial, onClose]);

  // ── 렌더 ──
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col animate-scale-in">
        {/* ── 헤더 ── */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 rounded-t-2xl shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileSpreadsheet size={20} className="text-blue-600" />
            전체 물량 업데이트
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors"
          >
            <X size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* ── 콘텐츠 ── */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {step === 'upload' ? (
            <UploadStep
              isDragging={isDragging}
              isParsing={isParsing}
              fileInputRef={fileInputRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onFileChange={handleFileChange}
            />
          ) : (
            <PreviewStep
              grouped={grouped}
              currentRows={currentRows}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              fileName={fileName}
              toggleRow={toggleRow}
              toggleAllCurrentTab={toggleAllCurrentTab}
              updateAddedRow={updateAddedRow}
              onReUpload={resetState}
            />
          )}
        </div>

        {/* ── 푸터 (preview일 때만) ── */}
        {step === 'preview' && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              변경 {checkedCounts.changed} / 추가 {checkedCounts.added} / 삭제{' '}
              {checkedCounts.removed}
            </p>
            <button
              onClick={handleApply}
              disabled={isApplying || totalChecked === 0}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white rounded-lg font-medium text-sm transition-colors flex items-center gap-2 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  적용 중...
                </>
              ) : (
                <>
                  <Check size={16} />
                  {totalChecked}건 적용
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── 업로드 스텝 ───────────────────────────────────────────

interface UploadStepProps {
  isDragging: boolean;
  isParsing: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const UploadStep: React.FC<UploadStepProps> = ({
  isDragging,
  isParsing,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
}) => (
  <div className="flex-1 flex flex-col items-center justify-center p-8">
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`w-full max-w-md border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
        isDragging
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10'
          : 'border-slate-300 dark:border-slate-600 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
      }`}
    >
      {isParsing ? (
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={40} className="text-blue-500 animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            엑셀 파일 분석 중...
          </p>
        </div>
      ) : (
        <>
          <Upload
            size={40}
            className={`mx-auto mb-4 ${
              isDragging
                ? 'text-blue-500'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          />
          <p className="text-base font-medium text-slate-700 dark:text-slate-200 mb-1">
            엑셀 파일을 드래그하거나 클릭하여 선택
          </p>
          <p className="text-sm text-slate-400 dark:text-slate-500">
            .xlsx, .xls 파일 지원
          </p>
        </>
      )}
    </div>
    <input
      ref={fileInputRef}
      type="file"
      accept=".xlsx,.xls"
      onChange={onFileChange}
      className="hidden"
    />
    <button
      type="button"
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await downloadQuantityTemplate();
        } catch {
          showToast.error('템플릿 다운로드에 실패했습니다.');
        }
      }}
      className="mt-5 flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
    >
      <Download size={14} />
      템플릿 다운로드 (.xlsx)
    </button>
    <div className="mt-4 flex items-start gap-2 text-xs text-slate-400 dark:text-slate-500 max-w-md">
      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
      <p>
        엑셀 헤더에 "자재명", "규격", "수량" 키워드가 포함되어야 합니다. 기존 자재와 자재명+규격이
        일치하면 변경, 없으면 추가, 엑셀에 없는 기존 자재는 삭제로 분류됩니다.
      </p>
    </div>
  </div>
);

// ─── 프리뷰 스텝 ───────────────────────────────────────────

interface PreviewStepProps {
  grouped: Record<TabKey, DiffRow[]>;
  currentRows: DiffRow[];
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  fileName: string;
  toggleRow: (id: string) => void;
  toggleAllCurrentTab: () => void;
  updateAddedRow: (id: string, field: 'category' | 'unit', value: string) => void;
  onReUpload: () => void;
}

const PreviewStep: React.FC<PreviewStepProps> = ({
  grouped,
  currentRows,
  activeTab,
  setActiveTab,
  fileName,
  toggleRow,
  toggleAllCurrentTab,
  updateAddedRow,
  onReUpload,
}) => {
  const allChecked = currentRows.length > 0 && currentRows.every((r) => r.checked);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* 상단 바: 파일명 + 다시 업로드 */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between shrink-0">
        <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
          <FileSpreadsheet size={14} className="inline mr-1.5 -mt-0.5" />
          {fileName}
        </p>
        <button
          onClick={onReUpload}
          className="text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 flex items-center gap-1 transition-colors"
        >
          <RefreshCw size={14} />
          다시 업로드
        </button>
      </div>

      {/* 탭 */}
      <div className="px-5 pb-3 flex gap-2 shrink-0">
        {TABS.map((tab) => {
          const count = grouped[tab.key].length;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                isActive
                  ? `${tab.color} ${tab.textColor}`
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
              <span
                className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${
                  isActive
                    ? `${tab.badgeBg} ${tab.badgeText}`
                    : 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 전체 선택 */}
      {currentRows.length > 0 && (
        <div className="px-5 pb-2 shrink-0">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={toggleAllCurrentTab}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 text-blue-600 focus:ring-blue-500"
            />
            전체 선택/해제
          </label>
        </div>
      )}

      {/* 테이블 */}
      <div className="flex-1 overflow-auto px-5 pb-4">
        {currentRows.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500 text-sm">
            해당 항목 없음
          </div>
        ) : activeTab === 'changed' ? (
          <ChangedTable rows={currentRows} toggleRow={toggleRow} />
        ) : activeTab === 'added' ? (
          <AddedTable
            rows={currentRows}
            toggleRow={toggleRow}
            updateRow={updateAddedRow}
          />
        ) : (
          <RemovedTable rows={currentRows} toggleRow={toggleRow} />
        )}
      </div>
    </div>
  );
};

// ─── 테이블 컴포넌트들 ─────────────────────────────────────

const thClass =
  'px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider';
const tdClass =
  'px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 whitespace-nowrap';

// 변경 테이블
const ChangedTable: React.FC<{
  rows: DiffRow[];
  toggleRow: (id: string) => void;
}> = ({ rows, toggleRow }) => (
  <table className="w-full text-left">
    <thead className="sticky top-0 bg-white dark:bg-slate-800 z-10">
      <tr className="border-b border-slate-200 dark:border-slate-700">
        <th className={`${thClass} w-10`} />
        <th className={thClass}>자재명</th>
        <th className={thClass}>규격</th>
        <th className={`${thClass} text-right`}>기존</th>
        <th className={`${thClass} w-8 text-center`} />
        <th className={`${thClass} text-right`}>신규</th>
        <th className={`${thClass} text-right`}>차이</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => {
        const diff = row.newQty - row.oldQty;
        return (
          <tr
            key={row.id}
            className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30"
          >
            <td className={tdClass}>
              <input
                type="checkbox"
                checked={row.checked}
                onChange={() => toggleRow(row.id)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 text-blue-600 focus:ring-blue-500"
              />
            </td>
            <td className={tdClass}>{row.name}</td>
            <td className={`${tdClass} text-slate-500 dark:text-slate-400`}>
              {row.spec || '-'}
            </td>
            <td className={`${tdClass} text-right tabular-nums`}>
              {row.oldQty.toLocaleString()}
            </td>
            <td className={`${tdClass} text-center`}>
              <ArrowRight size={14} className="mx-auto text-slate-400" />
            </td>
            <td className={`${tdClass} text-right tabular-nums font-medium`}>
              {row.newQty.toLocaleString()}
            </td>
            <td
              className={`${tdClass} text-right tabular-nums font-medium ${
                diff > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {diff > 0 ? '+' : ''}
              {diff.toLocaleString()}
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

// 추가 테이블
const AddedTable: React.FC<{
  rows: DiffRow[];
  toggleRow: (id: string) => void;
  updateRow: (id: string, field: 'category' | 'unit', value: string) => void;
}> = ({ rows, toggleRow, updateRow }) => (
  <table className="w-full text-left">
    <thead className="sticky top-0 bg-white dark:bg-slate-800 z-10">
      <tr className="border-b border-slate-200 dark:border-slate-700">
        <th className={`${thClass} w-10`} />
        <th className={thClass}>자재명</th>
        <th className={thClass}>규격</th>
        <th className={`${thClass} text-right`}>수량</th>
        <th className={thClass}>카테고리</th>
        <th className={thClass}>단위</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr
          key={row.id}
          className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30"
        >
          <td className={tdClass}>
            <input
              type="checkbox"
              checked={row.checked}
              onChange={() => toggleRow(row.id)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 text-blue-600 focus:ring-blue-500"
            />
          </td>
          <td className={tdClass}>{row.name}</td>
          <td className={`${tdClass} text-slate-500 dark:text-slate-400`}>
            {row.spec || '-'}
          </td>
          <td className={`${tdClass} text-right tabular-nums font-medium`}>
            {row.newQty.toLocaleString()}
          </td>
          <td className={tdClass}>
            <select
              value={row.category ?? MaterialCategory.OTHER}
              onChange={(e) => updateRow(row.id, 'category', e.target.value)}
              className="w-full text-sm bg-transparent border border-slate-200 dark:border-slate-600 rounded-md px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {Object.values(MaterialCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </td>
          <td className={tdClass}>
            <input
              type="text"
              value={row.unit ?? 'EA'}
              onChange={(e) => updateRow(row.id, 'unit', e.target.value)}
              className="w-20 text-sm bg-transparent border border-slate-200 dark:border-slate-600 rounded-md px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

// 삭제 테이블
const RemovedTable: React.FC<{
  rows: DiffRow[];
  toggleRow: (id: string) => void;
}> = ({ rows, toggleRow }) => (
  <table className="w-full text-left">
    <thead className="sticky top-0 bg-white dark:bg-slate-800 z-10">
      <tr className="border-b border-slate-200 dark:border-slate-700">
        <th className={`${thClass} w-10`} />
        <th className={thClass}>자재명</th>
        <th className={thClass}>규격</th>
        <th className={`${thClass} text-right`}>기존 물량</th>
        <th className={`${thClass} w-8 text-center`} />
        <th className={`${thClass} text-right`}>변경 후</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr
          key={row.id}
          className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30"
        >
          <td className={tdClass}>
            <input
              type="checkbox"
              checked={row.checked}
              onChange={() => toggleRow(row.id)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 text-blue-600 focus:ring-blue-500"
            />
          </td>
          <td className={tdClass}>{row.name}</td>
          <td className={`${tdClass} text-slate-500 dark:text-slate-400`}>
            {row.spec || '-'}
          </td>
          <td className={`${tdClass} text-right tabular-nums`}>
            {row.oldQty.toLocaleString()}
          </td>
          <td className={`${tdClass} text-center`}>
            <ArrowRight size={14} className="mx-auto text-slate-400" />
          </td>
          <td className={`${tdClass} text-right tabular-nums font-medium text-red-600 dark:text-red-400`}>
            0
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default QuantityUpdateModal;
