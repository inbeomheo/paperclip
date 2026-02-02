import type { Concept, Relation, ConceptStatus, RelationType } from "@/types"
import { CONCEPT_STATUS, RELATION_TYPES } from "@/lib/constants"

// 가든 설정 인터페이스
export interface GardenConfig {
  title: string
  description?: string
  author?: string
  baseUrl?: string
}

// 개념 with 태그
export interface ConceptWithTags extends Concept {
  tags?: Array<{ tag: { name: string; color: string } }>
}

// 슬러그 생성 (한글 지원)
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w가-힣-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

// WikiLink 처리: [[개념제목]] -> <a href="./concept-slug.html">개념제목</a>
export function processWikiLinks(
  content: string,
  conceptMap: Map<string, string> // title -> slug
): string {
  return content.replace(/\[\[([^\]]+)\]\]/g, (match, title) => {
    const slug = conceptMap.get(title)
    if (slug) {
      return `<a href="../concepts/${slug}.html" class="wikilink">${title}</a>`
    }
    // 존재하지 않는 링크는 빨간 점선 표시
    return `<span class="wikilink-missing">${title}</span>`
  })
}

// 간단한 마크다운 -> HTML 변환
export function markdownToHtml(markdown: string): string {
  if (!markdown) return ""

  let html = markdown

  // 코드 블록 (먼저 처리하여 내부 마크다운 방지)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="language-${lang || "text"}">${escapeHtml(code.trim())}</code></pre>`
  })

  // 인라인 코드
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>")

  // 헤더
  html = html.replace(/^#### (.+)$/gm, "<h4>$1</h4>")
  html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>")
  html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>")
  html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>")

  // 굵은 글씨
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")

  // 기울임
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>")

  // 링크
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')

  // 이미지
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')

  // 수평선
  html = html.replace(/^---$/gm, "<hr>")

  // 인용문
  html = html.replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>")

  // 순서 없는 리스트
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>")
  html = html.replace(/(<li>.*<\/li>)\n(?=<li>)/g, "$1")
  html = html.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>")

  // 순서 있는 리스트
  html = html.replace(/^\d+\. (.+)$/gm, "<li>$1</li>")

  // 단락
  html = html.replace(/\n\n/g, "</p><p>")
  html = `<p>${html}</p>`

  // 정리
  html = html.replace(/<p><\/p>/g, "")
  html = html.replace(/<p>(<h[1-6]>)/g, "$1")
  html = html.replace(/(<\/h[1-6]>)<\/p>/g, "$1")
  html = html.replace(/<p>(<ul>)/g, "$1")
  html = html.replace(/(<\/ul>)<\/p>/g, "$1")
  html = html.replace(/<p>(<pre>)/g, "$1")
  html = html.replace(/(<\/pre>)<\/p>/g, "$1")
  html = html.replace(/<p>(<blockquote>)/g, "$1")
  html = html.replace(/(<\/blockquote>)<\/p>/g, "$1")
  html = html.replace(/<p>(<hr>)/g, "$1")
  html = html.replace(/(<hr>)<\/p>/g, "$1")

  return html
}

// HTML 이스케이프
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

// 날짜 포맷
function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

