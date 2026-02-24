import { ReportSummary, InventoryReportRow, PurchaseReportRow, CostReportRow } from '../types/report';

interface ExcelReportOptions {
  title: string;
  period: string;
  summary: ReportSummary;
  inventoryRows?: InventoryReportRow[];
  purchaseRows?: PurchaseReportRow[];
  costRows?: CostReportRow[];
}

export async function generateExcelReport(options: ExcelReportOptions): Promise<Uint8Array> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PipeMaster';
  workbook.created = new Date();

  // 헤더 스타일
  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF2563EB' } },
    alignment: { horizontal: 'center' as const, vertical: 'middle' as const },
    border: {
      top: { style: 'thin' as const },
      bottom: { style: 'thin' as const },
      left: { style: 'thin' as const },
      right: { style: 'thin' as const },
    },
  };

  const cellBorder = {
    top: { style: 'thin' as const },
    bottom: { style: 'thin' as const },
    left: { style: 'thin' as const },
    right: { style: 'thin' as const },
  };

  // === 요약 시트 ===
  const summarySheet = workbook.addWorksheet('요약');
  summarySheet.columns = [
    { header: '항목', key: 'label', width: 25 },
    { header: '값', key: 'value', width: 20 },
  ];
  summarySheet.getRow(1).eachCell(cell => Object.assign(cell, headerStyle));
  summarySheet.addRow({ label: '보고서 제목', value: options.title });
  summarySheet.addRow({ label: '기간', value: options.period });
  summarySheet.addRow({ label: '총 자재 수', value: options.summary.totalMaterials });
  summarySheet.addRow({ label: '총 입고량', value: options.summary.totalInbound });
  summarySheet.addRow({ label: '총 출고량', value: options.summary.totalOutbound });
  summarySheet.addRow({ label: '총 비용', value: options.summary.totalCost });
  summarySheet.addRow({ label: '저재고 품목', value: options.summary.lowStockCount });

  // === 재고 현황 시트 ===
  if (options.inventoryRows && options.inventoryRows.length > 0) {
    const invSheet = workbook.addWorksheet('재고 현황');
    invSheet.columns = [
      { header: '자재명', key: 'materialName', width: 20 },
      { header: '규격', key: 'spec', width: 15 },
      { header: '카테고리', key: 'category', width: 12 },
      { header: '단위', key: 'unit', width: 8 },
      { header: '기초재고', key: 'openingStock', width: 12 },
      { header: '입고', key: 'totalInbound', width: 10 },
      { header: '출고', key: 'totalOutbound', width: 10 },
      { header: '기말재고', key: 'closingStock', width: 12 },
      { header: '회전율', key: 'turnoverRate', width: 10 },
    ];
    invSheet.getRow(1).eachCell(cell => Object.assign(cell, headerStyle));
    options.inventoryRows.forEach(row => {
      const r = invSheet.addRow({
        materialName: row.materialName,
        spec: row.spec,
        category: row.category,
        unit: row.unit,
        openingStock: row.openingStock,
        totalInbound: row.totalInbound,
        totalOutbound: row.totalOutbound,
        closingStock: row.closingStock,
        turnoverRate: Math.round(row.turnoverRate * 100) / 100,
      });
      r.eachCell(cell => { cell.border = cellBorder; });
    });
  }

  // === 발주 분석 시트 ===
  if (options.purchaseRows && options.purchaseRows.length > 0) {
    const purSheet = workbook.addWorksheet('발주 분석');
    purSheet.columns = [
      { header: '거래처', key: 'supplierName', width: 20 },
      { header: '발주 건수', key: 'orderCount', width: 12 },
      { header: '총 금액', key: 'totalAmount', width: 15 },
      { header: '평균 리드타임(일)', key: 'avgLeadDays', width: 18 },
      { header: '납기 준수율', key: 'onTimeRate', width: 12 },
    ];
    purSheet.getRow(1).eachCell(cell => Object.assign(cell, headerStyle));
    options.purchaseRows.forEach(row => {
      const r = purSheet.addRow({
        supplierName: row.supplierName,
        orderCount: row.orderCount,
        totalAmount: row.totalAmount,
        avgLeadDays: Math.round(row.avgLeadDays),
        onTimeRate: `${Math.round(row.onTimeRate * 100)}%`,
      });
      r.eachCell(cell => { cell.border = cellBorder; });
    });
  }

  // === 비용 추이 시트 ===
  if (options.costRows && options.costRows.length > 0) {
    const costSheet = workbook.addWorksheet('비용 추이');
    costSheet.columns = [
      { header: '월', key: 'month', width: 12 },
      { header: '총 비용', key: 'totalCost', width: 15 },
    ];
    costSheet.getRow(1).eachCell(cell => Object.assign(cell, headerStyle));
    options.costRows.forEach(row => {
      const r = costSheet.addRow({
        month: row.month,
        totalCost: row.totalCost,
      });
      r.eachCell(cell => { cell.border = cellBorder; });
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export function downloadExcel(data: Uint8Array, filename: string): void {
  const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
