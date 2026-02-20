# 세션 학습 기록 가이드

## 카테고리

| 카테고리 | 코드 | 예시 | 반영 대상 |
|---------|------|------|----------|
| 스킬 오류 | `skill` | SKILL.md 지시대로 했는데 실패 | SKILL.md 수정 |
| 도구 오사용 | `tool` | grep 대신 ripgrep 썼어야, jq 파싱 실패 | CLAUDE.md 도구 가이드 |
| 접근 방식 | `approach` | 파일 한 줄씩 처리 -> 일괄 처리가 맞았음 | CLAUDE.md 작업 패턴 |
| 환경/설정 | `env` | 파이썬 버전 문제, PATH 미설정, 권한 이슈 | CLAUDE.md 환경 설정 |
| 명령어/문법 | `syntax` | sed 문법 틀림, API 파라미터 잘못 사용 | CLAUDE.md 명령어 레퍼런스 |
| 외부 API/서비스 | `api` | API 응답 형식 변경, rate limit, 인증 방식 | 스킬 또는 MCP 설정 |
| 프로젝트 컨텍스트 | `context` | 프로젝트 구조 오해, 컨벤션 미준수 | CLAUDE.md 프로젝트 규칙 |

## 파일명 규칙

`YYYY-MM-DD_카테고리_간단설명.md`

예시:
- `2026-02-21_tool_sed-대신-python-사용.md`
- `2026-02-21_env_pip-플래그-누락.md`
- `2026-02-21_context_playwright-aside-nav-스코핑.md`

## 필수 프론트매터

```yaml
---
category: skill | tool | approach | env | syntax | api | context
severity: minor | moderate | critical
skill_name: (category가 skill일 때만)
tools_involved: [관련 도구/명령어 목록]
target: CLAUDE.md | SKILL.md:스킬명 | MCP설정 | .env | 기타
date: YYYY-MM-DD
---
```

## 템플릿

### 도구 오사용 (tool)

```markdown
---
category: tool
severity: moderate
tools_involved: [sed, python]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
엑셀에서 추출한 CSV의 특정 컬럼 값을 일괄 치환하려고 했다.

## 처음 시도 (실패)
sed -i 's/old/new/g' data.csv
-> 문제: CSV 안에 쉼표, 따옴표가 포함되어 sed로 정확한 컬럼 지정 불가

## 두 번째 시도 (실패)
awk -F',' '{gsub(/old/,"new",$3); print}' OFS=',' data.csv
-> 문제: 따옴표로 감싼 필드 내 쉼표를 구분자로 오인

## 최종 해결
python3 csv 모듈로 컬럼 단위 정확한 치환
-> 성공: csv 모듈이 따옴표/쉼표를 정확히 처리

## 교훈
CSV 컬럼 단위 조작은 sed/awk 대신 python csv 모듈을 우선 사용해야 한다.

## 반영 제안
CLAUDE.md "도구 사용 규칙"에 추가:
> CSV 파일의 특정 컬럼 값 치환 시 sed/awk 대신 python csv 모듈 사용.
```

### 접근 방식 전환 (approach)

```markdown
---
category: approach
severity: moderate
tools_involved: [bash, python]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
100개 엑셀 파일에서 특정 시트의 데이터를 추출해야 했다.

## 처음 접근 (비효율)
파일 하나씩 순차 처리하는 bash 루프
-> 각 파일마다 python 프로세스를 새로 시작해서 15분 소요

## 개선된 접근
python 스크립트 하나에서 glob으로 전체 파일 리스트를 받아 일괄 처리
-> 프로세스 1회 시작, openpyxl 재사용 -> 2분으로 단축

## 교훈
다수 파일 처리 시 bash 루프 + 파일당 python 호출 대신 python 내부 루프로 일괄 처리.

## 반영 제안
CLAUDE.md "작업 패턴"에 추가:
> 10개 이상 파일 처리 시 bash 루프에서 파일마다 python 호출 금지. python 일괄 처리.
```

### 환경 문제 (env)

```markdown
---
category: env
severity: critical
tools_involved: [pip, openpyxl]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
openpyxl로 엑셀 파일을 읽으려고 했다.

## 문제
pip install openpyxl 실행 시 --break-system-packages 플래그 누락으로 실패

## 해결
pip install openpyxl --break-system-packages

## 반영 제안
CLAUDE.md "환경 설정"에 추가:
> pip install 시 항상 --break-system-packages 플래그 포함.
```

### 프로젝트 컨텍스트 (context)

```markdown
---
category: context
severity: moderate
tools_involved: [playwright]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
Playwright E2E 테스트에서 사이드바 탭 클릭 시 strict mode violation 발생.

## 문제
getByRole('button', { name: '발주 관리' })가 사이드바 버튼과 대시보드 카드 버튼 2개에 매칭됨.

## 해결
aside nav 스코핑: page.locator('aside nav').getByRole('button', { name: tabName })

## 반영 제안
CLAUDE.md "Playwright E2E 작성 시 주의사항"에 추가:
> 사이드바 탭 클릭 시 반드시 aside nav 스코핑 사용 (clickSidebarTab 헬퍼).
```

## 디렉토리 구조

```
session-learnings/
├── README.md              # 이 파일 (형식 가이드)
├── pending/               # 미처리 학습
├── applied/               # 반영 완료
├── rejected/              # 검토 후 불필요
├── summary/               # 카테고리별 누적 요약
│   ├── skill.md
│   ├── tool.md
│   ├── approach.md
│   ├── env.md
│   ├── syntax.md
│   ├── api.md
│   └── context.md
└── analytics/
    └── dashboard.md       # 전체 현황
```
