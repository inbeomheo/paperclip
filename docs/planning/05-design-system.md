# Design System (기초 디자인 시스템)

> 비기술자도 이해할 수 있는 디자인 언어로 작성합니다.
> ComfyUI 스타일을 참고한 노드 기반 UI 중심의 디자인 시스템입니다.

---

## MVP 캡슐

| # | 항목 | 내용 |
|---|------|------|
| 1 | 목표 | 코딩 지식 없이도 Claude Code 서브에이전트를 시각적으로 설계하고 마크다운 지침을 자동 생성하는 도구 |
| 2 | 페르소나 | 바이브코더 초보자 (Claude Code를 처음 접하거나 막 시작한 입문자) |
| 3 | 핵심 기능 | FEAT-1: 드래그앤드롭 워크플로우 설계 |
| 4 | 성공 지표 (노스스타) | 주간 활성 사용자 수 (WAU) |
| 5 | 입력 지표 | 에이전트 생성 수, 템플릿 저장 수, 온보딩 완료율 |
| 6 | 비기능 요구 | 3초 이내 워크플로우 렌더링 |
| 7 | Out-of-scope | Claude API 직접 연동, 유료 결제 시스템, 팀 협업 기능 |
| 8 | Top 리스크 | 초보자가 노드 기반 UI를 어려워할 수 있음 |
| 9 | 완화/실험 | 온보딩 튜토리얼 + 템플릿 갤러리 제공 |
| 10 | 다음 단계 | Phase 0: API 계약 및 테스트 설계 |

---

## 1. 디자인 철학

### 1.1 핵심 가치

| 가치 | 설명 | 구현 방법 |
|------|------|----------|
| **직관성** | 초보자도 첫눈에 이해 | 노드/연결선 시각적 표현, 명확한 아이콘 |
| **전문성** | 개발자 도구다운 신뢰감 | 간결한 텍스트, 모던한 UI, 다크 톤 |
| **효율성** | 빠르게 작업 완료 | 드래그앤드롭, 단축키, 자동 정렬 |

### 1.2 참고 서비스 (무드보드)

| 서비스 | 참고할 점 | 참고하지 않을 점 |
|--------|----------|-----------------|
| **ComfyUI** | 노드 기반 캔버스, 연결선 스타일 | 복잡한 설정 UI |
| **Figma** | 깔끔한 사이드바, 속성 패널 | 협업 관련 UI |
| **Linear** | 모던한 다크 테마, 간결한 레이아웃 | 프로젝트 관리 UI |
| **Notion** | 담백한 타이포그래피, 여백 활용 | 과한 중첩 구조 |

---

## 2. 컬러 팔레트

### 2.1 역할 기반 컬러

| 역할 | 컬러명 | Hex | RGB | 사용처 |
|------|--------|-----|-----|--------|
| **Primary** | Anthropic Orange | `#E07845` | 224, 120, 69 | 주요 버튼, 강조, 브랜드 |
| **Primary Hover** | Deep Orange | `#C96738` | 201, 103, 56 | 버튼 호버 |
| **Secondary** | Claude Blue | `#5B9BD5` | 91, 155, 213 | 보조 버튼, 링크 |
| **Surface** | Light Gray | `#F8FAFC` | 248, 250, 252 | 카드, 패널 배경 |
| **Background** | White | `#FFFFFF` | 255, 255, 255 | 전체 배경 |
| **Canvas** | Canvas Gray | `#F1F5F9` | 241, 245, 249 | React Flow 캔버스 배경 |
| **Text Primary** | Slate 900 | `#0F172A` | 15, 23, 42 | 주요 텍스트 |
| **Text Secondary** | Slate 500 | `#64748B` | 100, 116, 139 | 보조 텍스트 |
| **Border** | Slate 200 | `#E2E8F0` | 226, 232, 240 | 테두리, 구분선 |

### 2.2 노드 컬러 (에이전트 타입별)

