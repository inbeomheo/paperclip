# 복리 성장 시스템 (Compound Growth System)

개인 지식 관리 OS (Personal Knowledge Management OS)

개념(Concept) 간 관계를 그래프로 시각화하고, 일간 노트로 학습 플라이휠을 추적하는 Next.js 애플리케이션입니다.

## 주요 기능

### 핵심 기능
- **개념 관리**: 마크다운 지원, 상태 관리 (seedling -> growing -> evergreen)
- **지식 그래프**: React Flow 기반 시각화, 드래그 앤 드롭 배치
- **일간 노트**: 학습 기록 및 플라이휠 6단계 추적
- **태그 시스템**: 다중 태그, 색상 커스터마이징, 필터링

### 고급 기능
- **전체 텍스트 검색**: SQLite FTS5 기반 고속 검색
- **명령 팔레트 (Cmd+K)**: 전역 검색 및 빠른 이동
- **복습 시스템**: SM2/FSRS 알고리즘 지원
- **다크 모드**: 시스템 설정 자동 감지
- **내보내기/가져오기**: JSON, Markdown 지원
- **AI 기능**: 자동 태깅, 요약, 퀴즈 생성 (OpenAI API)
- **웹 클리핑**: URL에서 본문 추출 후 개념 생성
- **음성 메모**: 녹음 후 Whisper로 텍스트 변환
- **Anki 연동**: 플래시카드 동기화
- **디지털 가든**: 정적 사이트 내보내기

## 설치 및 실행

### 사전 요구사항
- Node.js 18.x 이상
- npm 또는 yarn

### 설치

```bash
# 저장소 클론
git clone <repository-url>
cd compound-growth-system

# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env
# .env 파일에서 DATABASE_URL 확인

# 데이터베이스 초기화
npm run db:push
npm run db:generate

# (선택) FTS 인덱스 설정
npm run db:fts
```

### 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000 에서 확인할 수 있습니다.

### 프로덕션 빌드

```bash
npm run build
npm run start
```

## 개발 명령어

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 프로덕션 서버 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run db:push` | Prisma 스키마를 DB에 반영 |
| `npm run db:generate` | Prisma Client 재생성 |
| `npm run db:studio` | Prisma Studio GUI 실행 |
| `npm run db:fts` | FTS5 인덱스 설정 |

## 환경 변수

`.env` 파일에 다음 변수를 설정하세요:

```env
# 필수: 데이터베이스 경로
DATABASE_URL="file:./dev.db"

# 선택: OpenAI API (AI 기능 사용 시)
OPENAI_API_KEY=sk-...

# 선택: Anki-Connect (Anki 연동 시)
ANKI_CONNECT_URL=http://localhost:8765
```

## 키보드 단축키

| 단축키 | 동작 |
|--------|------|
| `Cmd/Ctrl + K` | 명령 팔레트 열기 |
| `Cmd/Ctrl + N` | 새 개념 만들기 |
| `N` | 새 개념 만들기 (입력 필드 외) |
| `W` | 웹 클리퍼 열기 |
| `G H` | 대시보드로 이동 |
| `G C` | 개념 목록으로 이동 |
| `G G` | 지식 그래프로 이동 |
| `G D` | 일간 노트로 이동 |
| `G R` | 복습으로 이동 |

## 기술 스택

- **프레임워크**: Next.js 14 (App Router)
- **언어**: TypeScript
- **상태 관리**: TanStack Query
- **그래프**: @xyflow/react (React Flow)
- **스타일링**: TailwindCSS
- **데이터베이스**: SQLite + Prisma
- **마크다운**: @uiw/react-md-editor
- **명령 팔레트**: cmdk
- **다이어그램**: mermaid

## 프로젝트 구조

```
app/
├── api/              # API 라우트 핸들러
├── concepts/         # 개념 관리 페이지
├── daily/            # 일간 노트 페이지
├── graph/            # 지식 그래프 페이지
├── review/           # 복습 페이지
├── settings/         # 설정 페이지
├── stats/            # 통계 페이지
├── tags/             # 태그 관리 페이지
└── templates/        # 템플릿 페이지

components/
├── ui/               # 공통 UI 컴포넌트
├── layout/           # 레이아웃 (Sidebar, Header)
├── concepts/         # 개념 관련 컴포넌트
├── daily/            # 일간 노트 컴포넌트
├── graph/            # 그래프 컴포넌트
├── review/           # 복습 컴포넌트
└── command/          # 명령 팔레트

hooks/                # TanStack Query 커스텀 훅
lib/                  # 유틸리티 함수
types/                # TypeScript 타입 정의
prisma/               # Prisma 스키마 및 마이그레이션
```

## 문서

- [기능 목록](docs/features.md): 전체 기능 상세 설명

## 라이선스

MIT License
