<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 자재관리 앱 (PipeMaster)

배관자재 재고 관리를 위한 풀스택 웹 애플리케이션입니다.

## 주요 기능

- **재고 관리**: 자재 등록, 수정, 삭제, 검색/필터링
- **입출고 관리**: 입고/출고/발주/이동/반납 처리
- **발주 관리**: 발주 등록, 입고 처리, 상태 추적
- **성적서 관리**: AI 자동 분석 (Gemini API)
- **QR 스캔**: 모바일에서 QR로 빠른 입출고
- **클라우드 동기화**: Supabase 실시간 동기화
- **PWA 지원**: 오프라인 사용 가능

## 모바일 버전 (v1.3.1)

모바일에서 `/m` 경로로 접속하면 **조회 전용 간편 모드**를 사용할 수 있습니다.

| 경로 | 기능 |
|------|------|
| `/m` | 모바일 홈 (오늘 현황, 알림) |
| `/m` → 재고 탭 | 재고 조회, 검색, 필터 |
| `/m` → 입출고 탭 | 자재 선택으로 간편 입출고 |
| `/m` → 이력 탭 | 입출고 이력 조회 |
| `/m` → 발주 탭 | 발주 현황 조회 |

> 입력/수정 등 복잡한 작업은 PC 버전에서 진행하세요.

## 실행 방법

**필수 환경:** Node.js 18+

1. 의존성 설치:
   ```bash
   npm install
   ```

2. 환경 변수 설정 (`.env.local`):
   ```
   GEMINI_API_KEY=your_api_key_here
   ```

3. 개발 서버 실행:
   ```bash
   npm run dev
   ```

4. 빌드:
   ```bash
   npm run build
   ```

## 기술 스택

- React 19 + TypeScript
- Tailwind CSS + Pretendard 폰트
- Vite (빌드 도구)
- Supabase (데이터베이스/실시간 동기화)
- Firebase (이미지 스토리지)
- Google Gemini API (AI 분석)

---

View your app in AI Studio: https://ai.studio/apps/drive/18bABt3ClCtOlEIu617a0MNErUZEsfKlj
