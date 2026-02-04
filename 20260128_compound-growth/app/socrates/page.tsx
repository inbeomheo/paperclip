"use client";

import { Suspense } from "react";
import { SocratesSession } from "@/components/socrates";

function SocratesContent() {
  return <SocratesSession />;
}

export default function SocratesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">소크라테스 질문</h1>
        <p className="text-gray-500">5단계 질문으로 개념을 깊이 이해하세요</p>
      </div>

      <Suspense fallback={<div className="h-64 bg-gray-100 rounded-lg animate-pulse" />}>
        <SocratesContent />
      </Suspense>
    </div>
  );
}