| 노드 타입 | 컬러 | Hex | 설명 |
|----------|------|-----|------|
| **Agent Node** | Purple | `#8B5CF6` | 서브에이전트 노드 |
| **Input Node** | Green | `#22C55E` | 입력/시작 노드 |
| **Output Node** | Blue | `#3B82F6` | 출력/종료 노드 |
| **MCP Node** | Amber | `#F59E0B` | MCP 도구 노드 (v2) |

### 2.3 피드백 컬러

| 상태 | 컬러 | Hex | 사용처 |
|------|------|-----|--------|
| **Success** | Green 500 | `#22C55E` | 저장 완료, Export 성공 |
| **Warning** | Amber 500 | `#F59E0B` | 미저장 경고, 제한 안내 |
| **Error** | Red 500 | `#EF4444` | 오류, 유효성 실패 |
| **Info** | Blue 500 | `#3B82F6` | 정보, 도움말 |

### 2.4 다크 모드 (v2)

- MVP에서는 **라이트 모드만** 지원
- 다크 모드는 v2에서 추가 예정
- CSS 변수 기반으로 설계하여 전환 용이

---

## 3. 타이포그래피

### 3.1 폰트 패밀리

| 용도 | 폰트 | 대안 | 비고 |
|------|------|------|------|
| 본문/UI | Inter | system-ui, -apple-system, sans-serif | Google Fonts |
| 코드/프롬프트 | JetBrains Mono | Fira Code, monospace | 프롬프트 에디터 |
| 한글 | Pretendard | Noto Sans KR | 한글 UI |

### 3.2 타입 스케일

| 이름 | 크기 | 줄높이 | 굵기 | 용도 |
|------|------|--------|------|------|
| Display | 32px | 40px | Bold (700) | 랜딩 히어로 |
| H1 | 24px | 32px | Bold (700) | 페이지 제목 |
| H2 | 20px | 28px | SemiBold (600) | 섹션 제목 |
| H3 | 16px | 24px | SemiBold (600) | 카드 제목, 노드 이름 |
| Body | 14px | 20px | Regular (400) | 기본 본문 |
| Body Small | 13px | 18px | Regular (400) | 패널 내 텍스트 |
| Caption | 12px | 16px | Regular (400) | 힌트, 타임스탬프 |
| Code | 13px | 20px | Regular (400) | 프롬프트, 코드 |

### 3.3 TailwindCSS 매핑

```css
/* tailwind.config.js */
fontSize: {
  'display': ['32px', { lineHeight: '40px', fontWeight: '700' }],
  'h1': ['24px', { lineHeight: '32px', fontWeight: '700' }],
  'h2': ['20px', { lineHeight: '28px', fontWeight: '600' }],
  'h3': ['16px', { lineHeight: '24px', fontWeight: '600' }],
  'body': ['14px', { lineHeight: '20px', fontWeight: '400' }],
  'body-sm': ['13px', { lineHeight: '18px', fontWeight: '400' }],
  'caption': ['12px', { lineHeight: '16px', fontWeight: '400' }],
}
```

---

## 4. 간격 토큰 (Spacing)

| 이름 | 값 | TailwindCSS | 용도 |
|------|-----|-------------|------|
| 2xs | 2px | `space-0.5` | 미세 간격 |
| xs | 4px | `space-1` | 아이콘-텍스트 |
| sm | 8px | `space-2` | 요소 내부 여백 |
| md | 12px | `space-3` | 컴포넌트 내부 |
| lg | 16px | `space-4` | 요소 간 간격 |
| xl | 24px | `space-6` | 섹션 간 간격 |
| 2xl | 32px | `space-8` | 큰 섹션 구분 |
| 3xl | 48px | `space-12` | 페이지 여백 |

---

## 5. 기본 컴포넌트

### 5.1 버튼 (Button)

**변형:**

