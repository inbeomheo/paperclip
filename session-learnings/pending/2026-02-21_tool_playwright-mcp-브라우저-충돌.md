---
category: tool
severity: minor
tools_involved: [playwright-mcp, chrome-devtools-mcp]
target: CLAUDE.md
date: 2026-02-21
---

## 상황
Playwright MCP로 스크린샷을 찍으려고 했다.

## 문제
`browserType.launchPersistentContext: Failed to launch the browser process` 에러 발생.
사용자가 Chrome을 이미 열어둔 상태에서 Playwright MCP가 같은 user-data-dir로 Chrome을 실행하려다 충돌.

## 해결
chrome-devtools MCP로 전환 — 이미 열려있는 Chrome에 DevTools 프로토콜로 연결.
`mcp__chrome-devtools__navigate_page`, `take_screenshot`, `click` 등으로 동일 작업 수행.

## 교훈
Playwright MCP 브라우저 실행이 실패하면 chrome-devtools MCP를 대안으로 사용.

## 반영 제안
CLAUDE.md "도구 사용 규칙"에 추가:
> Playwright MCP 브라우저 실행 실패 시 chrome-devtools MCP로 전환. 이미 열려있는 Chrome에 연결 가능.
