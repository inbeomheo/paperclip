import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { InventoryReportRow, PurchaseReportRow, ReportSummary } from '../types/report';

interface PdfReportOptions {
  title: string;
  period: string;
  summary: ReportSummary;
  inventoryRows?: InventoryReportRow[];
  purchaseRows?: PurchaseReportRow[];
}

export const generateReportPDF = async (options: PdfReportOptions): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  // 표지
  const coverPage = doc.addPage([595, 842]);
  coverPage.drawText(options.title, { x: 50, y: 700, size: 28, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
  coverPage.drawText(options.period, { x: 50, y: 660, size: 14, font, color: rgb(0.4, 0.4, 0.4) });
  coverPage.drawText(`Generated: ${new Date().toLocaleDateString('ko-KR')}`, { x: 50, y: 630, size: 10, font, color: rgb(0.6, 0.6, 0.6) });

  // 요약
  const summaryPage = doc.addPage([595, 842]);
  let y = 780;
  summaryPage.drawText('Summary', { x: 50, y, size: 20, font: boldFont });
  y -= 40;
  const items = [
    ['Total Materials', String(options.summary.totalMaterials)],
    ['Total Inbound', String(options.summary.totalInbound)],
    ['Total Outbound', String(options.summary.totalOutbound)],
    ['Total Cost', options.summary.totalCost.toLocaleString() + ' KRW'],
    ['Low Stock Alerts', String(options.summary.lowStockCount)],
  ];
  for (const [label, value] of items) {
    summaryPage.drawText(label, { x: 50, y, size: 11, font, color: rgb(0.4, 0.4, 0.4) });
    summaryPage.drawText(value, { x: 250, y, size: 11, font: boldFont });
    y -= 25;
  }

  // 재고 상세
  if (options.inventoryRows && options.inventoryRows.length > 0) {
    let page = doc.addPage([595, 842]);
    y = 780;
    page.drawText('Inventory Detail', { x: 50, y, size: 16, font: boldFont });
    y -= 30;
    const headers = ['Name', 'Spec', 'Opening', 'In', 'Out', 'Closing'];
    const xPos = [50, 180, 300, 360, 420, 480];
    headers.forEach((h, i) => {
      page.drawText(h, { x: xPos[i], y, size: 9, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    });
    y -= 20;
    for (const row of options.inventoryRows) {
      if (y < 50) { page = doc.addPage([595, 842]); y = 780; }
      const vals = [row.materialName, row.spec, String(row.openingStock), String(row.totalInbound), String(row.totalOutbound), String(row.closingStock)];
      vals.forEach((v, i) => { page.drawText(v.slice(0, 25), { x: xPos[i], y, size: 9, font }); });
      y -= 18;
    }
  }

  // 발주 상세
  if (options.purchaseRows && options.purchaseRows.length > 0) {
    let page = doc.addPage([595, 842]);
    y = 780;
    page.drawText('Purchase Analysis', { x: 50, y, size: 16, font: boldFont });
    y -= 30;
    const headers = ['Supplier', 'Orders', 'Amount', 'Lead Days', 'On-Time'];
    const xPos = [50, 200, 280, 380, 460];
    headers.forEach((h, i) => {
      page.drawText(h, { x: xPos[i], y, size: 9, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    });
    y -= 20;
    for (const row of options.purchaseRows) {
      if (y < 50) { page = doc.addPage([595, 842]); y = 780; }
      const vals = [row.supplierName.slice(0, 20), String(row.orderCount), row.totalAmount.toLocaleString(), String(row.avgLeadDays), row.onTimeRate + '%'];
      vals.forEach((v, i) => { page.drawText(v, { x: xPos[i], y, size: 9, font }); });
      y -= 18;
    }
  }

  return doc.save();
};

export const downloadPDF = (pdfBytes: Uint8Array, filename: string) => {
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
