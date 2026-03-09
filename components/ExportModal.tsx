
import React, { useState, useEffect, useMemo } from 'react';
import { X, Download, Calendar, Package, History, CheckSquare, FileSpreadsheet, ListTree, HardHat, TrendingUp, FileText, AlertCircle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

export type ExportType = 'inventory' | 'history' | 'project';
export type ExportFormat = 'csv' | 'xlsx';

export interface ExportOptions {
  type: ExportType;
  startDate: string;
  endDate: string;
  filename: string;
  selectedColumns?: string[];
  expandItems?: boolean;
  format?: ExportFormat;
}

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
}

export const INVENTORY_COLUMNS = [
  { key: 'Name', label: '품목명' },
  { key: 'Category', label: '카테고리' },
  { key: 'Spec', label: '규격' },
  { key: 'Unit', label: '단위' },
  { key: 'Quantity', label: '현재고 (Stock)' },
  { key: 'TotalIn', label: '총 입고 (In)' },
  { key: 'TotalOut', label: '총 출고/사용 (Out)' },
  { key: 'TotalOrdered', label: '총 발주량 (Ordered)' },
  { key: 'TotalPending', label: '입고 대기 (Pending)' },
  { key: 'MinStock', label: '최소재고 (Min)' },
  { key: 'MaxStock', label: '목표재고 (Max)' },
  { key: 'Location', label: '보관 위치' },
  { key: 'Supplier', label: '기본 거래처' },
  { key: 'Note', label: '비고' }
];

export const HISTORY_COLUMNS = [
  { key: 'Date', label: '날짜' },
  { key: 'Type', label: '구분' },
  { key: 'Status', label: '상태' },
  { key: 'ItemName', label: '품목명' },
  { key: 'ItemSpec', label: '규격' },
  { key: 'Quantity', label: '수량' },
  { key: 'Unit', label: '단위' },
  { key: 'Target', label: '현장/거래처/위치' },
  { key: 'Note', label: '메모' },
  { key: 'HeatNo', label: 'Heat No.' }
];

export const PROJECT_COLUMNS = [
  { key: 'Project', label: '현장명 (프로젝트)' },
  { key: 'ItemName', label: '품목명' },
  { key: 'ItemSpec', label: '규격' },
  { key: 'Category', label: '카테고리' },
  { key: 'TotalUsed', label: '총 사용량 (출고)' },
  { key: 'Unit', label: '단위' },
  { key: 'LastDate', label: '최근 작업일' }
];

