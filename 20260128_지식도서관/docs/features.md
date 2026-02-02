# 복리 성장 시스템 - 기능 목록

개인 지식 관리 OS (Personal Knowledge Management OS)로서, 개념(Concept) 간 관계를 그래프로 시각화하고 일간 노트로 학습 플라이휠을 추적하는 시스템입니다.

## 핵심 기능

### 1. 개념 관리 (CRUD)
- **개념 생성/수정/삭제**: 지식의 씨앗을 심고 관리
- **상태 관리**: seedling(씨앗) -> growing(성장 중) -> evergreen(상록수) 단계
- **타입 분류**: concept(일반 개념), pattern(패턴)
- **5살 정의 (Definition L5)**: 파인만 기법으로 한 문장 정의
- **마크다운 지원**: 코드 하이라이팅, 수식(KaTeX), 머메이드 다이어그램

### 2. 태그 시스템
- 개념에 다중 태그 지정
- 태그별 색상 커스터마이징
- 태그 필터링 검색

### 3. 개념 간 관계 (Relations)
- **is-a**: 상위 개념/카테고리 관계
- **has-part**: 하위 구성 요소 관계
- **causes**: 인과 관계
- **analogous-to**: 유추/비유 관계

### 4. 지식 그래프 (React Flow)
- 개념 노드 시각화
- 드래그 앤 드롭으로 노드 배치
- 노드 클릭 시 개념 상세 보기
- 상태별 색상 구분

### 5. 일간 노트 (Daily Notes)
- 날짜별 학습 기록
- **호기심**: 오늘 궁금했던 것
- **실행**: 실제로 한 것
- **피드백**: 받은 피드백
- **인사이트 L5**: 5살에게 설명할 핵심 인사이트

### 6. 플라이휠 체크리스트
6단계 학습 순환 추적:
1. 호기심 (Curiosity)
2. 학습 (Learning)
3. 구축 (Building)
4. 공유 (Sharing)
5. 피드백 (Feedback)
6. 복리 (Compounding)

---

## 고급 기능 (v2.0)

### 7. 전체 텍스트 검색 (FTS5)
- SQLite FTS5 기반 고속 전문 검색
- 한글 형태소 분석 지원
- 검색 결과 하이라이팅

### 8. 명령 팔레트 (Cmd+K)
- 전역 검색 및 빠른 이동
- 개념, 태그, 일간 노트 통합 검색
- 최근 검색어 기록

### 9. 다크 모드
- 시스템 설정 자동 감지
- 수동 토글 (라이트/다크/시스템)

### 10. 내보내기/가져오기
- **JSON 내보내기**: 전체 데이터 백업 (복원 가능)
- **Markdown 내보내기**: 읽기 좋은 문서 형식
- **JSON 가져오기**: 백업에서 복원 (중복 건너뜀)

### 11. AI 자동 태깅
- OpenAI API 연동
- 개념 내용 분석 후 태그 자동 추천
- AI 요약 및 퀴즈 생성

### 12. FSRS 알고리즘
- Free Spaced Repetition Scheduler
- SM2 대비 더 정교한 복습 일정 계산
- 안정성(Stability), 난이도(Difficulty), 기억 유지율(Retrievability) 추적

### 13. 버전 히스토리
- 개념 수정 이력 자동 저장
- 이전 버전 조회
- 버전별 변경 사항 비교

### 14. 웹 클리핑
- URL 입력으로 웹 페이지 클립
- @mozilla/readability로 본문 추출
- 마크다운 변환 후 개념으로 저장

### 15. 음성 메모
- 브라우저 MediaRecorder API 사용
- 녹음 후 OpenAI Whisper로 텍스트 변환
- 변환된 텍스트 개념 설명에 삽입

### 16. Anki 연동
- Anki-Connect 플러그인 연동
- 개념을 플래시카드로 동기화
- 복습 상태 양방향 동기화

### 17. 디지털 가든 배포
- 정적 HTML 사이트 내보내기
- GitHub Pages, Netlify 배포 가능
- 지식 그래프 포함

### 18. 핀(즐겨찾기) 기능
- 자주 보는 개념 사이드바 고정
- 대시보드에서 빠른 접근

### 19. 템플릿 시스템
- 개념 생성 시 템플릿 선택
- 커스텀 템플릿 생성
- 기본 템플릿 시드

### 20. 학습 경로 추천
- 연결된 개념 분석
- 학습 순서 제안
- 미완료 개념 우선 표시

