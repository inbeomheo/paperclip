/**
 * 학습 경로 추천 알고리즘
 *
 * 추천 기준:
 * 1. is-a 관계: 상위 개념을 먼저 학습해야 함
 * 2. has-part 관계: 전체를 이해하기 위해 부분을 먼저 학습
 * 3. causes 관계: 원인을 먼저 이해
 * 4. 성숙도: seedling → growing → evergreen 순으로 우선
 * 5. 복습 필요 개념 우선
 */

import type { Concept, ConceptStatus, RelationType } from "@/types"

interface ConceptWithRelations extends Concept {
  relationsFrom: {
    id: string
    toId: string
    relationType: RelationType
    to: Concept
  }[]
  relationsTo: {
    id: string
    fromId: string
    relationType: RelationType
    from: Concept
  }[]
  reviewHistory?: {
    nextReviewAt: Date
    quality: number
  }[]
}

interface LearningPathItem {
  concept: Concept
  reason: string
  priority: number
  isPrerequisite: boolean
  needsReview: boolean
}

// 개념 우선순위 점수 계산
function calculatePriority(
  concept: ConceptWithRelations,
  allConcepts: Map<string, ConceptWithRelations>
): number {
  let score = 0

  // 1. 성숙도 점수 (낮을수록 더 필요)
  const statusScore: Record<ConceptStatus, number> = {
    seedling: 30,
    growing: 20,
    evergreen: 10,
  }
  score += statusScore[concept.status as ConceptStatus] || 0

  // 2. 선행 학습이 필요한 개념의 수 (적을수록 먼저)
  const prerequisites = getPrerequisites(concept, allConcepts)
  const unlearned = prerequisites.filter(
    (p) => p.status !== "evergreen"
  ).length
  score += unlearned * 10

  // 3. 복습 필요 여부
  if (concept.reviewHistory?.length) {
    const lastReview = concept.reviewHistory[0]
    if (new Date(lastReview.nextReviewAt) <= new Date()) {
      score += 25 // 복습이 필요하면 우선순위 높임
    }
  }

  // 4. 다른 개념의 선행 조건인지 (많을수록 먼저 배워야 함)
  let dependentCount = 0
  allConcepts.forEach((c) => {
    if (c.id !== concept.id) {
      c.relationsTo.forEach((r) => {
        if (
          r.fromId === concept.id &&
          ["is-a", "has-part", "causes"].includes(r.relationType)
        ) {
          dependentCount++
        }
      })
    }
  })
  score += dependentCount * 5

  return score
}

// 선행 학습 개념 찾기
function getPrerequisites(
  concept: ConceptWithRelations,
  allConcepts: Map<string, ConceptWithRelations>
): Concept[] {
  const prerequisites: Concept[] = []

  concept.relationsTo.forEach((relation) => {
    // is-a: 상위 개념이 선행
    // has-part: 부분들이 선행 (이해를 위해)
    // causes: 원인이 선행
    if (["is-a", "causes"].includes(relation.relationType)) {
      const parent = allConcepts.get(relation.fromId)
      if (parent) {
        prerequisites.push(parent)
      }
    }
  })

  return prerequisites
}

// 학습 경로 생성
export function generateLearningPath(
  concepts: ConceptWithRelations[],
  targetConceptId?: string
): LearningPathItem[] {
  const conceptMap = new Map(concepts.map((c) => [c.id, c]))
  const learningPath: LearningPathItem[] = []
  const visited = new Set<string>()

  // 특정 개념이 타겟인 경우, 해당 개념과 관련된 것들만
  if (targetConceptId) {
    const target = conceptMap.get(targetConceptId)
    if (!target) return []

    // BFS로 관련 개념 수집
    const queue = [target]
    const related = new Set<string>([targetConceptId])

    while (queue.length > 0) {
      const current = queue.shift()!

      // 선행 개념들 추가
      current.relationsTo.forEach((r) => {
        if (!related.has(r.fromId) && conceptMap.has(r.fromId)) {
          related.add(r.fromId)
          queue.push(conceptMap.get(r.fromId)!)
        }
      })
    }

    // 관련 개념만 필터링
    concepts = concepts.filter((c) => related.has(c.id))
  }

  // 우선순위 계산 및 정렬
  const scoredConcepts = concepts
    .map((concept) => ({
      concept,
      priority: calculatePriority(concept, conceptMap),
    }))
    .sort((a, b) => b.priority - a.priority)

  // 학습 경로 생성
  scoredConcepts.forEach(({ concept, priority }) => {
    if (visited.has(concept.id)) return
    visited.add(concept.id)

    const prerequisites = getPrerequisites(concept, conceptMap)
    const isPrerequisite = concepts.some((c) =>
      c.relationsTo.some(
        (r) =>
          r.fromId === concept.id &&
          ["is-a", "causes"].includes(r.relationType)
      )
    )

    const needsReview = concept.reviewHistory?.length
      ? new Date(concept.reviewHistory[0].nextReviewAt) <= new Date()
      : false

    let reason = ""
    if (concept.status === "seedling") {
      reason = "새로운 개념 - 기초 학습 필요"
    } else if (needsReview) {
      reason = "복습 예정일이 지남"
    } else if (isPrerequisite) {
      reason = "다른 개념의 선행 조건"
    } else if (concept.status === "growing") {
      reason = "심화 학습 필요"
    } else {
      reason = "복습을 통한 유지"
    }

    learningPath.push({
      concept,
      reason,
      priority,
      isPrerequisite,
      needsReview,
    })
  })

  return learningPath
}

// 오늘의 추천 학습 개념 (상위 5개)
export function getTodayRecommendations(
  concepts: ConceptWithRelations[]
): LearningPathItem[] {
  const path = generateLearningPath(concepts)
  return path.slice(0, 5)
}
