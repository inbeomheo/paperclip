---
category: env
severity: moderate
tools_involved: [bash, git hook, read]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
git pre-commit hook에서 `read -p` 명령으로 사용자 입력을 받으려 했다.

## 처음 시도 (실패)
```bash
read -p "학습 기록 없이 커밋 (y) / 취소하고 기록 (n): " answer
```
-> Claude Code의 Bash 도구는 비대화형이라 `read`가 stdin을 받지 못하고 즉시 빈 값 반환 → 항상 커밋 차단

`echo "y" | git commit`으로 파이프 시도 → git이 stdin을 소비해서 hook의 `read`까지 전달 안 됨

## 최종 해결
```bash
if [ ! -t 0 ]; then
    # 비대화형: 리마인더만 출력하고 통과
    echo "[세션 학습 리마인더] 변경 파일 N개"
else
    # 대화형 터미널: read 프롬프트
    read -p "..." answer </dev/tty
fi
```

## 교훈
git hook에서 사용자 입력이 필요한 경우, `[ ! -t 0 ]`로 비대화형 환경을 감지하고 graceful 통과시켜야 한다.

## 반영 제안
CLAUDE.md "환경 설정"에 추가:
> git hook에서 `read` 사용 시 `[ ! -t 0 ]` 체크 필수. Claude Code/CI 등 비대화형 환경에서는 프롬프트를 건너뛰도록 처리.
