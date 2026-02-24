import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('입출고 이력 페이지네이션 디자인 확인', async ({ page }) => {
  // 백업 파일 로드 (CI 환경에서는 .gitignore로 제외되므로 skip)
  const backupPath = path.join(__dirname, '..', 'PipeMaster_Backup_2026-01-14.json');
  if (!fs.existsSync(backupPath)) {
    test.skip();
    return;
  }
  const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));

  // 빈 페이지에서 시작하여 localStorage 설정
  await page.goto('about:blank');

  // localhost:3000 도메인으로 이동하기 전에 localStorage 설정 불가
  // 대신 goto 직후 바로 localStorage 설정 후 새로고침

  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

  // 앱이 초기화되기 전에 빠르게 localStorage 설정
  await page.evaluate((data) => {
    // 기존 데이터 강제 설정
    localStorage.setItem('pipeMaster_materials', JSON.stringify(data.materials || []));
    localStorage.setItem('pipeMaster_transactions', JSON.stringify(data.transactions || []));
    localStorage.setItem('pipeMaster_suppliers', JSON.stringify(data.suppliers || []));
  }, backupData);

  // 강제 새로고침
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  // 사이드바에서 입출고 이력 메뉴 클릭
  await page.click('text=입출고 이력');
  await page.waitForTimeout(2000);

  // 전체 페이지 스크린샷 (fullPage: true로 전체 페이지 캡처)
  await page.screenshot({
    path: 'tests/screenshots/pagination-design.png',
    fullPage: true
  });

  console.log('스크린샷 저장 완료!');
  console.log('Transactions count:', backupData.transactions?.length || 0);
});