// 인덱스 페이지 생성
function generateIndexPage(
  concepts: ConceptWithTags[],
  config: GardenConfig
): string {
  const conceptsByStatus: Record<ConceptStatus, ConceptWithTags[]> = {
    seedling: [],
    growing: [],
    evergreen: [],
  }

  concepts.forEach((c) => {
    if (conceptsByStatus[c.status]) {
      conceptsByStatus[c.status].push(c)
    }
  })

  const conceptCards = concepts
    .map((c) => {
      const slug = generateSlug(c.title)
      const statusInfo = CONCEPT_STATUS[c.status]
      const tags = c.tags?.map((t) => t.tag.name).join(", ") || ""

      return `
        <article class="concept-card" data-status="${c.status}" data-title="${c.title.toLowerCase()}" data-tags="${tags.toLowerCase()}">
          <a href="./concepts/${slug}.html">
            <h3>${c.title}</h3>
            <span class="status status-${c.status}">${statusInfo.label}</span>
            ${c.definitionL5 ? `<p class="definition">${c.definitionL5}</p>` : ""}
            ${tags ? `<div class="tags">${c.tags?.map((t) => `<span class="tag">${t.tag.name}</span>`).join("")}</div>` : ""}
          </a>
        </article>
      `
    })
    .join("\n")

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${config.title}</title>
  <meta name="description" content="${config.description || "디지털 가든 - 지식 관리 시스템"}">
  ${config.author ? `<meta name="author" content="${config.author}">` : ""}
  <link rel="stylesheet" href="./css/style.css">
</head>
<body>
  <header class="garden-header">
    <h1>${config.title}</h1>
    ${config.description ? `<p class="description">${config.description}</p>` : ""}
  </header>

  <main>
    <section class="search-section">
      <input type="text" id="search" placeholder="개념 검색..." class="search-input">
      <div class="filter-buttons">
        <button class="filter-btn active" data-filter="all">전체 (${concepts.length})</button>
        <button class="filter-btn" data-filter="seedling">씨앗 (${conceptsByStatus.seedling.length})</button>
        <button class="filter-btn" data-filter="growing">성장중 (${conceptsByStatus.growing.length})</button>
        <button class="filter-btn" data-filter="evergreen">상록수 (${conceptsByStatus.evergreen.length})</button>
      </div>
    </section>

    <section class="concepts-grid">
      ${conceptCards}
    </section>
  </main>

  <footer class="garden-footer">
    <p>마지막 업데이트: ${formatDate(new Date())}</p>
    <p>총 ${concepts.length}개의 개념</p>
  </footer>

  <script src="./js/garden.js"></script>
</body>
</html>`
}

// 개념 상세 페이지 생성
function generateConceptPage(
  concept: ConceptWithTags,
  concepts: ConceptWithTags[],
  relations: Relation[],
  config: GardenConfig
): string {
  const conceptMap = new Map<string, string>()
  const conceptById = new Map<string, ConceptWithTags>()

  concepts.forEach((c) => {
    conceptMap.set(c.title, generateSlug(c.title))
    conceptById.set(c.id, c)
  })

  const statusInfo = CONCEPT_STATUS[concept.status]

  // 본문 처리
  let descriptionHtml = ""
  if (concept.description) {
    descriptionHtml = markdownToHtml(concept.description)
    descriptionHtml = processWikiLinks(descriptionHtml, conceptMap)
  }

  // 관계 정보
  const outgoingRelations = relations.filter((r) => r.fromId === concept.id)
  const incomingRelations = relations.filter((r) => r.toId === concept.id)

  const relationsHtml =
    outgoingRelations.length > 0 || incomingRelations.length > 0
      ? `
    <section class="relations">
      <h2>연결된 개념</h2>
      <ul class="relation-list">
        ${outgoingRelations
          .map((r) => {
            const target = conceptById.get(r.toId)
            if (!target) return ""
            const relInfo = RELATION_TYPES[r.relationType as RelationType]
            return `<li class="relation outgoing">
              <span class="relation-type">${relInfo?.label || r.relationType}</span>
              <a href="./${generateSlug(target.title)}.html">${target.title}</a>
              ${r.label ? `<span class="relation-label">(${r.label})</span>` : ""}
            </li>`
          })
          .join("")}
        ${incomingRelations
          .map((r) => {
            const source = conceptById.get(r.fromId)
            if (!source) return ""
            const relInfo = RELATION_TYPES[r.relationType as RelationType]
            return `<li class="relation incoming">
              <a href="./${generateSlug(source.title)}.html">${source.title}</a>
              <span class="relation-type">${relInfo?.label || r.relationType}</span>
              ${r.label ? `<span class="relation-label">(${r.label})</span>` : ""}
            </li>`
          })
          .join("")}
      </ul>
    </section>
  `
      : ""

  // 태그
  const tagsHtml =
    concept.tags && concept.tags.length > 0
      ? `<div class="tags">${concept.tags.map((t) => `<span class="tag">${t.tag.name}</span>`).join("")}</div>`
      : ""

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${concept.title} - ${config.title}</title>
  <meta name="description" content="${concept.definitionL5 || concept.title}">
  ${config.author ? `<meta name="author" content="${config.author}">` : ""}
  <link rel="stylesheet" href="../css/style.css">
</head>
<body>
  <header class="concept-header">
    <nav class="breadcrumb">
      <a href="../index.html">${config.title}</a> / ${concept.title}
    </nav>
  </header>

  <main class="concept-main">
    <article class="concept-article">
      <header class="article-header">
        <h1>${concept.title}</h1>
        <div class="meta">
          <span class="status status-${concept.status}">${statusInfo.label}</span>
          ${concept.domain ? `<span class="domain">${concept.domain}</span>` : ""}
          ${tagsHtml}
        </div>
        ${concept.definitionL5 ? `<p class="definition-l5">${concept.definitionL5}</p>` : ""}
      </header>

      <div class="article-content">
        ${descriptionHtml || "<p>아직 내용이 없습니다.</p>"}
      </div>

      ${relationsHtml}

      <footer class="article-footer">
        <p>생성: ${formatDate(concept.createdAt)}</p>
        <p>수정: ${formatDate(concept.updatedAt)}</p>
      </footer>
    </article>
  </main>

  <footer class="garden-footer">
    <a href="../index.html">홈으로 돌아가기</a>
  </footer>
</body>
</html>`
}

