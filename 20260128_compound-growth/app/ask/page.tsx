"use client";

import { KnowledgeQA } from "@/components/rag";

export default function AskPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          지식베이스에 질문하기
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          저장된 개념들을 기반으로 AI가 답변해드립니다
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <KnowledgeQA />
        </div>

        <div className="space-y-4">
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
            <h3 className="font-medium text-purple-800 dark:text-purple-300 mb-2">
              사용 팁
            </h3>
            <ul className="text-sm text-purple-700 dark:text-purple-400 space-y-2">
              <li>• 먼저 &quot;인덱스 갱신&quot;을 클릭하세요</li>
              <li>• 구체적인 질문이 더 좋은 답변을 얻습니다</li>
              <li>• 개념명을 언급하면 관련 정보를 찾습니다</li>
              <li>• 참조된 개념을 클릭하면 상세 페이지로 이동합니다</li>
            </ul>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
            <h3 className="font-medium text-gray-800 dark:text-gray-200 mb-2">
              질문 예시
            </h3>
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li>&quot;복리 성장이란 무엇인가요?&quot;</li>
              <li>&quot;React와 관련된 개념들을 알려주세요&quot;</li>
              <li>&quot;프로그래밍 원칙들을 요약해주세요&quot;</li>
              <li>&quot;소크라테스 방법론에 대해 설명해주세요&quot;</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
