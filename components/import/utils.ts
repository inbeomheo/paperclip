/**
 * Import 모달 유틸리티 함수
 */

import { Material, TransactionType, MaterialCategory, Supplier } from '../../types';
import { ImportRow, ImportMode, ColumnMapIndex } from './types';
import { validateMaterial } from '../../utils/validation';

// 공통 헬퍼에서 import
import { naturalSort } from '../../utils';

// 재export
export { naturalSort };

// Clean string for comparison
export const cleanString = (str: string): string => str ? str.replace(/\s+/g, '').toLowerCase() : '';

/**
 * Validate a single import row
 */
export const validateRow = (row: ImportRow, materials: Material[], mode: ImportMode): ImportRow => {
    const errors: string[] = [];

    // 1. Supplier Validation
    if (mode === 'supplier') {
        if (!row.supplierName || !row.supplierName.trim()) {
            errors.push('거래처명 필수');
        }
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
            const matValidation = validateMaterial({
                name: row.originalName,
                spec: row.originalSpec,
                unit: row.newUnit,
            });
            if (!matValidation.isValid) {
                errors.push(...matValidation.errors);
            }
            if (row.originalName?.trim()) {
                // 중복 자재 검사
                const isDuplicate = materials.some(
                    m => cleanString(m.name) === cleanString(row.originalName) &&
                         cleanString(m.spec) === cleanString(row.originalSpec)
                );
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

/**
 * Normalize date string to YYYY-MM-DD format
 */
export const normalizeDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const cleaned = dateStr.trim().replace(/[\.\/]/g, '-');
    const date = new Date(cleaned);

    if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return dateStr;
};

/**
 * Parse CSV line handling quotes
 */
export const parseCSVLine = (text: string): string[] => {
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

/**
 * Check if file is Excel format
 */
export const isExcelFile = (filename: string): boolean => {
    const ext = filename.toLowerCase().split('.').pop();
    return ext === 'xlsx' || ext === 'xls';
};

/**
 * Get column mapping from headers
 */
export const getColumnMapping = (headers: string[]): ColumnMapIndex => {
    const normalizedHeaders = headers.map(h => h.toLowerCase().replace(/\s+/g, ''));

    return {
        date: normalizedHeaders.findIndex(h => h.includes('날짜') || h.includes('date') || h.includes('일자')),
        type: normalizedHeaders.findIndex(h => h.includes('구분') || h.includes('type') || h.includes('유형')),
        name: normalizedHeaders.findIndex(h => h.includes('품목') || h.includes('name') || h.includes('이름') || h.includes('자재')),
        spec: normalizedHeaders.findIndex(h => h.includes('규격') || h.includes('spec')),
        qty: normalizedHeaders.findIndex(h => h.includes('수량') || h.includes('quantity') || h.includes('qty') || h.includes('재고')),
        note: normalizedHeaders.findIndex(h => h.includes('메모') || h.includes('note') || h.includes('비고')),
        loc: normalizedHeaders.findIndex(h => h.includes('위치') || h.includes('location') || h.includes('도착')),
        cat: normalizedHeaders.findIndex(h => h.includes('카테고리') || h.includes('category')),
        unit: normalizedHeaders.findIndex(h => h.includes('단위') || h.includes('unit')),
        min: normalizedHeaders.findIndex(h => h.includes('최소') || h.includes('min') || h.includes('안전')),
        max: normalizedHeaders.findIndex(h => h.includes('최대') || h.includes('max') || h.includes('목표')),
        matSup: normalizedHeaders.findIndex(h => h.includes('거래처') || h.includes('공급') || h.includes('supplier')),
        supName: normalizedHeaders.findIndex(h => h.includes('거래처') || h.includes('업체') || h.includes('상호')),
        supReg: normalizedHeaders.findIndex(h => h.includes('사업자') || h.includes('등록번호')),
        supContact: normalizedHeaders.findIndex(h => h.includes('담당자') || h.includes('대표')),
        supPhone: normalizedHeaders.findIndex(h => h.includes('전화') || h.includes('연락처')),
        supEmail: normalizedHeaders.findIndex(h => h.includes('이메일') || h.includes('email')),
        supAddr: normalizedHeaders.findIndex(h => h.includes('주소') || h.includes('address')),
    };
};

/**
 * Get today's date string in YYYY-MM-DD format
 */
export const getTodayString = (): string => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Parse transaction type from string
 */
export const parseTransactionType = (typeStr: string): TransactionType => {
    if (typeStr.includes('입고') || typeStr.toLowerCase().includes('inbound')) return TransactionType.INBOUND;
    if (typeStr.includes('출고') || typeStr.toLowerCase().includes('outbound')) return TransactionType.OUTBOUND;
    if (typeStr.includes('발주') || typeStr.toLowerCase().includes('order')) return TransactionType.ORDER;
    if (typeStr.includes('이동') || typeStr.toLowerCase().includes('transfer')) return TransactionType.TRANSFER;
    if (typeStr.includes('반납') || typeStr.toLowerCase().includes('return')) return TransactionType.RETURN;
    return TransactionType.OUTBOUND;
};

/**
 * Parse category from string
 */
export const parseCategory = (catStr: string): MaterialCategory => {
    if (!catStr) return MaterialCategory.OTHER;
    const foundCat = Object.values(MaterialCategory).find(c => c === catStr || c.includes(catStr));
    return foundCat || MaterialCategory.OTHER;
};

/**
 * Generate CSV template content based on mode
 */
export const generateTemplateContent = (mode: ImportMode): { content: string; filename: string } => {
    switch (mode) {
        case 'supplier':
            return {
                content: "거래처명,사업자번호,담당자,전화번호,이메일,주소\n(주)파이프나라,123-45-67890,홍길동,010-1234-5678,pipe@example.com,서울시 강남구\n한일밸브,234-56-78901,김철수,02-123-4567,,경기도 안양시",
                filename: "거래처_등록_템플릿.csv"
            };
        case 'material':
            return {
                content: "품목명,규격,카테고리,단위,재고수량(초기),보관위치,최소재고,목표재고,기본거래처,메모\nPVC 파이프,100A,파이프,본,50,A-01,10,100,(주)파이프나라,초기 재고\n90도 엘보,50A,이음관,ea,20,B-02,5,50,,\n신규 밸브,15A,밸브,ea,0,C-01,5,20,한일밸브,",
                filename: "자재_등록_템플릿.csv"
            };
        case 'transaction':
        default:
            return {
                content: "날짜(YYYY-MM-DD),구분,품목명,규격,수량,메모,도착위치,거래처,카테고리,단위\n2024-03-01,입고,PVC 파이프,100A,50,정기 입고,,(주)파이프나라,파이프,본\n2024-03-02,이동,90도 엘보,50A,10,창고 정리,B창고,,이음관,ea\n2024-03-03,발주,볼 밸브(나사),15A,100,긴급 발주,,한일밸브,밸브,ea\n2024-03-04,반납,행거,50A,5,현장 잔여 자재 반납,,,기타,ea",
                filename: "작업내역_템플릿.csv"
            };
    }
};

/**
 * Download template file
 */
export const downloadTemplate = (mode: ImportMode): void => {
    const { content, filename } = generateTemplateContent(mode);
    const blob = new Blob(["\uFEFF" + content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
};

/**
 * Get template label based on mode
 */
export const getTemplateLabel = (mode: ImportMode): string => {
    switch (mode) {
        case 'supplier': return '거래처 일괄 등록 템플릿 다운로드';
        case 'material': return '자재 일괄 등록 템플릿 다운로드';
        case 'transaction': return '통합 작업 내역 템플릿 다운로드';
        default: return '템플릿 다운로드';
    }
};

/**
 * Process parsed CSV/Excel lines into ImportRow array
 * Pure data transformation - no React state dependencies
 */
export const processLinesToRows = (
    lines: string[],
    importMode: ImportMode,
    materials: Material[],
    suppliers: Supplier[]
): ImportRow[] => {
    const rows: ImportRow[] = [];

    if (lines.length === 0) return rows;

    // Header Detection
    const firstLineCols = parseCSVLine(lines[0]);
    const mapIndex = getColumnMapping(firstLineCols);

    const hasHeader = (importMode === 'supplier' ? mapIndex.supName > -1 : mapIndex.name > -1);
    const startRow = hasHeader ? 1 : 0;

    const todayStr = getTodayString();

    for (let i = startRow; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        // Pad columns
        while (cols.length <= 25) cols.push('');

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
            const typeStr = cols[mapIndex.type] || '';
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

            if ((importMode === 'material' || importMode === 'transaction') && csvSupplierName) {
                const matchedSup = suppliers.find(s => cleanString(s.name) === cleanString(csvSupplierName));
                if (matchedSup) {
                    defaultSupplierId = matchedSup.id;
                }
            }

            // Skip empty rows
            if (!name && !qtyStr) continue;

            // Auto-fill Logic based on Mode
            let type = TransactionType.OUTBOUND;
            if (importMode === 'material') {
                if (!dateStr) dateStr = todayStr;
                type = TransactionType.INBOUND;
            } else {
                type = parseTransactionType(typeStr);
            }

            // Try match material
            let materialId = '';
            let isNewMaterial = false;
            let matchType: 'exact' | 'loose' | 'manual' | 'none' = 'none';

            const matched = materials.find(m => cleanString(m.name) === cleanString(name) && cleanString(m.spec) === cleanString(spec));
            if (matched) {
                materialId = matched.id;
                matchType = 'exact';
            } else {
                const looseMatch = materials.find(m => cleanString(m.name) === cleanString(name));
                if (looseMatch) {
                    materialId = looseMatch.id;
                    matchType = 'loose';
                } else {
                    isNewMaterial = true;
                    matchType = 'none';
                }
            }

            const quantity = parseInt(qtyStr.replace(/[^0-9-]/g, ''));

            // Determine category from CSV or default
            const newCategory = parseCategory(csvCat);

            row.date = dateStr;
            row.type = type;
            row.materialId = materialId;
            row.quantity = isNaN(quantity) ? 0 : quantity;
            row.note = note;
            row.targetLocation = targetLoc;
            row.originalName = name;
            row.originalSpec = spec;
            row.isNewMaterial = isNewMaterial;
            row.matchType = matchType;
            row.newCategory = newCategory;
            row.newUnit = csvUnit || 'ea';
            row.minStock = minStock;
            row.maxStock = maxStock;
            row.defaultSupplierId = defaultSupplierId;
        }

        rows.push(validateRow(row, materials, importMode));
    }

    return rows;
};
