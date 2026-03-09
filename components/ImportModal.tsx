
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { X, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, HelpCircle, Loader2, Trash2, AlertTriangle, Plus, ArrowRight, Settings, Users, Truck, RefreshCw, ChevronDown, Filter } from 'lucide-react';
import { Material, TransactionType, MaterialCategory, Supplier } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
// ExcelJS는 동적 import로 변경 (번들 최적화)

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  suppliers: Supplier[]; // Added suppliers prop
  onImport: (data: ImportRow[], mode: ImportMode, isUpdateMode: boolean) => void;
}

export interface ImportRow {
  id: string; // Unique ID for list rendering
  date: string;
  type: TransactionType;
  materialId: string;
  quantity: number;
  note: string;
  targetLocation?: string;
  originalName: string;
  originalSpec: string;
  status: 'valid' | 'error';
  message?: string;
  // Fields for new material creation
  isNewMaterial?: boolean;
  newCategory?: MaterialCategory;
  newUnit?: string;
  minStock?: number;
  maxStock?: number;
  defaultSupplierId?: string; // Added field for material import
  // Fields for Supplier Import
  supplierName?: string;
  supplierRegNum?: string;
  supplierContact?: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
}

// Mode toggle: Transaction Import vs Material List Import vs Supplier Import
export type ImportMode = 'transaction' | 'material' | 'supplier';

// Natural Sort for Specs (e.g. 25A < 100A)
const naturalSort = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }).compare;

const validateRow = (row: ImportRow, materials: Material[], mode: ImportMode): ImportRow => {
  const errors: string[] = [];
  
  // 1. Supplier Validation
  if (mode === 'supplier') {
      if (!row.supplierName || !row.supplierName.trim()) {
          errors.push('거래처명 필수');
      }
      // Other fields are optional usually, but can enforce if needed
  }
  
  // 2. Transaction Validation (Required only for Transaction Mode)
  else if (mode === 'transaction') {
      if (!row.date) {
          errors.push('날짜 필수');
      } else if (isNaN(new Date(row.date).getTime())) {
          errors.push('날짜 형식 오류');
      }
  }

  // 3. Material/Transaction Common Validation
  if (mode !== 'supplier') {
      if (row.isNewMaterial) {
          if (!row.originalName || !row.originalName.trim()) {
              errors.push('자재명 필수 (신규)');
          } else {
              // 중복 자재 검사 (Duplicate check against existing)
              const clean = (str: string) => str.replace(/\s+/g, '').toLowerCase();
              const isDuplicate = materials.some(m => clean(m.name) === clean(row.originalName) && clean(m.spec) === clean(row.originalSpec));
              if (isDuplicate) {
                  errors.push('이미 존재하는 자재입니다 (기존 자재 매칭 권장)');
              }
          }
          
          // Min/Max Check for New Material
          if ((row.minStock || 0) > (row.maxStock || 0)) {
              errors.push('최소 재고가 목표 재고보다 큽니다');
          }

      } else {
          const material = materials.find(m => m.id === row.materialId);
          if (!row.materialId || !material) {
              errors.push('기존 자재 미선택');
          }
      }

      // Quantity Validation
      if (isNaN(row.quantity) || row.quantity < 0) {
          errors.push('수량 오류 (0 이상)');
      }
      // For transactions, quantity usually must be > 0, but for material registration, 0 is fine (initial stock)
      if (mode === 'transaction' && row.quantity <= 0) {
          errors.push('수량 오류 (1 이상)');
      }
  }

  // 4. Type-specific Validation (Only for Transaction Mode)
  if (mode === 'transaction') {
    if (row.type === TransactionType.TRANSFER && !row.targetLocation?.trim()) {
        errors.push('이동 도착지 필수');
    }
  }

  const status = errors.length > 0 ? 'error' : 'valid';
  const message = errors.join(', ');

  return { ...row, status, message };
};

