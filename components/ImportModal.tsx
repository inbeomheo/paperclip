
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { X, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, HelpCircle, Loader2, Trash2, AlertTriangle, Plus, ArrowRight, Settings, Users, Truck, RefreshCw } from 'lucide-react';
import { TransactionType, MaterialCategory } from '../types';
import { ImportRow, ImportMode, ImportModalProps } from './import/types';
import {
  naturalSort,
  validateRow,
  isExcelFile,
  parseCSVLine,
  downloadTemplate as downloadTemplateUtil,
  getTemplateLabel as getTemplateLabelUtil,
  processLinesToRows
} from './import/utils';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { SELECT } from '../utils';
// ExcelJS는 동적 import로 변경 (번들 최적화)

// Re-export types for backward compatibility
export type { ImportRow, ImportMode } from './import/types';

const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, materials, suppliers, onImport }) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<ImportRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [useEucKr, setUseEucKr] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('transaction');
  const [isUpdateMode, setIsUpdateMode] = useState(false); // New State for Update Mode

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (file) {
      parseFile(file, useEucKr ? 'EUC-KR' : 'UTF-8');
    }
  }, [useEucKr, importMode]); // Re-parse when mode changes

  // isExcelFile is imported from ./import/utils

  useEffect(() => {
    if (!isOpen) {
        setFile(null);
        setPreviewData([]);
        setImportMode('transaction');
        setIsUpdateMode(false);
    }
  }, [isOpen]);

  const sortedMaterialOptions = useMemo(() => {
    return [...materials].sort((a, b) => {
        const nameDiff = a.name.localeCompare(b.name);
        if (nameDiff !== 0) return nameDiff;
        return naturalSort(a.spec, b.spec);
    });
  }, [materials]);

  // parseCSVLine is imported from ./import/utils

  const parseFile = (file: File, encoding: string) => {
    setIsProcessing(true);

    // Excel 파일 처리 (동적 import로 번들 최적화)
    if (isExcelFile(file.name)) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          // ExcelJS 동적 import - Excel 파일 처리 시에만 로드
          const ExcelJS = await import('exceljs');
          const workbook = new ExcelJS.Workbook();
          const buffer = e.target?.result as ArrayBuffer;
          await workbook.xlsx.load(buffer);

          const worksheet = workbook.worksheets[0];
          const jsonData: string[][] = [];

          worksheet.eachRow((row) => {
            const rowData = row.values as (string | number | null)[];
            // ExcelJS의 row.values는 1-indexed이므로 첫 번째 요소(undefined) 제거
            jsonData.push(rowData.slice(1).map(cell => cell?.toString() || ''));
          });

          // JSON 데이터를 lines 형식으로 변환
          const lines = jsonData.filter(row => row.some(cell => cell !== '')).map(row => row.join(','));
          processLines(lines);
        } catch (err) {
          console.error('Excel 파싱 오류:', err);
          alert('Excel 파일 파싱 중 오류가 발생했습니다.');
          setIsProcessing(false);
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // CSV 파일 처리
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) {
          setIsProcessing(false);
          return;
      }

      const lines = text.split('\n').filter(line => line.trim());
      processLines(lines);
    };
    reader.readAsText(file, encoding);
  };

  const processLines = (lines: string[]) => {
      if (lines.length === 0) {
          setIsProcessing(false);
          return;
      }

      const rows = processLinesToRows(lines, importMode, materials, suppliers);
      setPreviewData(rows);
      setIsProcessing(false);
  };

  const handleRowChange = (index: number, field: keyof ImportRow, value: ImportRow[keyof ImportRow]) => {
    setPreviewData(prev => {
        const newData = [...prev];
        const updatedRow = { ...newData[index], [field]: value };
        
        // Logic for toggling New/Existing (Only for transaction/material modes)
        if (importMode !== 'supplier') {
            if (field === 'isNewMaterial') {
                if (value === true) {
                    updatedRow.materialId = '';
                    if (!updatedRow.originalName) updatedRow.originalName = '신규 자재';
                    if (!updatedRow.newCategory) updatedRow.newCategory = MaterialCategory.OTHER;
                    if (!updatedRow.newUnit) updatedRow.newUnit = 'ea';
                }
            }

            // Logic for selecting existing material
            if (field === 'materialId') {
                if (value === 'NEW_MATERIAL') {
                    updatedRow.isNewMaterial = true;
                    updatedRow.materialId = '';
                    updatedRow.matchType = 'none';
                    if (!updatedRow.newCategory) updatedRow.newCategory = MaterialCategory.OTHER;
                    if (!updatedRow.newUnit) updatedRow.newUnit = 'ea';
                } else {
                    updatedRow.isNewMaterial = false;
                    updatedRow.materialId = value as string;
                    updatedRow.matchType = 'manual';
                }
            }
        }

        newData[index] = validateRow(updatedRow, materials, importMode);
        return newData;
    });
  };

  const handleDeleteRow = (index: number) => {
    setPreviewData(prev => prev.filter((_, i) => i !== index));
  };

  const handleImport = () => {
    const validRows = previewData.filter(r => r.status === 'valid');
    onImport(validRows, importMode, isUpdateMode);
    onClose();
  };

  const downloadTemplate = () => downloadTemplateUtil(importMode);
  const getTemplateLabel = () => getTemplateLabelUtil(importMode);

  if (!isOpen) return null;

  const validCount = previewData.filter(r => r.status === 'valid').length;
  const errorCount = previewData.filter(r => r.status === 'error').length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in" data-testid="import-modal">
      <div className="bg-white dark:bg-[#0a0a0a] rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col h-[90vh] animate-scale-in">

        {/* Header */}
        <div className="p-5 border-b border-slate-200/60 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-white/[0.06] rounded-t-2xl shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Upload size={20} className="text-blue-600"/>
            데이터 일괄 업로드
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-white/[0.1] rounded-full transition-colors">
            <X size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-6">
          {!file ? (
            // File Drop Zone
            <div className="flex-1 flex flex-col">
                
                {/* Mode Selection */}
                <div className="flex justify-center mb-6">
                    <div className="bg-slate-100 dark:bg-white/[0.06] p-1 rounded-xl inline-flex flex-wrap justify-center gap-1">
                        <button
                            onClick={() => setImportMode('transaction')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                importMode === 'transaction' ? 'bg-white dark:bg-white/[0.12] text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                        >
                            통합 작업 내역 (발주/입출고 등)
                        </button>
                        <button
                            onClick={() => setImportMode('material')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                importMode === 'material' ? 'bg-white dark:bg-white/[0.12] text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                        >
                            자재 일괄 등록 (초기 재고)
                        </button>
                        <button
                            onClick={() => setImportMode('supplier')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1 ${
                                importMode === 'supplier' ? 'bg-white dark:bg-white/[0.12] text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                        >
                            <Users size={14} />
                            거래처 일괄 등록
                        </button>
                    </div>
                </div>

                <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
                    onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const dropped = e.dataTransfer.files[0];
                        const ext = dropped?.name.toLowerCase().split('.').pop();
                        if(ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
                            setFile(dropped);
                            parseFile(dropped, useEucKr ? 'EUC-KR' : 'UTF-8');
                        } else alert('CSV 또는 Excel(.xlsx) 파일만 가능합니다.');
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex-1 flex flex-col items-center justify-center border-2 rounded-xl p-10 transition-all cursor-pointer ${
                        isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-slate-200/60 dark:border-slate-700 bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                    }`}
                >
                    <div className={`p-4 rounded-full mb-4 ${isDragging ? 'bg-blue-200 dark:bg-blue-800' : 'bg-white dark:bg-white/[0.06]'}`}>
                        <FileSpreadsheet size={48} className={isDragging ? 'text-blue-600' : 'text-slate-400 dark:text-slate-300'} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-200 mb-2">CSV 또는 Excel 파일을 드래그하거나 클릭하여 선택</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                        {importMode === 'supplier'
                            ? '거래처명, 사업자번호, 담당자, 연락처 필수'
                            : importMode === 'transaction'
                                ? '날짜, 구분(발주/입고/출고 등), 품목, 수량 필수'
                                : '품목명, 규격 필수 (초기재고 0 가능)'
                        }
                    </p>
                    <button className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">
                        파일 선택
                    </button>
                </div>
                
                <div className="mt-6 space-y-3">
                     {/* Template Button - Prominent */}
                     <button
                        onClick={(e) => { e.stopPropagation(); downloadTemplate(); }}
                        className="w-full flex items-center justify-center gap-2 py-3 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 rounded-xl font-bold hover:bg-green-100 dark:hover:bg-green-900/50 transition-all shadow-sm"
                     >
                        <Download size={18} />
                        {getTemplateLabel()}
                     </button>

                     {/* Encoding Checkbox */}
                     <div className="flex justify-end">
                         <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-medium">
                            <input type="checkbox" checked={useEucKr} onChange={() => setUseEucKr(!useEucKr)} className="rounded text-blue-600 focus:ring-blue-500" />
                            한글 깨짐 방지 (EUC-KR)
                         </label>
                     </div>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => {
                    const f = e.target.files?.[0];
                    if(f) { setFile(f); parseFile(f, useEucKr ? 'EUC-KR' : 'UTF-8'); }
                }} />
            </div>
          ) : (
            // Data Editor
            <div className="flex flex-col h-full">
                <div className="flex justify-between items-center mb-4 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-800 dark:text-white">{file.name}</span>
                        <span className="text-xs bg-slate-100 dark:bg-white/[0.06] px-2 py-1 rounded text-slate-500 dark:text-slate-400">
                            {importMode === 'supplier' ? '거래처 모드' : importMode === 'material' ? '자재 등록 모드' : '통합 작업 내역 모드'}
                        </span>
                        <div className="flex flex-wrap gap-2 ml-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${validCount > 0 ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-white/[0.06] text-slate-500 dark:text-slate-400'}`}>
                                정상 {validCount}건
                            </span>
                            {errorCount > 0 && (
                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 flex items-center gap-1">
                                    <AlertCircle size={12} /> 오류 {errorCount}건
                                </span>
                            )}
                            {importMode !== 'supplier' && (() => {
                                const exactCount = previewData.filter(r => r.matchType === 'exact').length;
                                const looseCount = previewData.filter(r => r.matchType === 'loose').length;
                                const newCount = previewData.filter(r => r.isNewMaterial).length;
                                return (
                                    <>
                                        {exactCount > 0 && (
                                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                                                정확 매칭 {exactCount}건
                                            </span>
                                        )}
                                        {looseCount > 0 && (
                                            <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                                <AlertTriangle size={10} /> 유사 매칭 {looseCount}건
                                            </span>
                                        )}
                                        {newCount > 0 && (
                                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                                                신규 등록 {newCount}건
                                            </span>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                    <button onClick={() => { setFile(null); setPreviewData([]); }} className="text-sm text-red-500 dark:text-red-400 hover:underline">
                        다른 파일 선택
                    </button>
                </div>

                <div className="flex-1 overflow-auto border border-slate-200/60 dark:border-slate-700 rounded-lg bg-white dark:bg-[#0a0a0a] relative shadow-inner">
                    {isProcessing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 dark:bg-[#0a0a0a]/90 z-20">
                            <Loader2 className="animate-spin text-blue-500 mb-2" size={32} />
                            <span className="text-sm text-slate-500 dark:text-slate-400">데이터 분석 중...</span>
                        </div>
                    )}

                    <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-slate-50 dark:bg-white/[0.06] sticky top-0 z-10 shadow-sm">
                            <tr>
                                <th className="p-3 font-medium text-slate-600 dark:text-slate-300 text-center w-12">#</th>
                                {importMode === 'supplier' ? (
                                    <>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-48">거래처명</th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-32">사업자번호</th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-28">담당자</th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-32">전화번호</th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300">이메일/주소</th>
                                    </>
                                ) : (
                                    <>
                                        {importMode === 'transaction' && <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-28">날짜</th>}
                                        {importMode === 'transaction' && <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-24">구분</th>}
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 min-w-[300px]">품목 (자재 매칭 / 신규생성)</th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-24 text-right">
                                            {importMode === 'material' ? '초기재고' : '수량'}
                                        </th>
                                        <th className="p-3 font-medium text-slate-600 dark:text-slate-300">
                                            {importMode === 'material' ? '메모 / 위치 / 거래처' : '메모 / 위치 / 거래처 / 재고설정'}
                                        </th>
                                    </>
                                )}
                                <th className="p-3 font-medium text-slate-600 dark:text-slate-300 w-12"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700">
                            {previewData.map((row, idx) => {
                                const isError = row.status === 'error';
                                return (
                                    <tr key={row.id || idx} className={`group transition-colors ${isError ? 'bg-red-50/30 dark:bg-red-900/20' : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'}`}>
                                        <td className="p-2 text-center align-top pt-3">
                                            {isError ? (
                                                <div className="group/tooltip relative inline-block">
                                                    <AlertTriangle size={16} className="text-red-500 mx-auto" />
                                                    <div className="absolute left-6 top-0 bg-slate-800 text-white text-xs p-2 rounded w-48 z-50 hidden group-hover/tooltip:block shadow-lg">
                                                        {row.message}
                                                    </div>
                                                </div>
                                            ) : (
                                                <CheckCircle2 size={16} className="text-green-500 mx-auto opacity-50" />
                                            )}
                                        </td>
                                        
                                        {importMode === 'supplier' ? (
                                            <>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierName}
                                                        onChange={(e) => handleRowChange(idx, 'supplierName', e.target.value)}
                                                        className={`w-full border rounded px-2 py-1 text-xs outline-none focus:ring-1 ${
                                                            !row.supplierName ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-white/[0.06] dark:text-white focus:border-blue-500'
                                                        }`}
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierRegNum}
                                                        onChange={(e) => handleRowChange(idx, 'supplierRegNum', e.target.value)}
                                                        className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierContact}
                                                        onChange={(e) => handleRowChange(idx, 'supplierContact', e.target.value)}
                                                        className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierPhone}
                                                        onChange={(e) => handleRowChange(idx, 'supplierPhone', e.target.value)}
                                                        className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <div className="flex flex-col gap-1">
                                                        <input
                                                            type="text"
                                                            placeholder="이메일"
                                                            value={row.supplierEmail}
                                                            onChange={(e) => handleRowChange(idx, 'supplierEmail', e.target.value)}
                                                            className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="주소"
                                                            value={row.supplierAddress}
                                                            onChange={(e) => handleRowChange(idx, 'supplierAddress', e.target.value)}
                                                            className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400"
                                                        />
                                                    </div>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                {importMode === 'transaction' && (
                                                    <>
                                                        <td className="p-2 align-top pt-3">
                                                            <input
                                                                type="date"
                                                                value={row.date}
                                                                onChange={(e) => handleRowChange(idx, 'date', e.target.value)}
                                                                className={`w-full border rounded px-2 py-1 text-xs outline-none focus:ring-1 ${
                                                                    !row.date || isNaN(new Date(row.date).getTime()) ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-white/[0.06] dark:text-white focus:border-blue-500'
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="p-2 align-top pt-3">
                                                            <select
                                                                value={row.type}
                                                                onChange={(e) => handleRowChange(idx, 'type', e.target.value)}
                                                                className={`w-full border border-slate-200/60 dark:border-slate-700 rounded px-1 py-1 text-xs outline-none focus:border-blue-500 ${SELECT.base}`}
                                                            >
                                                                {Object.values(TransactionType).map(t => <option key={t} value={t} className={SELECT.option}>{t}</option>)}
                                                            </select>
                                                        </td>
                                                    </>
                                                )}

                                                <td className="p-2 align-top">
                                                    <div className={`flex flex-col gap-1.5 p-1.5 rounded-lg ${row.isNewMaterial ? 'bg-blue-50/50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800' : ''}`}>
                                                        {row.isNewMaterial ? (
                                                            <>
                                                                <div className="flex justify-between items-center">
                                                                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-1.5 py-0.5 rounded">신규 등록</span>
                                                                    <button
                                                                        onClick={() => handleRowChange(idx, 'isNewMaterial', false)}
                                                                        className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center gap-0.5 underline"
                                                                    >
                                                                        기존 자재 선택 <ArrowRight size={8} />
                                                                    </button>
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="품목명"
                                                                        value={row.originalName}
                                                                        onChange={(e) => handleRowChange(idx, 'originalName', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400 font-medium"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="규격"
                                                                        value={row.originalSpec}
                                                                        onChange={(e) => handleRowChange(idx, 'originalSpec', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400"
                                                                    />
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    <select
                                                                        value={row.newCategory}
                                                                        onChange={(e) => handleRowChange(idx, 'newCategory', e.target.value)}
                                                                        className={`w-full border border-blue-200 dark:border-blue-700 rounded px-1 py-1 text-xs outline-none focus:border-blue-500 ${SELECT.base}`}
                                                                    >
                                                                        {Object.values(MaterialCategory).map(c => (
                                                                            <option key={c} value={c} className={SELECT.option}>{c}</option>
                                                                        ))}
                                                                    </select>
                                                                    <input
                                                                        type="text"
                                                                        placeholder="단위 (ea)"
                                                                        value={row.newUnit}
                                                                        onChange={(e) => handleRowChange(idx, 'newUnit', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400"
                                                                    />
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {/* Auto-match type indicator */}
                                                                {row.matchType === 'exact' && (
                                                                    <div className="flex items-center gap-1 mb-1">
                                                                        <span className="text-[10px] font-bold text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/50 px-1.5 py-0.5 rounded">자동 매칭 (정확)</span>
                                                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate" title={`원본: ${row.originalName} / ${row.originalSpec}`}>
                                                                            ← {row.originalName} {row.originalSpec && `/ ${row.originalSpec}`}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                {row.matchType === 'loose' && (
                                                                    <div className="flex flex-col gap-0.5 mb-1 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded p-1">
                                                                        <div className="flex items-center gap-1">
                                                                            <AlertTriangle size={10} className="text-amber-500 shrink-0" />
                                                                            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">유사 매칭 (이름만 일치, 규격 다름)</span>
                                                                        </div>
                                                                        <span className="text-[10px] text-amber-600/80 dark:text-amber-400/80 pl-3.5 truncate" title={`원본: ${row.originalName} / ${row.originalSpec}`}>
                                                                            원본: {row.originalName} {row.originalSpec ? `/ ${row.originalSpec}` : '(규격 없음)'}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                <select
                                                                    value={row.materialId}
                                                                    onChange={(e) => handleRowChange(idx, 'materialId', e.target.value)}
                                                                    className={`w-full border rounded px-2 py-2 text-xs outline-none focus:ring-1 ${
                                                                        !row.materialId ? `border-red-300 bg-red-50 dark:bg-red-900 dark:border-red-700 dark:text-slate-100`
                                                                            : row.matchType === 'loose' ? `border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-800 dark:text-slate-100 focus:border-amber-500`
                                                                            : `border-slate-200 dark:border-slate-700 ${SELECT.base} focus:border-blue-500`
                                                                    }`}
                                                                >
                                                                    <option value="" className={SELECT.option}>(자재 선택 필수)</option>
                                                                    <option value="NEW_MATERIAL" className={SELECT.option}>+ 신규 자재로 등록</option>
                                                                    <optgroup label="기존 자재 목록" className={SELECT.optgroup}>
                                                                        {sortedMaterialOptions.map(m => (
                                                                            <option key={m.id} value={m.id} className={SELECT.option}>
                                                                                {m.name} ({m.spec})
                                                                            </option>
                                                                        ))}
                                                                    </optgroup>
                                                                </select>
                                                            </>
                                                        )}
                                                        {!row.isNewMaterial && !row.materialId && (
                                                            <div className="text-[10px] text-red-400 dark:text-red-300 px-1 truncate" title={`원본: ${row.originalName} / ${row.originalSpec}`}>
                                                                원본: {row.originalName} {row.originalSpec && `/ ${row.originalSpec}`}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="number"
                                                        value={row.quantity}
                                                        min="0"
                                                        onChange={(e) => handleRowChange(idx, 'quantity', parseInt(e.target.value))}
                                                        onWheel={(e) => e.currentTarget.blur()}
                                                        className={`w-full text-right border rounded px-2 py-1 text-xs outline-none focus:ring-1 ${
                                                            row.quantity < 0 || isNaN(row.quantity) ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-white/[0.06] dark:text-white focus:border-blue-500'
                                                        }`}
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <div className="flex flex-col gap-2">
                                                        <input
                                                            type="text"
                                                            placeholder={importMode === 'material' ? "메모" : "메모 입력"}
                                                            value={row.note}
                                                            onChange={(e) => handleRowChange(idx, 'note', e.target.value)}
                                                            className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400"
                                                        />
                                                        {(row.type === TransactionType.TRANSFER || importMode === 'material') && (
                                                            <input
                                                                type="text"
                                                                placeholder="보관/도착 위치"
                                                                value={row.targetLocation || ''}
                                                                onChange={(e) => handleRowChange(idx, 'targetLocation', e.target.value)}
                                                                className={`w-full border rounded px-2 py-1 text-xs outline-none focus:ring-1 ${
                                                                    row.type === TransactionType.TRANSFER && !row.targetLocation ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700 placeholder-red-300 dark:placeholder-red-400' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-white/[0.06] dark:text-white dark:placeholder-slate-400 focus:border-purple-500'
                                                                }`}
                                                            />
                                                        )}
                                                        {/* Min/Max Stock Inputs (Only for new materials or material mode) */}
                                                        {(row.isNewMaterial || importMode === 'material') && (
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="number"
                                                                    placeholder="최소"
                                                                    title="최소 안전 재고"
                                                                    value={row.minStock || ''}
                                                                    onChange={(e) => handleRowChange(idx, 'minStock', parseInt(e.target.value))}
                                                                    onWheel={(e) => e.currentTarget.blur()}
                                                                    className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 text-red-600 dark:text-red-400 bg-white dark:bg-white/[0.06] dark:placeholder-slate-400"
                                                                />
                                                                <input
                                                                    type="number"
                                                                    placeholder="최대"
                                                                    title="목표 재고"
                                                                    value={row.maxStock || ''}
                                                                    onChange={(e) => handleRowChange(idx, 'maxStock', parseInt(e.target.value))}
                                                                    onWheel={(e) => e.currentTarget.blur()}
                                                                    className="w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 text-green-600 dark:text-green-400 bg-white dark:bg-white/[0.06] dark:placeholder-slate-400"
                                                                />
                                                            </div>
                                                        )}
                                                        {/* Supplier Selection for Material Import or Order/Inbound Transaction */}
                                                        {(importMode === 'material' || (importMode === 'transaction' && (row.type === TransactionType.ORDER || row.type === TransactionType.INBOUND))) && (
                                                            <div className="relative">
                                                                <Truck className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={12} />
                                                                <select
                                                                    value={row.defaultSupplierId || ''}
                                                                    onChange={(e) => handleRowChange(idx, 'defaultSupplierId', e.target.value)}
                                                                    className={`w-full border border-slate-200/60 dark:border-slate-700 rounded px-2 py-1 pl-6 text-xs outline-none focus:border-blue-500 ${SELECT.base}`}
                                                                >
                                                                    <option value="" className={SELECT.option}>(거래처 미지정)</option>
                                                                    {suppliers.map(s => (
                                                                        <option key={s.id} value={s.id} className={SELECT.option}>{s.name}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </>
                                        )}
                                        <td className="p-2 text-center align-top pt-3">
                                            <button
                                                onClick={() => handleDeleteRow(idx)}
                                                className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                                                title="행 삭제"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Footer Info & Update Toggle */}
                <div className="mt-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50 dark:bg-white/[0.03] p-3 rounded-lg border border-slate-200/60 dark:border-slate-700">
                    <div className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                            <HelpCircle size={16} className="text-slate-400 dark:text-slate-500 shrink-0" />
                            <span>
                                {importMode === 'supplier'
                                    ? '거래처명은 필수입니다.'
                                    : importMode === 'material'
                                        ? '초기 재고가 0인 경우 트랜잭션 없이 자재 정보만 등록됩니다.'
                                        : '매칭되지 않은 자재는 자동으로 신규 등록됩니다.'}
                            </span>
                        </div>
                        {importMode !== 'supplier' && previewData.some(r => r.matchType === 'loose') && (
                            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 pl-6">
                                <AlertTriangle size={12} className="shrink-0" />
                                <span>유사 매칭: 품목명만 일치하고 규격이 다른 항목입니다. 올바른 자재인지 확인하세요.</span>
                            </div>
                        )}
                    </div>

                    {/* Update Toggle Checkbox */}
                    {importMode !== 'transaction' && (
                        <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-white/[0.06] border border-slate-200/60 dark:border-slate-700 px-3 py-1.5 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-white/[0.1] transition-colors">
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${isUpdateMode ? 'bg-blue-600 border-blue-600' : 'border-slate-300 dark:border-slate-700'}`}>
                                {isUpdateMode && <CheckCircle2 size={12} className="text-white" />}
                            </div>
                            <input
                                type="checkbox"
                                className="hidden"
                                checked={isUpdateMode}
                                onChange={(e) => setIsUpdateMode(e.target.checked)}
                            />
                            기존 데이터 업데이트 (덮어쓰기)
                        </label>
                    )}
                </div>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-slate-200/60 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-white/[0.06] rounded-b-2xl shrink-0">
            <button onClick={onClose} data-testid="import-modal-close" className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.1] rounded-lg font-medium transition-colors text-sm">
                취소
            </button>
            <button
                onClick={handleImport}
                data-testid="import-modal-confirm"
                disabled={!file || validCount === 0 || errorCount > 0}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-medium shadow-sm flex items-center gap-2 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                title={errorCount > 0 ? "모든 오류를 해결해야 업로드할 수 있습니다" : ""}
            >
                <Upload size={18} />
                {isUpdateMode ? '업데이트 및 업로드' : `${validCount}건 업로드`}
            </button>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;