const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, onExport }) => {
  const [exportType, setExportType] = useState<ExportType>('inventory');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filename, setFilename] = useState('');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [expandItems, setExpandItems] = useState(true); // Default true for history/project
  const [exportFormat, setExportFormat] = useState<ExportFormat>('xlsx');

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
        const dateStr = new Date().toISOString().split('T')[0];
        setExportType('inventory');
        setExpandItems(false); // Default false for inventory
        setFilename(`재고_통계_현황_${dateStr}`);
        setSelectedColumns(INVENTORY_COLUMNS.map(c => c.key));
        setStartDate('');
        setEndDate('');
    }
  }, [isOpen]);

  const handleTypeChange = (type: ExportType) => {
      setExportType(type);
      const dateStr = new Date().toISOString().split('T')[0];
      
      if (type === 'inventory') {
          setFilename(`재고_통계_현황_${dateStr}`);
          setSelectedColumns(INVENTORY_COLUMNS.map(c => c.key));
          setExpandItems(false);
      } else if (type === 'history') {
          setFilename(`전체_작업_이력_${dateStr}`);
          setSelectedColumns(HISTORY_COLUMNS.map(c => c.key));
          setExpandItems(true); // Usually history is item-based
      } else {
          setFilename(`현장별_자재사용_내역_${dateStr}`);
          setSelectedColumns(PROJECT_COLUMNS.map(c => c.key));
          setExpandItems(true); // Project usage is item-based aggregation
      }
  };

  if (!isOpen) return null;

  const toggleColumn = (key: string) => {
      setSelectedColumns(prev => 
          prev.includes(key) 
              ? prev.filter(c => c !== key)
              : [...prev, key]
      );
  };

  const handleSelectAll = () => {
      const all = exportType === 'inventory' ? INVENTORY_COLUMNS : (exportType === 'history' ? HISTORY_COLUMNS : PROJECT_COLUMNS);
      if (selectedColumns.length === all.length) {
          setSelectedColumns([]);
      } else {
          setSelectedColumns(all.map(c => c.key));
      }
  };

  // 날짜 검증: 시작일 > 종료일
  const dateError = useMemo(() => {
    if (startDate && endDate && startDate > endDate) {
      return '시작일이 종료일보다 늦습니다.';
    }
    return '';
  }, [startDate, endDate]);

  // 빠른 기간 프리셋
  const setDatePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const handleSubmit = () => {
    if (dateError) return;
    onExport({
      type: exportType,
      startDate,
      endDate,
      filename,
      selectedColumns,
      expandItems,
      format: exportFormat
    });
    onClose();
  };

  const currentColumns = exportType === 'inventory' ? INVENTORY_COLUMNS : (exportType === 'history' ? HISTORY_COLUMNS : PROJECT_COLUMNS);

  return (
    <div className="fixed inset-0 bg-black/50 z-70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col animate-scale-in max-h-[90vh]">
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 rounded-t-2xl shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Download size={20} className="text-green-600"/>
            데이터 내보내기 (Excel/CSV)
          </h2>
          <button onClick={onClose} aria-label="닫기" className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
            <X size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Type Selection */}
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-3">내보낼 데이터 유형</label>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => handleTypeChange('inventory')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                  exportType === 'inventory'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-200 dark:ring-blue-800'
                    : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Package size={24} className="mb-2" />
                <span className="text-xs font-bold text-center">재고 현황<br/>(+통계)</span>
              </button>
              <button
                onClick={() => handleTypeChange('history')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                  exportType === 'history'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-200 dark:ring-blue-800'
                    : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300'
                }`}
              >
                <History size={24} className="mb-2" />
                <span className="text-xs font-bold text-center">전체 작업<br/>이력</span>
              </button>
              <button
                onClick={() => handleTypeChange('project')}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                  exportType === 'project'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 ring-1 ring-blue-200 dark:ring-blue-800'
                    : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300'
                }`}
              >
                <HardHat size={24} className="mb-2" />
                <span className="text-xs font-bold text-center">현장별<br/>사용 내역</span>
              </button>
            </div>
          </div>

          {/* Date Range & Options */}
          {(exportType === 'history' || exportType === 'project') && (
            <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg border border-slate-100 dark:border-slate-600 animate-fade-in space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-2">
                    <Calendar size={16} />
                    기간 설정
                </label>
                <div className="flex items-center gap-2">
                    <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white"
                    />
                    <span className="text-slate-400">~</span>
                    <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-700 dark:text-white"
                    />
                </div>
                {dateError && (
                    <p className="text-xs text-red-500 dark:text-red-400 mt-2 flex items-center gap-1">
                        <AlertCircle size={12} />
                        {dateError}
                    </p>
                )}
                {!dateError && (
                    <p className="text-xs text-slate-400 mt-2">* 날짜 미선택 시 전체 기간 데이터가 추출됩니다.</p>
                )}
                <div className="flex gap-2 mt-2">
                    <button
                        type="button"
                        onClick={() => setDatePreset(7)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/50 dark:hover:text-blue-400 transition-colors"
                    >
                        최근 1주
                    </button>
                    <button
                        type="button"
                        onClick={() => setDatePreset(30)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/50 dark:hover:text-blue-400 transition-colors"
                    >
                        최근 1달
                    </button>
                    <button
                        type="button"
                        onClick={() => setDatePreset(90)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/50 dark:hover:text-blue-400 transition-colors"
                    >
                        최근 3달
                    </button>
                </div>
              </div>

              {exportType === 'history' && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-600">
                    <label className="flex items-start gap-3 cursor-pointer group">
                        <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${expandItems ? 'bg-blue-600 border-blue-600' : 'bg-white dark:bg-slate-600 border-slate-300 dark:border-slate-500 group-hover:border-blue-400'}`}>
                            {expandItems && <CheckSquare size={14} className="text-white" />}
                        </div>
                        <input
                            type="checkbox"
                            checked={expandItems}
                            onChange={(e) => setExpandItems(e.target.checked)}
                            className="hidden"
                        />
                        <div>
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                <ListTree size={16} className="text-blue-600 dark:text-blue-400"/>
                                품목 단위로 행 분리
                            </span>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                체크 시 하나의 거래에 포함된 여러 품목을 각각 별도의 행으로 나눕니다. (분석 권장)
                            </p>
                        </div>
                    </label>
                  </div>
              )}
            </div>
          )}
          
          {/* Column Selection */}
          <div className="animate-fade-in">
                <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <CheckSquare size={16} />
                        포함할 항목
                    </label>
                    <button
                        onClick={handleSelectAll}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                    >
                        {selectedColumns.length === currentColumns.length ? '전체 해제' : '전체 선택'}
                    </button>
                </div>
                <div className="grid grid-cols-2 gap-2 p-1">
                    {currentColumns.map(col => (
                        <label key={col.key} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
                            <input
                                type="checkbox"
                                checked={selectedColumns.includes(col.key)}
                                onChange={() => toggleColumn(col.key)}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300 dark:border-slate-500 dark:bg-slate-700"
                            />
                            <span className="text-sm text-slate-600 dark:text-slate-300">{col.label}</span>
                        </label>
                    ))}
                </div>
          </div>

          {/* File Format & Name */}
          <div className="pt-2 space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">파일 형식</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setExportFormat('xlsx')}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all ${
                    exportFormat === 'xlsx'
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                      : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <FileSpreadsheet size={18} />
                  <span className="font-bold">Excel (.xlsx)</span>
                </button>
                <button
                  onClick={() => setExportFormat('csv')}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all ${
                    exportFormat === 'csv'
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                      : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <FileText size={18} />
                  <span className="font-bold">CSV</span>
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-1">파일 이름</label>
              <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-medium bg-white dark:bg-slate-700 text-slate-800 dark:text-white"
                  />
                  <span className="text-sm text-slate-500 dark:text-slate-300 font-bold bg-slate-100 dark:bg-slate-600 px-2 py-2 rounded-lg">.{exportFormat}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-700 rounded-b-2xl shrink-0">
            <button onClick={onClose} className="px-4 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors text-sm">
                취소
            </button>
            <button
                onClick={handleSubmit}
                disabled={selectedColumns.length === 0 || !!dateError}
                className="bg-green-600 text-white px-6 py-2.5 rounded-lg hover:bg-green-700 font-bold shadow-sm flex items-center gap-2 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FileSpreadsheet size={18} />
                데이터 추출
            </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
