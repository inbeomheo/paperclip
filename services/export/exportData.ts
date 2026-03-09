import { TransactionType } from '../../types';
import type { ExportContext, ExportFormat, ExportOptions } from './types';

type ExportCellValue = string | number | null | undefined;
type ExportRow = ExportCellValue[];

interface ExportPreparedData {
  headerLabels: string[];
  rows: ExportRow[];
}

type ExportColumnMap = Record<string, string>;

export const buildExportData = (
  options: ExportOptions,
  context: ExportContext
): ExportPreparedData => {
  const { type, startDate, endDate, selectedColumns, expandItems } = options;
  const { materials: activeMaterials, transactions: activeTransactions, suppliers: activeSuppliers } = context;

  const formatDate = (value: string) => new Date(value).toLocaleString();

  const buildRows = (headerLabels: string[], rows: ExportRow[]): ExportPreparedData => ({
    headerLabels,
    rows
  });

  if (type === 'inventory') {
    const statsMap = new Map<string, { in: number; out: number; pending: number; ordered: number }>();

    activeTransactions.forEach((t) => {
      if (t.status === 'CANCELLED') return;
      t.items.forEach((item) => {
        if (!statsMap.has(item.materialId)) {
          statsMap.set(item.materialId, { in: 0, out: 0, pending: 0, ordered: 0 });
        }
        const stat = statsMap.get(item.materialId)!;
        if (t.type === TransactionType.INBOUND || t.type === TransactionType.RETURN) {
          stat.in += item.quantity;
        } else if (t.type === TransactionType.OUTBOUND) {
          stat.out += item.quantity;
        } else if (t.type === TransactionType.ORDER) {
          stat.ordered += item.quantity;
          if (t.status !== 'COMPLETED') {
            const received = item.receivedQuantity || 0;
            stat.pending += Math.max(0, item.quantity - received);
          }
        }
      });
    });

    const inventoryMap: ExportColumnMap = {
      Name: '품목명',
      Category: '카테고리',
      Spec: '규격',
      Unit: '단위',
      Quantity: '현재고(Stock)',
      TotalIn: '총 입고(In)',
      TotalOut: '총 출고(Out)',
      TotalPending: '입고 대기',
      TotalOrdered: '총 발주량',
      MinStock: '최소재고',
      MaxStock: '목표재고',
      Location: '위치',
      Supplier: '기본거래처',
      Note: '비고'
    };

    const rows = activeMaterials.map((m) => [
      m.name,
      m.category,
      m.spec,
      m.unit,
      m.quantity,
      statsMap.get(m.id)?.in || 0,
      statsMap.get(m.id)?.out || 0,
      statsMap.get(m.id)?.pending || 0,
      statsMap.get(m.id)?.ordered || 0,
      m.minStockLevel,
      m.maxStockLevel,
      m.location,
      activeSuppliers.find((s) => s.id === m.defaultSupplierId)?.name || '',
      m.note
    ]);

    const columnOrder = Object.keys(inventoryMap);
    const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : columnOrder;
    const headerLabels = columns.map((col) => inventoryMap[col] || col);

    const mappedRows = rows.map((row) => {
      const material: Record<string, ExportCellValue> = {
        Name: row[0],
        Category: row[1],
        Spec: row[2],
        Unit: row[3],
        Quantity: row[4],
        TotalIn: row[5],
        TotalOut: row[6],
        TotalPending: row[7],
        TotalOrdered: row[8],
        MinStock: row[9],
        MaxStock: row[10],
        Location: row[11],
        Supplier: row[12],
        Note: row[13]
      };
      return columns.map((col) => material[col]);
    });

    return buildRows(headerLabels, mappedRows);
  }

  if (type === 'project') {
    const projectStats: Record<string, [string, string, string, string, number, string, string]> = {};
    let filteredTransactions = activeTransactions.filter((t) => t.type === TransactionType.OUTBOUND && !!t.projectName);

    if (startDate) filteredTransactions = filteredTransactions.filter((t) => t.date >= startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filteredTransactions = filteredTransactions.filter((t) => new Date(t.date) <= end);
    }

    filteredTransactions.forEach((tx) => {
      if (!tx.projectName) return;
      tx.items.forEach((item) => {
        const key = `${tx.projectName}-${item.materialId}`;
        if (!projectStats[key]) {
          const mat = activeMaterials.find((m) => m.id === item.materialId);
          projectStats[key] = [
            tx.projectName,
            mat?.name || '미등록',
            mat?.spec || '',
            mat?.category || '',
            0,
            mat?.unit || '',
            ''
          ];
        }

        projectStats[key][4] += item.quantity;
        if (!projectStats[key][6] || tx.date > projectStats[key][6]) {
          projectStats[key][6] = tx.date.split('T')[0];
        }
      });
    });

    const projectMap: ExportColumnMap = {
      Project: '현장명',
      ItemName: '품목명',
      ItemSpec: '규격',
      Category: '카테고리',
      TotalUsed: '총 사용량',
      Unit: '단위',
      LastDate: '최근 작업일'
    };

    const columns = selectedColumns && selectedColumns.length > 0
      ? selectedColumns
      : Object.keys(projectMap);
    const headerLabels = columns.map((col) => projectMap[col] || col);

    const rows = Object.values(projectStats).map((rowArray) => {
      const mapped = {
        Project: rowArray[0],
        ItemName: rowArray[1],
        ItemSpec: rowArray[2],
        Category: rowArray[3],
        TotalUsed: rowArray[4],
        Unit: rowArray[5],
        LastDate: rowArray[6]
      };
      return columns.map((col) => mapped[col as keyof typeof mapped]);
    });

    return buildRows(headerLabels, rows);
  }

  let filteredTransactions = activeTransactions;
  if (startDate) filteredTransactions = filteredTransactions.filter((t) => t.date >= startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filteredTransactions = filteredTransactions.filter((t) => new Date(t.date) <= end);
  }

  if (expandItems) {
    const historyMap: ExportColumnMap = {
      Date: '날짜',
      Type: '구분',
      Status: '상태',
      ItemName: '품목명',
      ItemSpec: '규격',
      Quantity: '수량',
      Unit: '단위',
      Target: '현장/거래처/위치',
      Note: '메모',
      HeatNo: 'Heat No.'
    };

    const columns = selectedColumns && selectedColumns.length > 0 ? selectedColumns : Object.keys(historyMap);
    const headerLabels = columns.map((col) => historyMap[col] || col);

    const rows: ExportRow[] = [];
    filteredTransactions.forEach((t) => {
      const commonData: Record<string, ExportCellValue> = {
        Date: formatDate(t.date),
        Type: t.type,
        Status: t.status || (t.type === TransactionType.ORDER ? 'PENDING' : 'COMPLETED'),
        Target: t.projectName || t.targetLocation || (t.supplierId ? activeSuppliers.find((s) => s.id === t.supplierId)?.name : '') || '',
        Note: t.note || '',
        HeatNo: t.metadata?.heatNumbers?.join(', ') || ''
      };

      t.items.forEach((item) => {
        const m = activeMaterials.find((mat) => mat.id === item.materialId);
        const rowData: Record<string, ExportCellValue> = {
          ...commonData,
          ItemName: m?.name || '미등록',
          ItemSpec: m?.spec || '',
          Quantity: item.quantity,
          Unit: m?.unit || ''
        };
        rows.push(columns.map((col) => rowData[col]));
      });
    });

    return buildRows(headerLabels, rows);
  }

  const historyMap: ExportColumnMap = {
    Date: '날짜',
    Type: '구분',
    Status: '상태',
    ItemName: '품목명',
    ItemSpec: '규격',
    Quantity: '수량',
    Unit: '단위',
    Target: '현장/거래처/위치',
    Items: '품목 내역',
    Note: '메모',
    HeatNo: 'Heat No.'
  };

  const columns = selectedColumns && selectedColumns.length > 0
    ? selectedColumns
    : Object.keys(historyMap);
  const headerLabels = columns.map((col) => historyMap[col] || col);

  const rows = filteredTransactions.map((t) => {
    const itemsSummary = t.items.map((i) => {
      const m = activeMaterials.find((mat) => mat.id === i.materialId);
      return `${m?.name || '미등록'}(${i.quantity})`;
    }).join('; ');

    const firstItem = t.items[0];
    const firstMat = firstItem ? activeMaterials.find((m) => m.id === firstItem.materialId) : undefined;

    const rowData: Record<string, ExportCellValue> = {
      Date: formatDate(t.date),
      Type: t.type,
      Status: t.status || (t.type === TransactionType.ORDER ? 'PENDING' : 'COMPLETED'),
      ItemName: firstMat?.name || '미등록',
      ItemSpec: firstMat?.spec || '',
      Quantity: firstItem?.quantity ?? 0,
      Unit: firstMat?.unit || '',
      Target: t.projectName || t.targetLocation || (t.supplierId ? activeSuppliers.find((s) => s.id === t.supplierId)?.name : '') || '',
      Items: itemsSummary,
      Note: t.note || '',
      HeatNo: t.metadata?.heatNumbers?.join(', ') || ''
    };
    return columns.map((col) => rowData[col]);
  });

  return buildRows(headerLabels, rows);
};

