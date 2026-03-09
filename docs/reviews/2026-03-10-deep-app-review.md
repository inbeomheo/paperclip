# PipeMaster 심층 검토

> 작성일: 2026-03-10
> 대상: `251231_PipeMaster` 루트 React 앱
> 범위: 코드 정적 검토, 로컬 검증 명령 실행, 워크트리/CI 상태 점검

## 요약

현재 앱은 화면 단위 기능은 어느 정도 동작 가능한 형태로 보이지만, 운영 기준으로는 즉시 손봐야 할 문제가 뚜렷하다.

가장 큰 리스크는 다음 3가지다.

1. 클라우드 연동 보안 모델이 사실상 무인증 공개 쓰기 구조다.
2. 거래 수정/삭제/입고취소가 비원자적이라 데이터 유실과 재고 불일치가 발생할 수 있다.
3. CI와 리포지토리 구조가 실제 앱 상태를 제대로 검증하지 못한다.

## 우선순위별 핵심 발견

### P0

#### 1. Supabase 연결 설계가 사실상 공개 쓰기 데이터베이스다

- 근거 파일: [components/CloudConnectModal.tsx](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx)
- 핵심 위치:
  - `DROP TABLE IF EXISTS ...`: 22-24행
  - `CREATE POLICY ... FOR ALL USING (true) WITH CHECK (true)`: 76, 80, 84, 92, 99행
  - QR로 접속 정보 노출: 168행, 216행

문제:

- 연결용 SQL 템플릿이 기존 테이블을 삭제하는 방향으로 작성되어 있다.
- 모든 테이블과 스토리지 버킷이 `FOR ALL USING (true)` 정책이라, 키를 아는 사용자는 읽기/쓰기/삭제를 모두 할 수 있다.
- 같은 화면에서 URL/API Key를 QR 및 복사 버튼으로 그대로 배포한다.

영향:

- 실수나 유출 한 번으로 전체 데이터 파괴가 가능하다.
- 앱 권한 모델이 아니라 "키를 가진 사람은 전부 관리자" 모델이다.

#### 2. CI 워크플로우가 앱 변경을 검증하지 못한다

- 근거 파일: [copilot-setup-steps.yml](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/.github/workflows/copilot-setup-steps.yml)
- 핵심 위치:
  - 트리거 경로 제한: 5-10행
  - 빌드 명령: 33-34행

문제:

- `push`/`pull_request`가 앱 코드가 아니라 워크플로우 파일 변경에만 반응한다.
- 빌드 명령이 `npm run build`가 아니라 `npx run build`다.

재현:

```powershell
npx run build
```

결과:

- `Cannot find module '...\\build'`

영향:

- 앱 코드가 깨져도 CI가 아예 돌지 않거나, 돌아도 잘못된 명령 때문에 실패한다.

### P1

#### 3. 거래 수정 플로우가 원본 데이터를 먼저 파괴한다

- 근거 파일: [App.tsx](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/App.tsx)
- 핵심 위치:
  - 입고 수정 시작 전 취소 처리: 280행
  - 수정 모달 오픈: 293행
  - 일반 거래 수정 전 삭제 처리: 306행
  - 수정 모달 오픈: 308행

문제:

- 수정 시작 시 기존 거래를 먼저 `revertInboundTransaction` 또는 `deleteTransaction`으로 처리한 뒤 모달을 연다.
- 사용자가 모달을 닫거나, 업로드/저장 중 실패하면 원본은 이미 삭제 또는 취소된 상태다.

영향:

- 수정 기능이 사실상 "삭제 후 재입력"로 동작한다.
- 사용자 입장에서는 수정 실패가 데이터 유실처럼 보인다.

#### 4. 거래 삭제가 비원자적이라 재고와 이력이 어긋날 수 있다

- 근거 파일: [hooks/useInventoryData.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts)
- 핵심 위치:
  - 재고 영향 되돌리기: 512-559행
  - 단건 삭제: 561-570행
  - 일괄 삭제: 572-582행

문제:

- `deleteTransaction`과 `batchDeleteTransactions`는 soft-delete 전에 `reverseStockEffects`를 먼저 수행한다.
- 이후 삭제 API가 실패하면 거래는 살아 있고 재고만 바뀐 상태가 된다.

영향:

- 재고 수량과 거래 이력의 정합성이 깨진다.
- 클라우드 모드에서는 이 문제가 특히 치명적이다.

#### 5. 발주 입고와 입고취소가 다중 write 순차 호출이라 부분 실패 시 상태가 갈라진다

- 근거 파일: [hooks/useInventoryData.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts)
- 핵심 위치:
  - 입고 저장: 388행
  - 발주 상태 갱신: 389행
  - 재고 갱신: 393행
  - 입고취소 시 발주 갱신: 454행
  - 입고취소 soft-delete: 455행
  - 입고취소 재고 갱신: 458행

문제:

- 하나의 비즈니스 작업을 여러 API 호출로 쪼개서 순차 실행한다.
- 중간 단계 실패 시 롤백이 없다.

영향:

- 발주 상태, 입고 이력, 자재 재고가 서로 다른 상태로 남을 수 있다.

#### 6. 잘못된 클라우드 자격증명 상태에서 앱이 빈 데이터 상태로 고정될 수 있다

- 근거 파일:
  - [components/CloudConnectModal.tsx](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/components/CloudConnectModal.tsx)
  - [hooks/useInventoryData.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts)
  - [services/supabase.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/services/supabase.ts)
