/**
 * ImportDropZone - 파일 드래그앤드롭 영역
 */

import React, { useState, useRef } from 'react';
import { FileSpreadsheet, Download, Users } from 'lucide-react';
import { ImportMode } from './types';
import { downloadTemplate, getTemplateLabel } from './utils';

interface ImportDropZoneProps {
    importMode: ImportMode;
    setImportMode: (mode: ImportMode) => void;
    useEucKr: boolean;
    setUseEucKr: (value: boolean) => void;
    onFileSelect: (file: File) => void;
}

const ImportDropZone: React.FC<ImportDropZoneProps> = ({
    importMode,
    setImportMode,
    useEucKr,
    setUseEucKr,
    onFileSelect,
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const dropped = e.dataTransfer.files[0];
        const ext = dropped?.name.toLowerCase().split('.').pop();
        if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
            onFileSelect(dropped);
        } else {
            alert('CSV 또는 Excel(.xlsx) 파일만 가능합니다.');
        }
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (f) {
            onFileSelect(f);
        }
    };

    const getModeDescription = () => {
        switch (importMode) {
            case 'supplier':
                return '거래처명, 사업자번호, 담당자, 연락처 필수';
            case 'material':
                return '품목명, 규격 필수 (초기재고 0 가능)';
            case 'transaction':
            default:
                return '날짜, 구분(발주/입고/출고 등), 품목, 수량 필수';
        }
    };

    return (
        <div className="flex-1 flex flex-col">
            {/* Mode Selection */}
            <div className="flex justify-center mb-6">
                <div className="bg-slate-100 p-1 rounded-xl inline-flex flex-wrap justify-center gap-1">
                    <button
                        onClick={() => setImportMode('transaction')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            importMode === 'transaction'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        통합 작업 내역 (발주/입출고 등)
                    </button>
                    <button
                        onClick={() => setImportMode('material')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            importMode === 'material'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        자재 일괄 등록 (초기 재고)
                    </button>
                    <button
                        onClick={() => setImportMode('supplier')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1 ${
                            importMode === 'supplier'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <Users size={14} />
                        거래처 일괄 등록
                    </button>
                </div>
            </div>

            {/* Drop Zone */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 transition-all cursor-pointer ${
                    isDragging
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                }`}
            >
                <div className={`p-4 rounded-full mb-4 ${isDragging ? 'bg-blue-200' : 'bg-white'}`}>
                    <FileSpreadsheet
                        size={48}
                        className={isDragging ? 'text-blue-600' : 'text-slate-400'}
                    />
                </div>
                <h3 className="text-lg font-medium text-slate-700 mb-2">
                    CSV 또는 Excel 파일을 드래그하거나 클릭하여 선택
                </h3>
                <p className="text-sm text-slate-500 mb-6">{getModeDescription()}</p>
                <button className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">
                    파일 선택
                </button>
            </div>

            {/* Footer Options */}
            <div className="mt-6 space-y-3">
                {/* Template Button */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        downloadTemplate(importMode);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-green-50 text-green-700 border border-green-200 rounded-xl font-bold hover:bg-green-100 transition-all shadow-sm"
                >
                    <Download size={18} />
                    {getTemplateLabel(importMode)}
                </button>

                {/* Encoding Checkbox */}
                <div className="flex justify-end">
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-500 hover:text-slate-700 font-medium">
                        <input
                            type="checkbox"
                            checked={useEucKr}
                            onChange={() => setUseEucKr(!useEucKr)}
                            className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        한글 깨짐 방지 (EUC-KR)
                    </label>
                </div>
            </div>

            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileInputChange}
            />
        </div>
    );
};

export default React.memo(ImportDropZone);
