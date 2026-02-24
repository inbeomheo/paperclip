/**
 * 그래프 거리 계산 라이브러리
 * BFS 알고리즘을 사용하여 개념 간 최단 거리를 계산합니다.
 */

export interface GraphNode {
  id: string
  neighbors: string[]
}

export interface RelationData {
  fromId: string
  toId: string
}

/**
 * 관계 데이터로 양방향 그래프 구축
 * @param relations 관계 배열 (방향 무시, 양방향으로 처리)
 * @returns 그래프 맵 (노드 ID -> GraphNode)
 */
export function buildGraph(
  relations: RelationData[]
): Map<string, GraphNode> {
  const graph = new Map<string, GraphNode>()

  // 모든 노드 초기화
  for (const relation of relations) {
    if (!graph.has(relation.fromId)) {
      graph.set(relation.fromId, { id: relation.fromId, neighbors: [] })
    }
    if (!graph.has(relation.toId)) {
      graph.set(relation.toId, { id: relation.toId, neighbors: [] })
    }
  }

  // 양방향 연결 추가
  for (const relation of relations) {
    const fromNode = graph.get(relation.fromId)!
    const toNode = graph.get(relation.toId)!

    // 중복 방지
    if (!fromNode.neighbors.includes(relation.toId)) {
      fromNode.neighbors.push(relation.toId)
    }
    if (!toNode.neighbors.includes(relation.fromId)) {
      toNode.neighbors.push(relation.fromId)
    }
  }

  return graph
}

/**
 * BFS로 두 노드 간 최단 거리 계산
 * @param graph 그래프 맵
 * @param startId 시작 노드 ID
 * @param endId 끝 노드 ID
 * @returns 최단 거리 (-1: 연결 안됨)
 */
export function shortestPath(
  graph: Map<string, GraphNode>,
  startId: string,
  endId: string
): number {
  if (startId === endId) return 0

  // 시작 또는 끝 노드가 그래프에 없는 경우
  if (!graph.has(startId) || !graph.has(endId)) {
    return -1
  }

  const visited = new Set<string>([startId])
  const queue: Array<{ id: string; distance: number }> = [
    { id: startId, distance: 0 },
  ]

  while (queue.length > 0) {
    const { id, distance } = queue.shift()!
    const node = graph.get(id)

    if (!node) continue

    for (const neighborId of node.neighbors) {
      if (neighborId === endId) {
        return distance + 1
      }

      if (!visited.has(neighborId)) {
        visited.add(neighborId)
        queue.push({ id: neighborId, distance: distance + 1 })
      }
    }
  }

  return -1 // 연결 안됨
}

export interface NearestConcept {
  id: string
  distance: number
}

/**
 * 특정 노드에서 N홉 이내의 모든 노드 찾기
 * @param graph 그래프 맵
 * @param startId 시작 노드 ID
 * @param maxDistance 최대 거리 (기본값: 3)
 * @returns 거리와 함께 노드 목록 (자기 자신 제외)
 */
export function findNearestConcepts(
  graph: Map<string, GraphNode>,
  startId: string,
  maxDistance: number = 3
): NearestConcept[] {
  const result: NearestConcept[] = []

  // 시작 노드가 그래프에 없는 경우
  if (!graph.has(startId)) {
    return result
  }

  const visited = new Set<string>([startId])
  const queue: Array<{ id: string; distance: number }> = [
    { id: startId, distance: 0 },
  ]

  while (queue.length > 0) {
    const { id, distance } = queue.shift()!

    // 최대 거리 초과 시 중단
    if (distance >= maxDistance) continue

    const node = graph.get(id)
    if (!node) continue

    for (const neighborId of node.neighbors) {
      if (!visited.has(neighborId)) {
        visited.add(neighborId)
        const newDistance = distance + 1

        result.push({ id: neighborId, distance: newDistance })

        // 최대 거리 미만인 경우만 큐에 추가
        if (newDistance < maxDistance) {
          queue.push({ id: neighborId, distance: newDistance })
        }
      }
    }
  }

  // 거리순 정렬
  return result.sort((a, b) => a.distance - b.distance)
}

/**
 * 거리별로 노드 그룹화
 * @param concepts 거리와 함께 노드 목록
 * @returns 거리별 노드 ID 배열 맵
 */
export function groupByDistance(
  concepts: NearestConcept[]
): Map<number, string[]> {
  const grouped = new Map<number, string[]>()

  for (const { id, distance } of concepts) {
    if (!grouped.has(distance)) {
      grouped.set(distance, [])
    }
    grouped.get(distance)!.push(id)
  }

  return grouped
}