- 핵심 위치:
  - 연결 성공 판정: `CloudConnectModal.tsx` 137-143행
  - 초기 상태 초기화: `useInventoryData.ts` 49-52행
  - 구독 연결: `useInventoryData.ts` 76-80행
  - fetch 에러를 선택적 콜백으로만 전달: `supabase.ts` 62-63행, 108-109행, 153-154행

문제:

- 연결 모달은 실제 fetch/auth 검증 없이 `createClient` 성공만으로 연결 성공처럼 처리한다.
- 초기화 시 메모리 상태를 먼저 `[]`로 비운다.
- 구독 fetch 실패 시 fallback 처리나 사용자 오류 노출이 없다.

영향:

- 잘못된 URL/Key가 저장된 상태에서 로컬 데이터 대신 빈 화면만 보일 수 있다.

### P2

#### 7. localStorage 파싱 실패가 조용한 데이터 소실로 이어질 수 있다

- 근거 파일:
  - [hooks/useInventoryData.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useInventoryData.ts)
  - [hooks/useDebouncedLocalStorage.ts](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/hooks/useDebouncedLocalStorage.ts)
- 핵심 위치:
  - 로컬 데이터 로드: 60-66행
  - debounce 저장: `useDebouncedLocalStorage.ts` 32-35행

문제:

- `JSON.parse` 실패 시 빈 배열 상태로 계속 진행한다.
- 이후 debounce 저장이 그 빈 상태를 다시 localStorage에 덮어쓸 수 있다.

영향:

- 원래 데이터가 손상된 상태에서 사용자 추가 작업이 들어오면 복구가 더 어려워진다.

#### 8. 리포지토리 구조와 실제 체크아웃 상태가 크게 어긋나 있다

- 근거 파일: [README.md](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/README.md)
- 확인 명령:

```powershell
Test-Path backend
Test-Path frontend
Test-Path contracts
git status --short --untracked-files=all
```

확인 결과:

- `backend`, `frontend`, `contracts` 경로는 실제 파일 시스템에 존재하지 않았다.
- Git 기준으로는 해당 트리 전체가 대량 삭제 상태(`D`)였다.
- README는 여전히 전체 앱이 정상 구조로 존재하는 것처럼 읽힌다.

영향:

- 협업자와 자동화가 잘못된 전제를 갖게 된다.
- 백엔드/프론트엔드 분리 구조 기준 문서와 실제 배포 대상이 불일치한다.

#### 9. 배포 게이트가 약해 깨진 상태의 배포를 허용할 수 있다

- 근거 파일:
  - [package.json](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/package.json)
  - [Dockerfile](/C:/Users/user/Desktop/연습/1.%20자재관리앱/251231_PipeMaster/Dockerfile)

핵심 위치:

- 루트 빌드 스크립트: `package.json` 6-13행
- Docker 빌드 단계: `Dockerfile` 1-7행

문제:

- `build`는 `vite build`만 실행한다.
- Docker 이미지도 테스트나 타입체크 없이 바로 빌드한다.

영향:

- 정적 검증 실패나 테스트 결함이 있어도 배포가 진행될 수 있다.

## 검증 메모

### 직접 실행한 명령

```powershell
npm install
npm run build
npm run test -- --run
npm run test -- --run src/__tests__/utils/retryHelpers.test.ts
npm run test -- --run src/__tests__/utils/commonHelpers.test.ts
npm audit --json
npx run build
```

### 확인 결과

- `npm run build`: 통과
- `npm run test -- --run`: 루트 기준 2개 테스트 파일, 31개 테스트 통과
- `retryHelpers.test.ts`: 통과
- `commonHelpers.test.ts`: 통과
- `npm audit --json`: high 2건 (`rollup`, `minimatch`)
- `npx run build`: 실패

### 추가 메모

- 현재 워크트리에 중요한 삭제 상태가 있어 `backend`, `frontend`, `contracts` 범위는 실제 실행 검증 대상에서 제외했다.
- 타입체크는 로컬 의존성/설정 상태가 불안정해서 신뢰할 수 있는 품질 게이트로 작동하지 못하고 있다. 별도 정리가 필요하다.

## 권장 조치 순서

### 1단계: 운영 사고 방지

1. Supabase 공개 정책과 QR 기반 키 배포를 즉시 중단한다.
2. 거래 수정 플로우를 "원본 보존 후 저장 성공 시 교체" 구조로 바꾼다.
3. 입고/입고취소/거래삭제를 서버 트랜잭션 또는 단일 RPC로 묶는다.

### 2단계: 배포 파이프라인 복구

1. GitHub Actions 트리거를 앱 코드 전체로 넓힌다.
2. `npx run build`를 `npm run build`로 수정한다.
3. CI와 Docker에 최소한 `typecheck`, `test`, `build`를 순서대로 넣는다.

### 3단계: 저장소 정합성 복구

1. `backend`, `frontend`, `contracts` 삭제가 의도인지 먼저 확정한다.
2. 의도된 구조라면 README와 문서를 현재 구조에 맞게 다시 쓴다.
3. 의도되지 않은 삭제라면 배포 전 반드시 트리를 복구한다.

## 결론

이 앱의 현재 위험은 "기능 미완성"보다 "운영 중 데이터/보안 사고 가능성"에 더 가깝다.

특히 클라우드 연동 보안, 거래 수정/삭제 정합성, CI 무력화는 배포 전 우선 차단해야 한다.
