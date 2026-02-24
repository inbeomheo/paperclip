"use client";

import { ConceptList } from "@/components/concepts";

export default function ConceptsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">개념 노트</h1>
        <p className="text-gray-500">지식을 개념 단위로 정리하고 연결하세요</p>
      </div>

      <ConceptList />
    </div>
  );
}