| 변형 | 스타일 | 용도 |
|------|--------|------|
| **Primary** | 배경 Primary + 흰 텍스트 | 주요 CTA (저장, Export) |
| **Secondary** | 배경 흰색 + Primary 테두리 + Primary 텍스트 | 보조 액션 |
| **Ghost** | 배경 없음 + 텍스트만 | 덜 중요한 액션 |
| **Danger** | 배경 Error + 흰 텍스트 | 삭제, 위험 액션 |

**상태:**

| 상태 | Primary | Secondary | Ghost |
|------|---------|-----------|-------|
| 기본 | `bg-primary text-white` | `border-primary text-primary` | `text-primary` |
| 호버 | `bg-primary-hover` | `bg-primary/10` | `underline` |
| 포커스 | `ring-2 ring-primary/50` | `ring-2 ring-primary/50` | `ring-2` |
| 비활성 | `opacity-50 cursor-not-allowed` | 동일 | 동일 |
| 로딩 | 스피너 + 텍스트 | 동일 | 동일 |

**크기:**

| 크기 | 높이 | 패딩 | 폰트 |
|------|------|------|------|
| Large | 44px | `px-6 py-3` | Body (14px) |
| Medium | 36px | `px-4 py-2` | Body (14px) |
| Small | 28px | `px-3 py-1` | Caption (12px) |

### 5.2 입력 필드 (Input)

| 상태 | 스타일 |
|------|--------|
| 기본 | `border border-slate-200 bg-white rounded-lg px-3 py-2` |
| 포커스 | `border-primary ring-2 ring-primary/20` |
| 에러 | `border-error ring-2 ring-error/20` + 에러 메시지 |
| 비활성 | `bg-slate-100 text-slate-400 cursor-not-allowed` |

### 5.3 카드 (Card)

```css
/* 기본 카드 */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* 호버 가능 카드 */
.card-interactive:hover {
  border-color: var(--primary);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}
```

### 5.4 노드 (React Flow Custom Node)

```css
/* 에이전트 노드 */
.agent-node {
  background: white;
  border: 2px solid #8B5CF6; /* Purple */
  border-radius: 8px;
  min-width: 200px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.agent-node-header {
  background: #8B5CF6;
  color: white;
  padding: 8px 12px;
  border-radius: 6px 6px 0 0;
  font-weight: 600;
}

.agent-node-body {
  padding: 12px;
}

/* 선택된 노드 */
.agent-node.selected {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary), 0 4px 6px rgba(0, 0, 0, 0.1);
}
```

### 5.5 연결선 (Edge)

```css
/* React Flow 엣지 스타일 */
.react-flow__edge-path {
  stroke: #94A3B8; /* Slate 400 */
  stroke-width: 2px;
}

.react-flow__edge-path:hover {
  stroke: var(--primary);
}

/* 애니메이션 엣지 (실행 중) */
.react-flow__edge-path.animated {
  stroke-dasharray: 5;
  animation: dash 0.5s linear infinite;
}
```

---

## 6. 레이아웃

### 6.1 에디터 레이아웃

```
┌────────────────────────────────────────────────────────────────┐
│  Header (56px)                                                 │
│  [로고]                    [저장] [Export]         [프로필]    │
├──────────┬────────────────────────────────────┬────────────────┤
│          │                                    │                │
│  Sidebar │         Canvas                     │  Properties    │
│  (240px) │       (flex-1)                     │    Panel       │
│          │                                    │   (320px)      │
│          │                                    │                │
│          │                                    │                │
├──────────┴────────────────────────────────────┴────────────────┤
│  Footer / Minimap (선택)                                       │
└────────────────────────────────────────────────────────────────┘
```

### 6.2 반응형 브레이크포인트

| 이름 | 최소 너비 | 레이아웃 변경 |
|------|----------|---------------|
| Mobile | < 768px | 지원 안 함 (데스크톱 권장 메시지) |
| Tablet | 768px | 사이드바 축소/숨김 |
| Desktop | 1024px | 기본 레이아웃 |
| Wide | 1440px | 캔버스 확장 |