// CSS 스타일 생성
function generateStyleCSS(): string {
  return `/* 디지털 가든 스타일 */
:root {
  --color-bg: #fefefe;
  --color-text: #1a1a1a;
  --color-text-muted: #666;
  --color-border: #e5e5e5;
  --color-accent: #0066cc;
  --color-accent-light: #e6f0ff;
  --color-seedling: #10b981;
  --color-growing: #f59e0b;
  --color-evergreen: #3b82f6;
  --color-wikilink-missing: #dc2626;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: "Fira Code", "Consolas", "Monaco", monospace;
  --max-width: 800px;
  --radius: 8px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg: #1a1a1a;
    --color-text: #e5e5e5;
    --color-text-muted: #999;
    --color-border: #333;
    --color-accent-light: #1a3a5c;
  }
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  font-size: 16px;
  line-height: 1.6;
}

body {
  font-family: var(--font-sans);
  background: var(--color-bg);
  color: var(--color-text);
  padding: 2rem;
  max-width: var(--max-width);
  margin: 0 auto;
}

/* 헤더 */
.garden-header {
  text-align: center;
  margin-bottom: 3rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
}

.garden-header h1 {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.garden-header .description {
  color: var(--color-text-muted);
  font-size: 1.1rem;
}

/* 검색 */
.search-section {
  margin-bottom: 2rem;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem;
  font-size: 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-bg);
  color: var(--color-text);
  margin-bottom: 1rem;
}

.search-input:focus {
  outline: none;
  border-color: var(--color-accent);
}

.filter-buttons {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 0.5rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-bg);
  color: var(--color-text);
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.filter-btn:hover,
.filter-btn.active {
  background: var(--color-accent);
  color: white;
  border-color: var(--color-accent);
}

/* 개념 그리드 */
.concepts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1.5rem;
}

.concept-card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 1.25rem;
  transition: box-shadow 0.2s, transform 0.2s;
}

.concept-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.concept-card a {
  text-decoration: none;
  color: inherit;
  display: block;
}

.concept-card h3 {
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
  color: var(--color-accent);
}

.concept-card .definition {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  margin-top: 0.5rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.concept-card.hidden {
  display: none;
}

/* 상태 배지 */
.status {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  border-radius: 4px;
  font-weight: 500;
}

.status-seedling {
  background: var(--color-seedling);
  color: white;
}

.status-growing {
  background: var(--color-growing);
  color: white;
}

.status-evergreen {
  background: var(--color-evergreen);
  color: white;
}

/* 태그 */
.tags {
  display: flex;
  gap: 0.25rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}

.tag {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  background: var(--color-accent-light);
  color: var(--color-accent);
  border-radius: 4px;
}

/* 개념 상세 페이지 */
.breadcrumb {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  margin-bottom: 1.5rem;
}

.breadcrumb a {
  color: var(--color-accent);
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.concept-main {
  padding: 2rem 0;
}

.article-header {
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.article-header h1 {
  font-size: 2rem;
  margin-bottom: 0.75rem;
}

.article-header .meta {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
}

.article-header .domain {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  background: var(--color-border);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
}

.definition-l5 {
  font-size: 1.1rem;
  color: var(--color-text-muted);
  font-style: italic;
  margin-top: 1rem;
  padding: 1rem;
  background: var(--color-accent-light);
  border-radius: var(--radius);
}

/* 본문 콘텐츠 */
.article-content {
  line-height: 1.8;
}

.article-content h1,
.article-content h2,
.article-content h3,
.article-content h4 {
  margin: 1.5em 0 0.75em;
}

.article-content p {
  margin-bottom: 1em;
}

.article-content ul,
.article-content ol {
  margin: 1em 0;
  padding-left: 2em;
}

.article-content li {
  margin: 0.5em 0;
}

.article-content blockquote {
  margin: 1em 0;
  padding: 0.5em 1em;
  border-left: 4px solid var(--color-accent);
  background: var(--color-accent-light);
  font-style: italic;
}

.article-content pre {
  margin: 1em 0;
  padding: 1em;
  background: #1a1a1a;
  color: #e5e5e5;
  border-radius: var(--radius);
  overflow-x: auto;
}

.article-content code {
  font-family: var(--font-mono);
  font-size: 0.9em;
}

.article-content p code {
  background: var(--color-accent-light);
  padding: 0.125em 0.375em;
  border-radius: 4px;
}

.article-content a {
  color: var(--color-accent);
}

.article-content img {
  max-width: 100%;
  height: auto;
  border-radius: var(--radius);
  margin: 1em 0;
}

/* WikiLink */
.wikilink {
  color: var(--color-accent);
  text-decoration: none;
  border-bottom: 1px solid var(--color-accent);
}

.wikilink:hover {
  background: var(--color-accent-light);
}

.wikilink-missing {
  color: var(--color-wikilink-missing);
  border-bottom: 1px dashed var(--color-wikilink-missing);
}

/* 관계 섹션 */
.relations {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.relations h2 {
  font-size: 1.25rem;
  margin-bottom: 1rem;
}

.relation-list {
  list-style: none;
  padding: 0;
}

.relation {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--color-border);
}

.relation:last-child {
  border-bottom: none;
}

.relation-type {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  background: var(--color-border);
  padding: 0.125rem 0.5rem;
  border-radius: 4px;
}

.relation a {
  color: var(--color-accent);
  text-decoration: none;
}

.relation a:hover {
  text-decoration: underline;
}

.relation-label {
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

/* 푸터 */
.article-footer {
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.article-footer p {
  margin: 0.25rem 0;
}

.garden-footer {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
  text-align: center;
  color: var(--color-text-muted);
  font-size: 0.875rem;
}

.garden-footer a {
  color: var(--color-accent);
  text-decoration: none;
}

.garden-footer a:hover {
  text-decoration: underline;
}

/* 반응형 */
@media (max-width: 640px) {
  body {
    padding: 1rem;
  }

  .garden-header h1 {
    font-size: 1.75rem;
  }

  .concepts-grid {
    grid-template-columns: 1fr;
  }

  .filter-buttons {
    justify-content: center;
  }
}
`
}

