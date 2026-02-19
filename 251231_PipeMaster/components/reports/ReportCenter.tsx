// components/reports/ReportCenter.tsx
import React, { useState } from 'react';
import { useReports } from '../../hooks/useReports';
import { Material, Transaction, Supplier } from '../../types';
import { ReportFilters, ReportSubTab } from '../../types/report';
import ReportFiltersBar from './ReportFilters';
import InventoryReport from './InventoryReport';
import PurchaseReport from './PurchaseReport';
import CostReport from './CostReport';
import { generateReportPDF, downloadPDF } from '../../services/reportService';
import AnalyticsDashboard from './AnalyticsDashboard';

interface Props {
  materials: Material[];
  transactions: Transaction[];
  suppliers: Supplier[];
}

const SUB_TABS: { key: ReportSubTab | 'analytics'; label: string }[] = [
  { key: 'inventory', label: '재고 현황' },
  { key: 'purchase', label: '발주 분석' },
  { key: 'cost', label: '비용 추이' },
  { key: 'analytics', label: '분석' },
];

const ReportCenter: React.FC<Props> = ({ materials, transactions, suppliers }) => {
  const [subTab, setSubTab] = useState<ReportSubTab | 'analytics'>('inventory');

  const now = new Date();
  const firstDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const lastDayStr = `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;

  const [filters, setFilters] = useState<ReportFilters>({
    startDate: firstDay,
    endDate: lastDayStr,
  });

  const { summary, inventoryRows, purchaseRows, costRows } = useReports(materials, transactions, suppliers, filters);

  const handleExportPDF = async () => {
    try {
      const pdfBytes = await generateReportPDF({
        title: 'PipeMaster Report',
        period: `${filters.startDate} ~ ${filters.endDate}`,
        summary,
        inventoryRows: subTab === 'inventory' ? inventoryRows : undefined,
        purchaseRows: subTab === 'purchase' ? purchaseRows : undefined,
      });
      downloadPDF(pdfBytes, `report-${filters.startDate}-${filters.endDate}.pdf`);
    } catch {
      const { showToast } = await import('../../utils/toast');
      showToast.error('PDF 생성에 실패했습니다.');
    }
  };

  const handleExportExcel = async () => {
    try {
      const { generateExcelReport, downloadExcel } = await import('../../services/excelReportService');
      const data = await generateExcelReport({
        title: 'PipeMaster Report',
        period: `${filters.startDate} ~ ${filters.endDate}`,
        summary,
        inventoryRows,
        purchaseRows,
        costRows,
      });
      downloadExcel(data, `report-${filters.startDate}-${filters.endDate}.xlsx`);
    } catch {
      const { showToast } = await import('../../utils/toast');
      showToast.error('Excel 생성에 실패했습니다.');
    }
  };

  return (
    <div className="space-y-6">
      <ReportFiltersBar
        filters={filters}
        suppliers={suppliers}
        onFiltersChange={setFilters}
        onExportPDF={handleExportPDF}
        onExportExcel={handleExportExcel}
      />
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-white/5 rounded-xl w-fit">
        {SUB_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSubTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              subTab === tab.key
                ? 'bg-white dark:bg-dark-elevated shadow-sm text-slate-800 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {subTab === 'inventory' && <InventoryReport summary={summary} rows={inventoryRows} />}
      {subTab === 'purchase' && <PurchaseReport rows={purchaseRows} />}
      {subTab === 'cost' && <CostReport rows={costRows} totalCost={summary.totalCost} />}
      {subTab === 'analytics' && <AnalyticsDashboard inventoryRows={inventoryRows} purchaseRows={purchaseRows} />}
    </div>
  );
};

export default ReportCenter;
