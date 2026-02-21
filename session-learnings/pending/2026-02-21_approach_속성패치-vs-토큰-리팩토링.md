---
category: approach
severity: critical
tools_involved: [tailwind, designTokens.ts]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
40개+ 컴포넌트의 border/shadow/rounded 스타일을 통일해야 했다.

## 처음 접근 (비효율)
속성 단위로 일일이 패치:
1차: 메인 컨테이너 border 색상 (7파일 19건)
2차: dark:border-white 전체 (40파일 157건)
3차: border-slate-100 (35파일 112건)
4차: dashed→solid (6파일 7건)
5차: shadow/rounded/divide/ring (34파일 110건)
→ 5라운드, ~420건 수정했는데도 사용자가 "아직도 제각각" 지적

## 근본 원인
각 컴포넌트가 `rounded-2xl shadow-card border border-slate-200/60 dark:border-slate-700`을 인라인으로 직접 조합.
속성 하나 바꾸면 40개 파일을 돌아다녀야 하고, 빼먹으면 불일치 재발.

## 개선된 접근
`designTokens.ts`에 카드 레벨 토큰 4종 정의:
- CARD.section (메인 컨테이너)
- CARD.sub (서브 카드)
- CARD.empty (빈 상태)
- CARD.hero (대시보드 히어로)
→ 14파일 39곳에서 인라인 → 토큰 교체
→ 이후 디자인 변경 시 토큰 1줄 수정 = 전체 반영

## 교훈
스타일 불일치 문제를 속성 단위로 패치하면 끝이 없다. 처음부터 토큰/추상화 레벨에서 해결해야 한다.

## 반영 제안
CLAUDE.md "작업 패턴"에 추가:
> 3개 이상 파일에서 동일 스타일 패턴이 반복되면, 인라인 수정 대신 디자인 토큰(designTokens.ts)으로 추상화 후 교체할 것.