### 21. 통계 대시보드
- 활동 히트맵 (GitHub 스타일)
- 개념 품질 분포 차트
- 일별 복습 진행률

### 22. 백링크 (Backlinks)
- 현재 개념을 참조하는 다른 개념 표시
- 양방향 연결 탐색

### 23. 위키링크 ([[...]])
- 마크다운 내 [[개념명]] 자동 링크
- 존재하지 않는 개념 생성 유도

### 24. 관련 개념 추천
- 동일 태그 기반 추천
- 연결된 개념의 연결 탐색

### 25. 취약 영역 분석
- 망각 횟수, 낮은 평가, 간격 단축 기반 취약도 점수 (0-100)
- 취약 등급: 🔴 위험(70+) / 🟠 주의(40-69) / 🟢 양호(0-39)
- 도메인별/태그별 취약도 집계 차트
- 이번 주 학습 플랜 자동 생성 (상위 5개 취약 개념)
- 대시보드 요약 카드, 전용 분석 페이지, 개념별 배지

---

## 키보드 단축키

| 단축키 | 동작 |
|--------|------|
| `Cmd/Ctrl + K` | 명령 팔레트 열기 |
| `Cmd/Ctrl + N` | 새 개념 만들기 |
| `N` | 새 개념 만들기 (입력 필드 외) |
| `W` | 웹 클리퍼 열기 (입력 필드 외) |
| `G H` | 대시보드로 이동 |
| `G C` | 개념 목록으로 이동 |
| `G G` | 지식 그래프로 이동 |
| `G D` | 일간 노트로 이동 |
| `G R` | 복습으로 이동 |
| `G T` | 템플릿으로 이동 |
| `G S` | 학습 통계로 이동 |
| `G A` | 취약 영역 분석으로 이동 |
| `Esc` | 팔레트 닫기 / 취소 |

---

## 환경 변수

| 변수명 | 필수 | 설명 | 예시 |
|--------|------|------|------|
| `DATABASE_URL` | O | SQLite 데이터베이스 경로 | `file:./dev.db` |
| `OPENAI_API_KEY` | X | OpenAI API 키 (AI 기능용) | `sk-...` |

### .env.example

```env
# 필수: 데이터베이스 URL
DATABASE_URL="file:./dev.db"

# 선택: OpenAI API (AI 태깅, 요약, 퀴즈, 음성 변환)
OPENAI_API_KEY=

# 선택: Anki-Connect 설정 (기본값 사용 가능)
ANKI_CONNECT_URL=http://localhost:8765
```

---

## 데이터 모델

### Concept (개념)
```
- id: 고유 ID
- title: 제목
- description: 설명 (마크다운)
- definitionL5: 5살 정의
- type: concept | pattern
- status: seedling | growing | evergreen
- domain: 도메인
- isPinned: 핀 여부
- tags: 태그 배열
```

### Relation (관계)
```
- fromId: 출발 개념
- toId: 도착 개념
- relationType: is-a | has-part | causes | analogous-to
- label: 관계 설명
```

### DailyNote (일간 노트)
```
- date: 날짜
- curiosity: 호기심
- execution: 실행
- feedback: 피드백
- insightL5: 인사이트
- flywheelProgress: 6단계 진행 상태
```

### ReviewHistory (복습 기록)
```
- conceptId: 개념 ID
- quality: 평가 (0-5, SM2)
- rating: 평가 (1-4, FSRS)
- interval: 복습 간격 (일)
- nextReviewAt: 다음 복습일
- stability: 안정성 (FSRS)
- difficulty: 난이도 (FSRS)
```

---

## 기술 스택

- **프론트엔드**: Next.js 14 (App Router), React 18, TypeScript
- **상태 관리**: TanStack Query (React Query)
- **그래프 시각화**: @xyflow/react (React Flow)
- **스타일링**: TailwindCSS + class-variance-authority
- **데이터베이스**: SQLite + Prisma ORM
- **마크다운**: @uiw/react-md-editor, rehype-highlight, rehype-katex
- **명령 팔레트**: cmdk
- **다이어그램**: mermaid
- **웹 클리핑**: @mozilla/readability + jsdom
- **테마**: next-themes

---

## 버전 히스토리

### v0.2.0 (현재)
- FSRS 알고리즘 추가
- 웹 클리핑, 음성 메모
- Anki 연동
- 디지털 가든 내보내기
- 통계 대시보드 개선

### v0.1.0
- 핵심 CRUD 기능
- 지식 그래프
- 일간 노트
- SM2 복습
- 명령 팔레트
- 다크 모드
