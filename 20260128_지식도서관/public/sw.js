const CACHE_NAME = "compound-growth-v1"
const STATIC_ASSETS = [
  "/",
  "/concepts",
  "/graph",
  "/daily",
  "/calendar",
  "/review",
  "/stats",
  "/settings",
]

// 설치 시 정적 자산 캐싱
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS)
    })
  )
  self.skipWaiting()
})

// 활성화 시 이전 캐시 삭제
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    })
  )
  self.clients.claim()
})

// 네트워크 우선, 실패 시 캐시 전략
self.addEventListener("fetch", (event) => {
  // API 요청은 네트워크만 사용
  if (event.request.url.includes("/api/")) {
    return
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // 성공적인 응답을 캐시에 저장
        if (response.status === 200) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone)
          })
        }
        return response
      })
      .catch(() => {
        // 네트워크 실패 시 캐시에서 제공
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse
          }
          // HTML 요청인 경우 오프라인 페이지 반환
          if (event.request.headers.get("accept")?.includes("text/html")) {
            return caches.match("/")
          }
          return new Response("오프라인 상태입니다.", { status: 503 })
        })
      })
  )
})

// 백그라운드 동기화 (향후 확장용)
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-concepts") {
    // 오프라인에서 생성된 개념 동기화
    console.log("Syncing concepts...")
  }
})