---

## 7. 접근성 체크리스트

### 7.1 필수 (MVP)

- [ ] **색상 대비**: 텍스트/배경 대비율 4.5:1 이상 (WCAG AA)
- [ ] **포커스 링**: 키보드 탐색 시 `ring-2` 표시
- [ ] **클릭 영역**: 버튼/아이콘 최소 44x44px
- [ ] **에러 표시**: 색상 + 아이콘 + 텍스트 병행
- [ ] **폰트 크기**: 본문 최소 14px
- [ ] **색각 이상**: 노드 타입 구분 시 아이콘 병행

### 7.2 권장 (v2)

- [ ] 키보드 전체 탐색 (Tab, Arrow, Enter, Escape)
- [ ] 스크린 리더 호환 (ARIA 라벨)
- [ ] 애니메이션 줄이기 옵션 (`prefers-reduced-motion`)
- [ ] 고대비 모드

---

## 8. 아이콘

### 8.1 아이콘 라이브러리

| 라이브러리 | 용도 | 설치 |
|-----------|------|------|
| **Lucide React** | 기본 UI 아이콘 | `npm i lucide-react` |

### 8.2 주요 아이콘 매핑

| 기능 | 아이콘 | Lucide 이름 |
|------|--------|-------------|
| 저장 | 💾 | `Save` |
| Export | 📤 | `Download` |
| 추가 | ➕ | `Plus` |
| 삭제 | 🗑️ | `Trash2` |
| 편집 | ✏️ | `Edit2` |
| 설정 | ⚙️ | `Settings` |
| 에이전트 | 🤖 | `Bot` |
| 연결 | 🔗 | `Link` |
| 검색 | 🔍 | `Search` |
| 닫기 | ✕ | `X` |

### 8.3 아이콘 사용 규칙

- **크기**: 16px (작음), 20px (기본), 24px (큼)
- **색상**: `currentColor` (텍스트 색상 상속)
- **버튼 내**: 텍스트 왼쪽, 8px 간격
- **단독 사용**: 툴팁 필수

---

## 9. 모션 & 애니메이션

### 9.1 기본 트랜지션

```css
/* 기본 트랜지션 */
.transition-default {
  transition: all 150ms ease-in-out;
}

/* 호버 효과 */
.transition-hover {
  transition: transform 150ms ease, box-shadow 150ms ease;
}

/* 페이드 인/아웃 */
.fade-enter {
  opacity: 0;
  transform: translateY(-4px);
}
.fade-enter-active {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 200ms ease, transform 200ms ease;
}
```

### 9.2 노드 애니메이션

```css
/* 노드 추가 시 */
@keyframes node-appear {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 연결선 생성 시 */
@keyframes edge-draw {
  from {
    stroke-dashoffset: 100%;
  }
  to {
    stroke-dashoffset: 0;
  }
}
```

---

## Decision Log (디자인 관련)

| ID | 항목 | 선택 | 근거 | 영향 | 보류안 |
|----|------|------|------|------|--------|
| D-19 | UI 스타일 | ComfyUI + Linear 혼합 | 노드 UI + 모던 깔끔함 | 전체 디자인 톤 | Notion 스타일, Figma 스타일 |
| D-20 | 컬러 시스템 | Anthropic Orange + Slate | 브랜드 연계 + 전문성 | Primary 컬러, 노드 컬러 | Blue 계열, Green 계열 |
| D-21 | 폰트 | Inter + JetBrains Mono | 가독성 + 코드 친화 | 타이포그래피 전체 | Pretendard만, SF Pro |
| D-22 | 아이콘 | Lucide React | 일관된 스타일, 가벼움 | 아이콘 선택지 | Heroicons, Tabler Icons |
| D-23 | 다크 모드 | v2로 연기 | MVP 단순화 | CSS 변수 설계 필요 | MVP에서 지원 |