const normalizeDate = (dateStr: string): string => {
    if (!dateStr) return '';
    // Attempt to handle YYYY.MM.DD, YYYY/MM/DD
    const cleaned = dateStr.trim().replace(/[\.\/]/g, '-');
    const date = new Date(cleaned);
    
    if (!isNaN(date.getTime())) {
        // Use local time components to avoid timezone shift issues (e.g. UTC vs KST)
        // Previous .toISOString().split('T')[0] caused -1 day shift if local time was 00:00 (UTC previous day)
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return dateStr; // Return original if parse fails
};

const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, materials, suppliers, onImport }) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<ImportRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [useEucKr, setUseEucKr] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('transaction');
  const [isUpdateMode, setIsUpdateMode] = useState(false); // New State for Update Mode
  const [fileError, setFileError] = useState<string>(''); // 인라인 에러 메시지
  const [showErrorsOnly, setShowErrorsOnly] = useState(false); // 오류만 보기 필터

  const fileInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // ESC 키로 모달 닫기
  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (file) {
      parseFile(file, useEucKr ? 'EUC-KR' : 'UTF-8');
    }
  }, [useEucKr, importMode]); // Re-parse when mode changes

  const isExcelFile = (filename: string) => {
    const ext = filename.toLowerCase().split('.').pop();
    return ext === 'xlsx' || ext === 'xls';
  };

  useEffect(() => {
    if (!isOpen) {
        setFile(null);
        setPreviewData([]);
        setImportMode('transaction');
        setIsUpdateMode(false);
        setFileError('');
        setShowErrorsOnly(false);
    }
  }, [isOpen]);

  const sortedMaterialOptions = useMemo(() => {
    return [...materials].sort((a, b) => {
        const nameDiff = a.name.localeCompare(b.name);
        if (nameDiff !== 0) return nameDiff;
        return naturalSort(a.spec, b.spec);
    });
  }, [materials]);

  const parseCSVLine = (text: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        if (inQuotes && text[i + 1] === '"') {
          current += '"';
          i++; 
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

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
          setFileError('Excel 파일 파싱 중 오류가 발생했습니다.');
          setFile(null);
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
      const rows: ImportRow[] = [];

      if (lines.length === 0) {
          setIsProcessing(false);
          return;
      }

      // Header Detection
      const firstLineCols = parseCSVLine(lines[0]);
      const headers = firstLineCols.map(h => h.toLowerCase().replace(/\s+/g, ''));
      
      const mapIndex: any = {
        // Transaction/Material
        date: headers.findIndex(h => h.includes('날짜') || h.includes('date') || h.includes('일자')),
        type: headers.findIndex(h => h.includes('구분') || h.includes('type') || h.includes('유형')),
        name: headers.findIndex(h => h.includes('품목') || h.includes('name') || h.includes('이름') || h.includes('자재')),
        spec: headers.findIndex(h => h.includes('규격') || h.includes('spec')),
        qty: headers.findIndex(h => h.includes('수량') || h.includes('quantity') || h.includes('qty') || h.includes('재고')),
        note: headers.findIndex(h => h.includes('메모') || h.includes('note') || h.includes('비고')),
        loc: headers.findIndex(h => h.includes('위치') || h.includes('location') || h.includes('도착')),
        cat: headers.findIndex(h => h.includes('카테고리') || h.includes('category')),
        unit: headers.findIndex(h => h.includes('단위') || h.includes('unit')),
        min: headers.findIndex(h => h.includes('최소') || h.includes('min') || h.includes('안전')),
        max: headers.findIndex(h => h.includes('최대') || h.includes('max') || h.includes('목표')),
        // Material & Transaction Specific - Default Supplier / Transaction Supplier
        matSup: headers.findIndex(h => h.includes('거래처') || h.includes('공급') || h.includes('supplier')),
        
        // Supplier Import Mode
        supName: headers.findIndex(h => h.includes('거래처') || h.includes('업체') || h.includes('상호')),
        supReg: headers.findIndex(h => h.includes('사업자') || h.includes('등록번호')),
        supContact: headers.findIndex(h => h.includes('담당자') || h.includes('대표')),
        supPhone: headers.findIndex(h => h.includes('전화') || h.includes('연락처')),
        supEmail: headers.findIndex(h => h.includes('이메일') || h.includes('email')),
        supAddr: headers.findIndex(h => h.includes('주소') || h.includes('address')),
      };

      const hasHeader = (importMode === 'supplier' ? mapIndex.supName > -1 : mapIndex.name > -1);
      const startRow = hasHeader ? 1 : 0;

      const clean = (str: string) => str ? str.replace(/\s+/g, '').toLowerCase() : '';
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;

      for (let i = startRow; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        // Pad columns
        while(cols.length <= 25) cols.push(''); // Ensure enough columns

        const row: ImportRow = {
            id: `row-${Date.now()}-${i}`,
            date: '',
            type: TransactionType.OUTBOUND,
            materialId: '',
            quantity: 0,
            note: '',
            targetLocation: '',
            originalName: '',
            originalSpec: '',
            status: 'valid',
            message: '',
            isNewMaterial: false,
        };

        if (importMode === 'supplier') {
            const sName = cols[mapIndex.supName] || cols[0] || '';
            const sReg = cols[mapIndex.supReg] || '';
            const sContact = cols[mapIndex.supContact] || '';
            const sPhone = cols[mapIndex.supPhone] || '';
            const sEmail = cols[mapIndex.supEmail] || '';
            const sAddr = cols[mapIndex.supAddr] || '';

            if (!sName) continue;

            row.supplierName = sName;
            row.supplierRegNum = sReg;
            row.supplierContact = sContact;
            row.supplierPhone = sPhone;
            row.supplierEmail = sEmail;
            row.supplierAddress = sAddr;

        } else {
            let dateStr = normalizeDate(cols[mapIndex.date]);
            let typeStr = cols[mapIndex.type] || '';
            const name = cols[mapIndex.name] || '';
            const spec = cols[mapIndex.spec] || '';
            const qtyStr = cols[mapIndex.qty] || '0';
            const note = cols[mapIndex.note] || '';
            const targetLoc = cols[mapIndex.loc] || '';
            
            // Optional fields
            const csvCat = cols[mapIndex.cat];
            const csvUnit = cols[mapIndex.unit];
            const minStock = parseInt(cols[mapIndex.min]?.replace(/[^0-9]/g, '')) || 0;
            const maxStock = parseInt(cols[mapIndex.max]?.replace(/[^0-9]/g, '')) || 0;
            
            // Supplier matching for material/transaction mode
            let defaultSupplierId = '';
            const csvSupplierName = cols[mapIndex.matSup];
            
            // Allow matching for both material and transaction modes if supplier column exists
            if ((importMode === 'material' || importMode === 'transaction') && csvSupplierName) {
                const matchedSup = suppliers.find(s => clean(s.name) === clean(csvSupplierName));
                if (matchedSup) {
                    defaultSupplierId = matchedSup.id;
                }
            }

            // Skip empty rows
            if (!name && !qtyStr) continue;

            // Auto-fill Logic based on Mode
            let type = TransactionType.OUTBOUND;
            if (importMode === 'material') {
                // Material Registration Mode Defaults
                if (!dateStr) dateStr = todayStr;
                type = TransactionType.INBOUND; // Default to Inbound for initial stock
            } else {
                // Transaction Mode Logic
                if (typeStr.includes('입고') || typeStr.toLowerCase().includes('inbound')) type = TransactionType.INBOUND;
                else if (typeStr.includes('출고') || typeStr.toLowerCase().includes('outbound')) type = TransactionType.OUTBOUND;
                else if (typeStr.includes('발주') || typeStr.toLowerCase().includes('order')) type = TransactionType.ORDER;
                else if (typeStr.includes('이동') || typeStr.toLowerCase().includes('transfer')) type = TransactionType.TRANSFER;
                else if (typeStr.includes('반납') || typeStr.toLowerCase().includes('return')) type = TransactionType.RETURN;
            }

            // Try match material - 이름+규격 정확히 일치하는 경우만 매칭
            let materialId = '';
            let isNewMaterial = false;

            const matched = materials.find(m => clean(m.name) === clean(name) && clean(m.spec) === clean(spec));
            if (matched) {
                materialId = matched.id;
            } else {
                // 규격이 다르면 완전히 다른 자재이므로 신규 등록으로 처리
                // (기존 looseMatch는 규격이 달라도 이름만 같으면 매칭해서 문제 발생)
                isNewMaterial = true;
            }

            const quantity = parseInt(qtyStr.replace(/[^0-9-]/g, ''));
            
            // Determine category from CSV or default
            let newCategory = MaterialCategory.OTHER;
            if (csvCat) {
                const foundCat = Object.values(MaterialCategory).find(c => c === csvCat || c.includes(csvCat));
                if (foundCat) newCategory = foundCat;
            }

            row.date = dateStr;
            row.type = type;
            row.materialId = materialId;
            row.quantity = isNaN(quantity) ? 0 : quantity;
            // Removed hardcoded '초기 재고 등록' default to allow empty or user input
            row.note = note; 
            row.targetLocation = targetLoc;
            row.originalName = name;
            row.originalSpec = spec;
            row.isNewMaterial = isNewMaterial;
            row.newCategory = newCategory;
            row.newUnit = csvUnit || 'ea';
            row.minStock = minStock;
            row.maxStock = maxStock;
            row.defaultSupplierId = defaultSupplierId;
        }

        rows.push(validateRow(row, materials, importMode));
      }

      setPreviewData(rows);
      setIsProcessing(false);
  };

  const handleRowChange = (index: number, field: keyof ImportRow, value: any) => {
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
                    if (!updatedRow.newCategory) updatedRow.newCategory = MaterialCategory.OTHER;
                    if (!updatedRow.newUnit) updatedRow.newUnit = 'ea';
                } else {
                    updatedRow.isNewMaterial = false;
                    updatedRow.materialId = value;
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

  const downloadTemplate = () => {
    let csvContent = "";
    let fileName = "";
    
    // Header Generation based on Import Mode
    if (importMode === 'supplier') {
        csvContent = "거래처명,사업자번호,담당자,전화번호,이메일,주소\n(주)파이프나라,123-45-67890,홍길동,010-1234-5678,pipe@example.com,서울시 강남구\n한일밸브,234-56-78901,김철수,02-123-4567,,경기도 안양시";
        fileName = "거래처_등록_템플릿.csv";
    } else if (importMode === 'material') {
        csvContent = "품목명,규격,카테고리,단위,재고수량(초기),보관위치,최소재고,목표재고,기본거래처,메모\nPVC 파이프,100A,파이프,본,50,A-01,10,100,(주)파이프나라,초기 재고\n90도 엘보,50A,이음관,ea,20,B-02,5,50,,\n신규 밸브,15A,밸브,ea,0,C-01,5,20,한일밸브,";
        fileName = "자재_등록_템플릿.csv";
    } else {
        csvContent = "날짜(YYYY-MM-DD),구분,품목명,규격,수량,메모,도착위치,거래처,카테고리,단위\n2024-03-01,입고,PVC 파이프,100A,50,정기 입고,,(주)파이프나라,파이프,본\n2024-03-02,이동,90도 엘보,50A,10,창고 정리,B창고,,이음관,ea\n2024-03-03,발주,볼 밸브(나사),15A,100,긴급 발주,,한일밸브,밸브,ea\n2024-03-04,반납,행거,50A,5,현장 잔여 자재 반납,,,기타,ea";
        fileName = "작업내역_템플릿.csv";
    }
    
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
  };

  const getTemplateLabel = () => {
      switch (importMode) {
        case 'supplier': return '거래처 일괄 등록 템플릿 다운로드';
        case 'material': return '자재 일괄 등록 템플릿 다운로드';
        case 'transaction': return '통합 작업 내역 템플릿 다운로드';
        default: return '템플릿 다운로드';
      }
  };

  // 검토 화면 진입 시 첫 오류 행으로 자동 스크롤
  useEffect(() => {
    if (file && previewData.length > 0) {
      const firstErrorIdx = previewData.findIndex(r => r.status === 'error');
      if (firstErrorIdx >= 0) {
        requestAnimationFrame(() => {
          const container = tableContainerRef.current;
          if (!container) return;
          const row = container.querySelector(`[data-row-index="${firstErrorIdx}"]`);
          if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      }
    }
  }, [file, previewData.length > 0]); // previewData 최초 로드 시 1회

  const scrollToNextError = useCallback(() => {
    const container = tableContainerRef.current;
    if (!container) return;
    const errorIndices = previewData
      .map((r, i) => r.status === 'error' ? i : -1)
      .filter(i => i >= 0);
    if (errorIndices.length === 0) return;

    // 현재 보이는 영역 기준으로 다음 오류 찾기
    const containerRect = container.getBoundingClientRect();
    const centerY = containerRect.top + containerRect.height / 2;

    let nextIdx = errorIndices[0]; // 기본: 첫 오류
    for (const idx of errorIndices) {
      const row = container.querySelector(`[data-row-index="${idx}"]`);
      if (row) {
        const rowRect = row.getBoundingClientRect();
        if (rowRect.top > centerY) {
          nextIdx = idx;
          break;
        }
      }
    }

    const targetRow = container.querySelector(`[data-row-index="${nextIdx}"]`);
    if (targetRow) targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [previewData]);

  if (!isOpen) return null;

  const validCount = previewData.filter(r => r.status === 'valid').length;
  const errorCount = previewData.filter(r => r.status === 'error').length;
  const displayData = showErrorsOnly ? previewData.filter(r => r.status === 'error') : previewData;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col h-[90vh] animate-scale-in">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-700 rounded-t-2xl shrink-0">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Upload size={20} className="text-blue-600"/>
            데이터 일괄 업로드
          </h2>
          <button onClick={onClose} aria-label="닫기" className="p-2 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
            <X size={20} className="text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* 스텝 인디케이터 */}
        <div className="px-6 pt-4 pb-0 shrink-0">
          <div className="flex items-center justify-center gap-0">
            {/* Step 1 */}
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                file ? 'bg-green-500 text-white' : 'bg-blue-600 text-white'
              }`}>
                {file ? <CheckCircle2 size={16} /> : '1'}
              </div>
              <span className={`text-sm font-medium ${!file ? 'text-slate-800 dark:text-white' : 'text-green-600 dark:text-green-400'}`}>파일 선택</span>
            </div>
            <div className={`w-12 h-0.5 mx-2 transition-colors ${file ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-600'}`} />
            {/* Step 2 */}
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                file ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-600 text-slate-400 dark:text-slate-500'
              }`}>
                2
              </div>
              <span className={`text-sm font-medium ${file ? 'text-slate-800 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>검토</span>
            </div>
            <div className={`w-12 h-0.5 mx-2 bg-slate-200 dark:bg-slate-600`} />
            {/* Step 3 */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-slate-200 dark:bg-slate-600 text-slate-400 dark:text-slate-500">
                3
              </div>
              <span className="text-sm font-medium text-slate-400 dark:text-slate-500">완료</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-6">
          {!file ? (
            // File Drop Zone
            <div className="flex-1 flex flex-col">
                
                {/* Mode Selection */}
                <div className="flex justify-center mb-6">
                    <div className="bg-slate-100 dark:bg-slate-700 p-1 rounded-xl inline-flex flex-wrap justify-center gap-1">
                        <button
                            onClick={() => setImportMode('transaction')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                importMode === 'transaction' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                        >
                            통합 작업 내역 (발주/입출고 등)
                        </button>
                        <button
                            onClick={() => setImportMode('material')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                importMode === 'material' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                        >
                            자재 일괄 등록 (초기 재고)
                        </button>
                        <button
                            onClick={() => setImportMode('supplier')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1 ${
                                importMode === 'supplier' ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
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
                            setFileError('');
                            setFile(dropped);
                            parseFile(dropped, useEucKr ? 'EUC-KR' : 'UTF-8');
                        } else {
                            setFileError('CSV 또는 Excel(.xlsx) 파일만 가능합니다.');
                        }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 transition-all cursor-pointer ${
                        isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                >
                    <div className={`p-4 rounded-full mb-4 ${isDragging ? 'bg-blue-200 dark:bg-blue-800' : 'bg-white dark:bg-slate-600'}`}>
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
                
                {/* 인라인 에러 메시지 */}
                {fileError && (
                    <div className="mt-3 flex items-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400 animate-fade-in">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{fileError}</span>
                    </div>
                )}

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
                    if(f) { setFileError(''); setFile(f); parseFile(f, useEucKr ? 'EUC-KR' : 'UTF-8'); }
                }} />
            </div>
          ) : (
            // Data Editor
            <div className="flex flex-col h-full">
                <div className="flex justify-between items-center mb-4 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-800 dark:text-white">{file.name}</span>
                        <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-slate-500 dark:text-slate-400">
                            {importMode === 'supplier' ? '거래처 모드' : importMode === 'material' ? '자재 등록 모드' : '통합 작업 내역 모드'}
                        </span>
                        <div className="flex gap-2 ml-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${validCount > 0 ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                                정상 {validCount}건
                            </span>
                            {errorCount > 0 && (
                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 flex items-center gap-1">
                                    <AlertCircle size={12} /> 오류 {errorCount}건
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {errorCount > 0 && (
                            <>
                                <button
                                    onClick={() => setShowErrorsOnly(!showErrorsOnly)}
                                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                                        showErrorsOnly
                                            ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
                                            : 'bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-500'
                                    }`}
                                >
                                    <Filter size={12} />
                                    오류만 보기
                                </button>
                                <button
                                    onClick={scrollToNextError}
                                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-500 transition-colors"
                                >
                                    <ChevronDown size={12} />
                                    다음 오류
                                </button>
                            </>
                        )}
                        <button onClick={() => { setFile(null); setPreviewData([]); setShowErrorsOnly(false); }} className="text-sm text-red-500 dark:text-red-400 hover:underline">
                            다른 파일 선택
                        </button>
                    </div>
                </div>

                <div ref={tableContainerRef} className="flex-1 overflow-auto border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 relative shadow-inner">
                    {isProcessing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 dark:bg-slate-800/90 z-20">
                            <Loader2 className="animate-spin text-blue-500 mb-2" size={32} />
                            <span className="text-sm text-slate-500 dark:text-slate-400">데이터 분석 중...</span>
                        </div>
                    )}

                    <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-700 sticky top-0 z-10 shadow-sm">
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
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {displayData.map((row) => {
                                const idx = previewData.indexOf(row);
                                const isError = row.status === 'error';
                                return (
                                    <tr key={row.id || idx} data-row-index={idx} className={`group transition-colors ${isError ? 'bg-red-50/30 dark:bg-red-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}>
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
                                                            !row.supplierName ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:border-blue-500'
                                                        }`}
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierRegNum}
                                                        onChange={(e) => handleRowChange(idx, 'supplierRegNum', e.target.value)}
                                                        className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierContact}
                                                        onChange={(e) => handleRowChange(idx, 'supplierContact', e.target.value)}
                                                        className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <input
                                                        type="text"
                                                        value={row.supplierPhone}
                                                        onChange={(e) => handleRowChange(idx, 'supplierPhone', e.target.value)}
                                                        className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                    />
                                                </td>
                                                <td className="p-2 align-top pt-3">
                                                    <div className="flex flex-col gap-1">
                                                        <input
                                                            type="text"
                                                            placeholder="이메일"
                                                            value={row.supplierEmail}
                                                            onChange={(e) => handleRowChange(idx, 'supplierEmail', e.target.value)}
                                                            className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="주소"
                                                            value={row.supplierAddress}
                                                            onChange={(e) => handleRowChange(idx, 'supplierAddress', e.target.value)}
                                                            className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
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
                                                                    !row.date || isNaN(new Date(row.date).getTime()) ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:border-blue-500'
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="p-2 align-top pt-3">
                                                            <select
                                                                value={row.type}
                                                                onChange={(e) => handleRowChange(idx, 'type', e.target.value)}
                                                                className="w-full border border-slate-200 dark:border-slate-600 rounded px-1 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                            >
                                                                {Object.values(TransactionType).map(t => <option key={t} value={t}>{t}</option>)}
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
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 font-medium"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="규격"
                                                                        value={row.originalSpec}
                                                                        onChange={(e) => handleRowChange(idx, 'originalSpec', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
                                                                    />
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    <select
                                                                        value={row.newCategory}
                                                                        onChange={(e) => handleRowChange(idx, 'newCategory', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-1 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                                    >
                                                                        {Object.values(MaterialCategory).map(c => (
                                                                            <option key={c} value={c}>{c}</option>
                                                                        ))}
                                                                    </select>
                                                                    <input
                                                                        type="text"
                                                                        placeholder="단위 (ea)"
                                                                        value={row.newUnit}
                                                                        onChange={(e) => handleRowChange(idx, 'newUnit', e.target.value)}
                                                                        className="w-full border border-blue-200 dark:border-blue-700 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
                                                                    />
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <select
                                                                value={row.materialId}
                                                                onChange={(e) => handleRowChange(idx, 'materialId', e.target.value)}
                                                                className={`w-full border rounded px-2 py-2 text-xs outline-none focus:ring-1 ${
                                                                    !row.materialId ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700 dark:text-white' : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:border-blue-500'
                                                                }`}
                                                            >
                                                                <option value="">(자재 선택 필수)</option>
                                                                <option value="NEW_MATERIAL" className="font-bold text-blue-600">+ 신규 자재로 등록</option>
                                                                <optgroup label="기존 자재 목록">
                                                                    {sortedMaterialOptions.map(m => (
                                                                        <option key={m.id} value={m.id}>
                                                                            {m.name} ({m.spec})
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                            </select>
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
                                                            row.quantity < 0 || isNaN(row.quantity) ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700' : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:border-blue-500'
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
                                                            className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
                                                        />
                                                        {(row.type === TransactionType.TRANSFER || importMode === 'material') && (
                                                            <input
                                                                type="text"
                                                                placeholder="보관/도착 위치"
                                                                value={row.targetLocation || ''}
                                                                onChange={(e) => handleRowChange(idx, 'targetLocation', e.target.value)}
                                                                className={`w-full border rounded px-2 py-1 text-xs outline-none focus:ring-1 ${
                                                                    row.type === TransactionType.TRANSFER && !row.targetLocation ? 'border-red-300 bg-red-50 dark:bg-red-900/30 dark:border-red-700 placeholder-red-300 dark:placeholder-red-400' : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white dark:placeholder-slate-400 focus:border-purple-500'
                                                                }`}
                                                            />
                                                        )}
                                                        {/* Min/Max Stock Inputs (Only for new materials or material mode) */}
                                                        {(row.isNewMaterial || importMode === 'material') && (
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="number"
                                                                    placeholder="최소(Min)"
                                                                    title="최소 안전 재고"
                                                                    value={row.minStock || ''}
                                                                    onChange={(e) => handleRowChange(idx, 'minStock', parseInt(e.target.value))}
                                                                    onWheel={(e) => e.currentTarget.blur()}
                                                                    className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 text-red-600 dark:text-red-400 bg-white dark:bg-slate-700 dark:placeholder-slate-400"
                                                                />
                                                                <input
                                                                    type="number"
                                                                    placeholder="최대(Max)"
                                                                    title="목표 재고"
                                                                    value={row.maxStock || ''}
                                                                    onChange={(e) => handleRowChange(idx, 'maxStock', parseInt(e.target.value))}
                                                                    onWheel={(e) => e.currentTarget.blur()}
                                                                    className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 text-green-600 dark:text-green-400 bg-white dark:bg-slate-700 dark:placeholder-slate-400"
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
                                                                    className="w-full border border-slate-200 dark:border-slate-600 rounded px-2 py-1 pl-6 text-xs outline-none focus:border-blue-500 bg-white dark:bg-slate-700 dark:text-white"
                                                                >
                                                                    <option value="">(거래처 미지정)</option>
                                                                    {suppliers.map(s => (
                                                                        <option key={s.id} value={s.id}>{s.name}</option>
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
                <div className="mt-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg border border-slate-100 dark:border-slate-600">
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <HelpCircle size={16} className="text-slate-400 dark:text-slate-500" />
                        <span>
                            {importMode === 'supplier'
                                ? '거래처명은 필수입니다.'
                                : importMode === 'material'
                                    ? '초기 재고가 0인 경우 트랜잭션 없이 자재 정보만 등록됩니다.'
                                    : '매칭되지 않은 자재는 자동으로 신규 등록됩니다.'}
                        </span>
                    </div>

                    {/* Update Toggle Checkbox */}
                    {importMode !== 'transaction' && (
                        <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 px-3 py-1.5 rounded-lg shadow-sm hover:bg-slate-50 dark:hover:bg-slate-500 transition-colors">
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${isUpdateMode ? 'bg-blue-600 border-blue-600' : 'border-slate-300 dark:border-slate-500'}`}>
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

        <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-700 rounded-b-2xl shrink-0">
            <button onClick={onClose} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors text-sm">
                취소
            </button>
            <button
                onClick={handleImport}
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