export const escapeCsv = (value: ExportCellValue): string => {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
};

export const createCsvContent = (headerLabels: string[], rows: ExportRow[]): string => {
  const escaped = rows.map((row) => row.map((cell) => escapeCsv(cell)));
  return `\uFEFF${[headerLabels, ...escaped].map((r) => r.join(',')).join('\n')}\n`;
};

const triggerDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 100);
};

export const downloadExportFile = async (
  options: ExportOptions,
  payload: ExportPreparedData
): Promise<void> => {
  const format: ExportFormat = options.format || 'csv';
  const filename = `${options.filename || 'export'}.${format}`;

  if (format === 'xlsx') {
    const ExcelJSModule = await import('exceljs');
    const ExcelJS = ExcelJSModule.default || ExcelJSModule;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');

    worksheet.addRow(payload.headerLabels);
    payload.rows.forEach((row) => worksheet.addRow(row));

    worksheet.columns.forEach((column, colIndex) => {
      const maxLength = Math.max(
        payload.headerLabels[colIndex]?.length || 0,
        ...payload.rows.map((row) => String(row[colIndex] || '').length)
      );
      column.width = Math.min(maxLength + 2, 50);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    triggerDownload(blob, filename);
  } else {
    const csvContent = createCsvContent(payload.headerLabels, payload.rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename);
  }
};
