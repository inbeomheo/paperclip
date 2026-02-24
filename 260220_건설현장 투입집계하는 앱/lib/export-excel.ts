import * as XLSX from 'xlsx'

// ─── 공통 유틸 ─────────────────────────────────────────

function downloadWorkbook(wb: XLSX.WorkBook, fileName: string) {
  XLSX.writeFile(wb, fileName)
}

// ─── 투입기록 시트 ─────────────────────────────────────

export interface DeploymentRow {
  date: string
  siteName: string
  companyName: string
  tradeTypeName: string
  workerTypeName: string
  headcount: number
  memo?: string | null
}

export function exportDeployments(data: DeploymentRow[], fileName?: string) {
  const header = ['날짜', '현장', '업체', '공종', '인력유형', '인원(명)', '메모']
  const rows = data.map((d) => [
    d.date,
    d.siteName,
    d.companyName,
    d.tradeTypeName,
    d.workerTypeName,
    d.headcount,
    d.memo ?? '',
  ])

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows])

  // 열 너비 설정
  ws['!cols'] = [
    { wch: 12 }, // 날짜
    { wch: 20 }, // 현장
    { wch: 20 }, // 업체
    { wch: 14 }, // 공종
    { wch: 12 }, // 인력유형
    { wch: 10 }, // 인원
    { wch: 30 }, // 메모
  ]

  XLSX.utils.book_append_sheet(wb, ws, '투입기록')
  downloadWorkbook(wb, fileName ?? '투입기록.xlsx')
}

// ─── 일별 집계 시트 ────────────────────────────────────

export interface DailySummaryRow {
  date: string
  headcount: number
}

export function exportDailySummary(data: DailySummaryRow[], fileName?: string) {
  const header = ['날짜', '총 투입 인원(명)']
  const rows = data.map((d) => [d.date, d.headcount])
  const total = data.reduce((s, d) => s + d.headcount, 0)
  const footerRow = ['합계', total]

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows, footerRow])

  ws['!cols'] = [{ wch: 14 }, { wch: 16 }]

  XLSX.utils.book_append_sheet(wb, ws, '일별 집계')
  downloadWorkbook(wb, fileName ?? '일별집계.xlsx')
}

// ─── 업체별 집계 시트 ──────────────────────────────────

export interface CompanySummaryRow {
  companyName: string
  totalHeadcount: number
  tradeBreakdown: { tradeTypeName: string; headcount: number }[]
}

export function exportCompanySummary(data: CompanySummaryRow[], fileName?: string) {
  // 공종 목록 수집
  const tradeSet = new Set<string>()
  for (const c of data) {
    for (const tb of c.tradeBreakdown) tradeSet.add(tb.tradeTypeName)
  }
  const tradeNames = Array.from(tradeSet).sort()

  const header = ['업체명', ...tradeNames, '합계(명)']
  const rows = data.map((c) => {
    const tradeValues = tradeNames.map(
      (tn) => c.tradeBreakdown.find((tb) => tb.tradeTypeName === tn)?.headcount ?? 0
    )
    return [c.companyName, ...tradeValues, c.totalHeadcount]
  })

  // 합계 행
  const totals = tradeNames.map((tn) =>
    data.reduce(
      (s, c) =>
        s + (c.tradeBreakdown.find((tb) => tb.tradeTypeName === tn)?.headcount ?? 0),
      0
    )
  )
  const grandTotal = data.reduce((s, c) => s + c.totalHeadcount, 0)
  const footerRow = ['합계', ...totals, grandTotal]

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows, footerRow])

  const colWidths = [{ wch: 20 }, ...tradeNames.map(() => ({ wch: 12 })), { wch: 12 }]
  ws['!cols'] = colWidths

  XLSX.utils.book_append_sheet(wb, ws, '업체별 집계')
  downloadWorkbook(wb, fileName ?? '업체별집계.xlsx')
}

// ─── 통합 내보내기 (투입기록 + 일별 + 업체별 시트 합본) ─

export interface FullExportData {
  deployments: DeploymentRow[]
  dailySummary: DailySummaryRow[]
  companySummary: CompanySummaryRow[]
}

export function exportAll(data: FullExportData, fileName?: string) {
  const wb = XLSX.utils.book_new()

  // 시트 1: 투입기록
  const depHeader = ['날짜', '현장', '업체', '공종', '인력유형', '인원(명)', '메모']
  const depRows = data.deployments.map((d) => [
    d.date,
    d.siteName,
    d.companyName,
    d.tradeTypeName,
    d.workerTypeName,
    d.headcount,
    d.memo ?? '',
  ])
  const ws1 = XLSX.utils.aoa_to_sheet([depHeader, ...depRows])
  ws1['!cols'] = [
    { wch: 12 }, { wch: 20 }, { wch: 20 },
    { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 30 },
  ]
  XLSX.utils.book_append_sheet(wb, ws1, '투입기록')

  // 시트 2: 일별 집계
  const dayHeader = ['날짜', '총 투입 인원(명)']
  const dayRows = data.dailySummary.map((d) => [d.date, d.headcount])
  const dayTotal = data.dailySummary.reduce((s, d) => s + d.headcount, 0)
  const ws2 = XLSX.utils.aoa_to_sheet([dayHeader, ...dayRows, ['합계', dayTotal]])
  ws2['!cols'] = [{ wch: 14 }, { wch: 16 }]
  XLSX.utils.book_append_sheet(wb, ws2, '일별집계')

  // 시트 3: 업체별 집계
  const tradeSet = new Set<string>()
  for (const c of data.companySummary) {
    for (const tb of c.tradeBreakdown) tradeSet.add(tb.tradeTypeName)
  }
  const tradeNames = Array.from(tradeSet).sort()
  const compHeader = ['업체명', ...tradeNames, '합계(명)']
  const compRows = data.companySummary.map((c) => {
    const tv = tradeNames.map(
      (tn) => c.tradeBreakdown.find((tb) => tb.tradeTypeName === tn)?.headcount ?? 0
    )
    return [c.companyName, ...tv, c.totalHeadcount]
  })
  const compTotals = tradeNames.map((tn) =>
    data.companySummary.reduce(
      (s, c) => s + (c.tradeBreakdown.find((tb) => tb.tradeTypeName === tn)?.headcount ?? 0),
      0
    )
  )
  const compGrandTotal = data.companySummary.reduce((s, c) => s + c.totalHeadcount, 0)
  const ws3 = XLSX.utils.aoa_to_sheet([
    compHeader,
    ...compRows,
    ['합계', ...compTotals, compGrandTotal],
  ])
  ws3['!cols'] = [{ wch: 20 }, ...tradeNames.map(() => ({ wch: 12 })), { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, ws3, '업체별집계')

  downloadWorkbook(wb, fileName ?? '투입집계_보고서.xlsx')
}
