# Database Design (데이터베이스 설계)

> Mermaid ERD로 주요 엔티티와 관계를 표현합니다.
> 각 엔티티에 FEAT 주석을 달아 어떤 기능에서 사용되는지 명시합니다.
> 최소 수집 원칙을 반영하여 불필요한 개인정보는 지양합니다.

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

## 1. ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    %% FEAT-0: 사용자 관리 (Supabase Auth 연동)
    USER {
        uuid id PK "Supabase Auth UID"
        string email UK "OAuth 제공 이메일"
        string display_name "표시 이름"
        string avatar_url "프로필 이미지 URL"
        string provider "OAuth 제공자: google/github"
        boolean onboarding_completed "온보딩 완료 여부"
        datetime created_at "가입일"
        datetime updated_at "수정일"
    }

    %% FEAT-1: 워크플로우
    WORKFLOW {
        uuid id PK "워크플로우 고유 ID"
        uuid user_id FK "소유자"
        string name "워크플로우 이름"
        text description "워크플로우 설명"
        jsonb nodes "React Flow 노드 데이터"
        jsonb edges "React Flow 엣지 데이터"
        jsonb viewport "캔버스 뷰포트 상태"
        string status "상태: draft/published"
        datetime created_at "생성일"
        datetime updated_at "수정일"
    }

    %% FEAT-1: 에이전트 노드 (워크플로우 내 노드 상세)
    AGENT_NODE {
        uuid id PK "노드 고유 ID"
        uuid workflow_id FK "소속 워크플로우"
        string node_id "React Flow 노드 ID"
        string name "에이전트 이름"
        text description "에이전트 설명"
        text system_prompt "시스템 프롬프트"
        jsonb allowed_tools "허용 도구 목록"
        jsonb disallowed_tools "비허용 도구 목록"
        string model "사용 모델: sonnet/opus/haiku"
        datetime created_at "생성일"
        datetime updated_at "수정일"
    }

    %% FEAT-1: 템플릿 갤러리
    TEMPLATE {
        uuid id PK "템플릿 고유 ID"
        uuid author_id FK "작성자 (NULL=공식)"
        string name "템플릿 이름"
        text description "템플릿 설명"
        jsonb nodes "노드 데이터"
        jsonb edges "엣지 데이터"
        string category "카테고리"
        string[] tags "태그 목록"
        boolean is_official "공식 템플릿 여부"
        integer use_count "사용 횟수"
        datetime created_at "생성일"
        datetime updated_at "수정일"
    }

    %% FEAT-2: 프롬프트 템플릿 (v2)
    PROMPT_TEMPLATE {
        uuid id PK "프롬프트 템플릿 ID"
        uuid user_id FK "소유자"
        string name "템플릿 이름"
        text content "프롬프트 내용 (변수 포함)"
        jsonb variables "변수 정의"
        datetime created_at "생성일"
        datetime updated_at "수정일"
    }

    %% 관계 정의
    USER ||--o{ WORKFLOW : "owns"
    USER ||--o{ TEMPLATE : "creates"
    USER ||--o{ PROMPT_TEMPLATE : "owns"
    WORKFLOW ||--o{ AGENT_NODE : "contains"
    TEMPLATE ||--o{ WORKFLOW : "used_by"
```

---

## 2. 엔티티 상세 정의

### 2.1 USER (사용자) - FEAT-0

> Supabase Auth와 연동되어 OAuth 정보를 저장합니다.

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK | Supabase Auth UID (auth.users.id 참조) |
| email | VARCHAR(255) | UNIQUE, NOT NULL | OAuth 제공 이메일 |
| display_name | VARCHAR(100) | NOT NULL | 표시 이름 (OAuth에서 가져옴) |
| avatar_url | VARCHAR(500) | NULL | 프로필 이미지 URL |
| provider | VARCHAR(20) | NOT NULL | OAuth 제공자: 'google' / 'github' |
| onboarding_completed | BOOLEAN | NOT NULL, DEFAULT FALSE | 온보딩 완료 여부 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 가입일 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 최종 수정일 |

**인덱스:**
- `idx_user_email` ON email
- `idx_user_provider` ON provider

**최소 수집 원칙 적용:**
- 필수: email, display_name (OAuth 기본 제공)
- 선택: avatar_url
- 수집 안 함: 전화번호, 주소, 생년월일, 실명 (불필요)

**RLS 정책 (Supabase):**
```sql
-- 사용자는 자신의 데이터만 조회/수정 가능
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);
```

---

### 2.2 WORKFLOW (워크플로우) - FEAT-1

> 사용자가 설계한 에이전트 워크플로우를 저장합니다.

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 워크플로우 고유 ID |
| user_id | UUID | FK → users.id, NOT NULL | 소유자 |
| name | VARCHAR(200) | NOT NULL | 워크플로우 이름 |
| description | TEXT | NULL | 워크플로우 설명 |
| nodes | JSONB | NOT NULL, DEFAULT '[]' | React Flow 노드 배열 |
| edges | JSONB | NOT NULL, DEFAULT '[]' | React Flow 엣지 배열 |
| viewport | JSONB | NULL | 캔버스 뷰포트 상태 {x, y, zoom} |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'draft' | 상태: 'draft' / 'published' |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성일 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정일 |

**인덱스:**
- `idx_workflow_user_id` ON user_id
- `idx_workflow_status` ON status
- `idx_workflow_created_at` ON created_at DESC

**nodes JSONB 구조:**
```json
[
  {
    "id": "node-1",
    "type": "agentNode",
    "position": { "x": 100, "y": 100 },
    "data": { "agentId": "uuid-of-agent-node" }
  }
]
```

**edges JSONB 구조:**
```json
[
  {
    "id": "edge-1",
    "source": "node-1",
    "target": "node-2",
    "sourceHandle": "output",
    "targetHandle": "input"
  }
]
```

**RLS 정책:**
```sql
-- 사용자는 자신의 워크플로우만 CRUD 가능
CREATE POLICY "Users can manage own workflows" ON workflows
  FOR ALL USING (auth.uid() = user_id);
```

---

### 2.3 AGENT_NODE (에이전트 노드) - FEAT-1

> 워크플로우 내 각 에이전트 노드의 상세 정보를 저장합니다.

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 노드 고유 ID |
| workflow_id | UUID | FK → workflows.id, NOT NULL | 소속 워크플로우 |
| node_id | VARCHAR(50) | NOT NULL | React Flow에서 사용하는 노드 ID |
| name | VARCHAR(100) | NOT NULL | 에이전트 이름 |
| description | TEXT | NULL | 에이전트 설명 |
| system_prompt | TEXT | NOT NULL | 시스템 프롬프트 |
| allowed_tools | JSONB | DEFAULT '[]' | 허용 도구 목록 |
| disallowed_tools | JSONB | DEFAULT '[]' | 비허용 도구 목록 |
| model | VARCHAR(20) | DEFAULT 'sonnet' | 사용 모델 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성일 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정일 |

**인덱스:**
- `idx_agent_node_workflow_id` ON workflow_id
- `idx_agent_node_node_id` ON (workflow_id, node_id) UNIQUE

**allowed_tools JSONB 구조:**
```json
["Read", "Write", "Edit", "Bash", "Grep", "Glob"]
```

**RLS 정책:**
```sql
-- 워크플로우 소유자만 에이전트 노드 관리 가능
CREATE POLICY "Users can manage own agent nodes" ON agent_nodes
  FOR ALL USING (
    workflow_id IN (SELECT id FROM workflows WHERE user_id = auth.uid())
  );
```

---

### 2.4 TEMPLATE (템플릿 갤러리) - FEAT-1

> 공식/사용자 템플릿을 저장합니다.

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 템플릿 고유 ID |
| author_id | UUID | FK → users.id, NULL | 작성자 (NULL = 공식 템플릿) |
| name | VARCHAR(200) | NOT NULL | 템플릿 이름 |
| description | TEXT | NULL | 템플릿 설명 |
| nodes | JSONB | NOT NULL | 노드 데이터 |
| edges | JSONB | NOT NULL | 엣지 데이터 |
| category | VARCHAR(50) | NOT NULL | 카테고리 |
| tags | TEXT[] | DEFAULT '{}' | 태그 목록 |
| is_official | BOOLEAN | NOT NULL, DEFAULT FALSE | 공식 템플릿 여부 |
| use_count | INTEGER | NOT NULL, DEFAULT 0 | 사용 횟수 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성일 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정일 |

**인덱스:**
- `idx_template_category` ON category
- `idx_template_is_official` ON is_official
- `idx_template_use_count` ON use_count DESC
- `idx_template_tags` USING GIN ON tags

**카테고리 예시:**
- `code-review`: 코드 리뷰 워크플로우
- `testing`: 테스트 자동화
- `documentation`: 문서 작성
- `devops`: CI/CD, 배포
- `general`: 일반

**RLS 정책:**
```sql
-- 모든 사용자는 템플릿 조회 가능
CREATE POLICY "Anyone can view templates" ON templates
  FOR SELECT USING (true);

-- 관리자만 공식 템플릿 생성/수정 가능
CREATE POLICY "Admins can manage official templates" ON templates
  FOR ALL USING (
    (is_official = false AND auth.uid() = author_id) OR
    (is_official = true AND auth.uid() IN (SELECT id FROM admins))
  );
```

---

### 2.5 PROMPT_TEMPLATE (프롬프트 템플릿) - FEAT-2 (v2 이후)

> 변수화된 프롬프트 템플릿을 저장합니다.

| 컬럼 | 타입 | 제약조건 | 설명 |
|------|------|----------|------|
| id | UUID | PK, DEFAULT gen_random_uuid() | 프롬프트 템플릿 ID |
| user_id | UUID | FK → users.id, NOT NULL | 소유자 |
| name | VARCHAR(200) | NOT NULL | 템플릿 이름 |
| content | TEXT | NOT NULL | 프롬프트 내용 (변수 포함) |
| variables | JSONB | DEFAULT '{}' | 변수 정의 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 생성일 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | 수정일 |

**content 예시:**
```
당신은 {{project_name}} 프로젝트의 코드 리뷰어입니다.
{{language}} 언어로 작성된 코드를 리뷰합니다.
```

**variables JSONB 구조:**
```json
{
  "project_name": { "type": "string", "default": "My Project" },
  "language": { "type": "string", "default": "Python" }
}
```

---

## 3. 관계 정의

| 부모 | 자식 | 관계 | 설명 | ON DELETE |
|------|------|------|------|-----------|
| USER | WORKFLOW | 1:N | 사용자는 여러 워크플로우 소유 | CASCADE |
| USER | TEMPLATE | 1:N | 사용자는 여러 템플릿 생성 가능 | SET NULL |
| USER | PROMPT_TEMPLATE | 1:N | 사용자는 여러 프롬프트 템플릿 소유 | CASCADE |
| WORKFLOW | AGENT_NODE | 1:N | 워크플로우는 여러 에이전트 노드 포함 | CASCADE |

---

## 4. 데이터 생명주기

| 엔티티 | 생성 시점 | 보존 기간 | 삭제/익명화 |
|--------|----------|----------|------------|
| USER | OAuth 회원가입 | 탈퇴 요청 시 | Hard delete (GDPR) |
| WORKFLOW | 에디터에서 저장 | 계정과 동일 | Cascade delete |
| AGENT_NODE | 워크플로우 저장 시 | 워크플로우와 동일 | Cascade delete |
| TEMPLATE | 템플릿 저장 | 영구 (공식) / 계정과 동일 (사용자) | SET NULL (author) |
| PROMPT_TEMPLATE | 프롬프트 저장 | 계정과 동일 | Cascade delete |

---

## 5. Supabase 특화 설정

### 5.1 Auth Trigger

새 사용자 가입 시 `users` 테이블에 자동 삽입:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name, avatar_url, provider)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_app_meta_data->>'provider'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### 5.2 Real-time 구독 (선택)

워크플로우 변경 실시간 동기화 (v2 협업 기능용):

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE workflows;
```

---

## 6. 확장 고려사항

### 6.1 v2에서 추가 예정 엔티티

```mermaid
erDiagram
    %% v2: 팀 협업
    TEAM {
        uuid id PK
        string name
        uuid owner_id FK
    }

    TEAM_MEMBER {
        uuid team_id FK
        uuid user_id FK
        string role
    }

    %% v2: 워크플로우 버전 히스토리
    WORKFLOW_VERSION {
        uuid id PK
        uuid workflow_id FK
        integer version
        jsonb snapshot
        datetime created_at
    }

    TEAM ||--o{ TEAM_MEMBER : "has"
    WORKFLOW ||--o{ WORKFLOW_VERSION : "has_versions"
```

### 6.2 인덱스 전략

| 쿼리 패턴 | 인덱스 | 이유 |
|-----------|--------|------|
| 사용자별 워크플로우 목록 | `idx_workflow_user_id` | 대시보드 기본 조회 |
| 최근 수정순 정렬 | `idx_workflow_updated_at DESC` | 목록 정렬 |
| 카테고리별 템플릿 | `idx_template_category` | 템플릿 갤러리 필터 |
| 인기 템플릿 | `idx_template_use_count DESC` | 추천 정렬 |
| 태그 검색 | GIN `idx_template_tags` | 배열 검색 최적화 |

---

## Decision Log (데이터 관련)

| ID | 항목 | 선택 | 근거 | 영향 | 보류안 |
|----|------|------|------|------|--------|
| D-15 | 노드 저장 방식 | JSONB in WORKFLOW + 별도 AGENT_NODE 테이블 | React Flow 구조 유지 + 상세 정보 정규화 | 조회 시 JOIN 필요 | 모든 것을 JSONB에 |
| D-16 | 인증 | Supabase Auth | 소셜 로그인 내장, RLS 지원 | 사용자 테이블 구조 | 자체 구현, Auth0 |
| D-17 | 템플릿 소유권 | author_id NULL = 공식 | 공식 템플릿 관리 용이 | 관리자 권한 필요 | 별도 is_official 플래그만 |
| D-18 | Soft Delete | 사용 안 함 (Hard delete) | MVP 단순화, GDPR 즉시 삭제 | 복구 불가 | Soft delete 후 배치 정리 |