// JavaScript 생성
function generateGardenJS(): string {
  return `// 디지털 가든 스크립트
document.addEventListener('DOMContentLoaded', function() {
  const searchInput = document.getElementById('search');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const conceptCards = document.querySelectorAll('.concept-card');

  let currentFilter = 'all';

  // 검색 기능
  if (searchInput) {
    searchInput.addEventListener('input', function(e) {
      const query = e.target.value.toLowerCase().trim();
      filterConcepts(query, currentFilter);
    });
  }

  // 필터 버튼
  filterButtons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      filterButtons.forEach(function(b) { b.classList.remove('active'); });
      this.classList.add('active');
      currentFilter = this.dataset.filter;
      const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
      filterConcepts(query, currentFilter);
    });
  });

  function filterConcepts(query, status) {
    conceptCards.forEach(function(card) {
      const title = card.dataset.title || '';
      const tags = card.dataset.tags || '';
      const cardStatus = card.dataset.status || '';

      const matchesQuery = !query || title.includes(query) || tags.includes(query);
      const matchesStatus = status === 'all' || cardStatus === status;

      if (matchesQuery && matchesStatus) {
        card.classList.remove('hidden');
      } else {
        card.classList.add('hidden');
      }
    });
  }
});
`
}

// 전체 가든 생성
export async function generateGarden(
  concepts: ConceptWithTags[],
  relations: Relation[],
  config: GardenConfig
): Promise<Map<string, string>> {
  const files = new Map<string, string>()

  // CSS 파일
  files.set("css/style.css", generateStyleCSS())

  // JS 파일
  files.set("js/garden.js", generateGardenJS())

  // 인덱스 페이지
  files.set("index.html", generateIndexPage(concepts, config))

  // 개념별 상세 페이지
  concepts.forEach((concept) => {
    const slug = generateSlug(concept.title)
    const page = generateConceptPage(concept, concepts, relations, config)
    files.set(`concepts/${slug}.html`, page)
  })

  return files
}
