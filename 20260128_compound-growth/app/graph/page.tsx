"use client";

import { KnowledgeGraph } from "@/components/graph";

export default function GraphPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">지식 그래프</h1>
        <p className="text-gray-500">개념들의 관계를 시각화하고 새로운 연결을 만드세요</p>
      </div>

      <KnowledgeGraph />
    </div>
  );
}
