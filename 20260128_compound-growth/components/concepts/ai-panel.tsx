"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Brain, Link2, Loader2, ChevronDown, ChevronUp, Plus, Check, Undo2, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGenerateSummary, useSuggestConnections, useCreateRelation, useUndoRelation } from "@/hooks";
import { RELATION_TYPES } from "@/lib/constants";
import type { RelationType } from "@/types";

interface AIPanelProps {
  conceptId: string;
  conceptTitle: string;
}

const DIFFICULTY_COLORS = {
  beginner: "bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300",
  intermediate: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300",
  advanced: "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300",
};

const DIFFICULTY_LABELS = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
};

export function AIPanel({ conceptId, conceptTitle }: AIPanelProps) {
  const router = useRouter();
  const [showSummary, setShowSummary] = useState(false);
  const [showConnections, setShowConnections] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [addingId, setAddingId] = useState<string | null>(null);

  const generateSummary = useGenerateSummary();
  const suggestConnections = useSuggestConnections();
  const createRelation = useCreateRelation();
  const { undoItem, registerUndo, undo, dismiss, isUndoing } = useUndoRelation();

  const handleGenerateSummary = async () => {
    setShowSummary(true);
    await generateSummary.mutateAsync(conceptId);
  };

  const handleSuggestConnections = async () => {
    setShowConnections(true);
    await suggestConnections.mutateAsync(conceptId);
  };

  const handleAddConnection = async (
    targetId: string,
    targetTitle: string,
    relationType: string
  ) => {
    setAddingId(targetId);
    try {
      const result = await createRelation.mutateAsync({
        fromId: conceptId,
        toId: targetId,
        relationType: relationType as RelationType,
      });

      // 추가 완료 표시
      setAddedIds((prev) => new Set(prev).add(targetId));

      // Undo 등록
      registerUndo(result.id, targetTitle);
    } catch (error) {
      console.error("Failed to add connection:", error);
    } finally {
      setAddingId(null);
    }
  };

  const handleUndo = async () => {
    const success = await undo();
    if (success && undoItem) {
      // 추가 목록에서 제거 (UI 복원)
      // Note: relationId로는 targetId를 알 수 없어서 전체 리셋
      setAddedIds(new Set());
    }
  };

  return (
    <>
      <Card className="dark:bg-gray-800 dark:border-gray-700 border-dashed border-2 border-yellow-200 dark:border-yellow-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            AI 도우미
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* AI 요약 섹션 */}
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateSummary}
              disabled={generateSummary.isPending}
              className="w-full justify-between"
            >
              <span className="flex items-center gap-2">
                <Brain className="h-4 w-4" />
                AI 요약 생성
              </span>
              {showSummary ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            {showSummary && (
              <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                {generateSummary.isPending ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-500 mr-2" />
                    <span className="text-sm text-gray-500">요약 생성 중...</span>
                  </div>
                ) : generateSummary.error ? (
                  <p className="text-sm text-red-500">
                    {generateSummary.error instanceof Error
                      ? generateSummary.error.message
                      : "요약 생성에 실패했습니다"}
                  </p>
                ) : generateSummary.data ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge className={DIFFICULTY_COLORS[generateSummary.data.difficulty]}>
                        {DIFFICULTY_LABELS[generateSummary.data.difficulty]}
                      </Badge>
                    </div>
                    <p className="text-sm dark:text-gray-200">
                      {generateSummary.data.summary}
                    </p>
                    {generateSummary.data.keyPoints.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          핵심 포인트
                        </p>
                        <ul className="text-sm space-y-1">
                          {generateSummary.data.keyPoints.map((point, idx) => (
                            <li key={idx} className="flex items-start gap-2 dark:text-gray-300">
                              <span className="text-blue-500">•</span>
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center">
                    버튼을 클릭하여 AI 요약을 생성하세요
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 연결 제안 섹션 */}
          <div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSuggestConnections}
              disabled={suggestConnections.isPending}
              className="w-full justify-between"
            >
              <span className="flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                연결 제안 받기
              </span>
              {showConnections ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            {showConnections && (
              <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                {suggestConnections.isPending ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-500 mr-2" />
                    <span className="text-sm text-gray-500">연결 분석 중...</span>
                  </div>
                ) : suggestConnections.error ? (
                  <p className="text-sm text-red-500">
                    {suggestConnections.error instanceof Error
                      ? suggestConnections.error.message
                      : "연결 제안에 실패했습니다"}
                  </p>
                ) : suggestConnections.data?.connections.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-2">
                    제안할 수 있는 연결이 없습니다
                  </p>
                ) : suggestConnections.data ? (
                  <div className="space-y-2">
                    <AnimatePresence mode="popLayout">
                      {suggestConnections.data.connections
                        .filter((conn) => !addedIds.has(conn.conceptId))
                        .map((conn) => {
                          const typeInfo = RELATION_TYPES[conn.relationType as RelationType] || {
                            label: conn.relationType,
                            color: "#888",
                          };
                          const isAdding = addingId === conn.conceptId;

                          return (
                            <motion.div
                              key={conn.conceptId}
                              layout
                              initial={{ opacity: 1 }}
                              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                              transition={{ duration: 0.2 }}
                              className="p-2 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <button
                                  onClick={() => router.push(`/concepts/${conn.conceptId}`)}
                                  className="font-medium text-sm hover:text-blue-600 dark:text-gray-200 dark:hover:text-blue-400 text-left"
                                >
                                  {conn.conceptTitle}
                                </button>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    style={{ borderColor: typeInfo.color, color: typeInfo.color }}
                                    className="text-xs"
                                  >
                                    {typeInfo.label}
                                  </Badge>
                                  {/* 원클릭 추가 버튼 */}
                                  <button
                                    onClick={() =>
                                      handleAddConnection(
                                        conn.conceptId,
                                        conn.conceptTitle,
                                        conn.relationType
                                      )
                                    }
                                    disabled={isAdding}
                                    className="p-1.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 transition-colors"
                                    title="연결 추가"
                                  >
                                    {isAdding ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Plus className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {conn.reason}
                              </p>
                              <div className="mt-1">
                                <span className="text-xs text-gray-400">
                                  신뢰도: {Math.round(conn.confidence * 100)}%
                                </span>
                              </div>
                            </motion.div>
                          );
                        })}
                    </AnimatePresence>

                    {/* 모든 추천이 추가된 경우 */}
                    {addedIds.size > 0 &&
                      addedIds.size >= (suggestConnections.data?.connections.length || 0) && (
                        <div className="text-center py-3">
                          <Check className="h-6 w-6 text-green-500 mx-auto mb-1" />
                          <p className="text-sm text-gray-500">
                            모든 추천 관계가 추가되었습니다
                          </p>
                        </div>
                      )}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Undo 토스트 */}
      <AnimatePresence>
        {undoItem && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 50, x: "-50%" }}
            className="fixed bottom-6 left-1/2 z-50"
          >
            <div className="flex items-center gap-3 px-4 py-3 bg-gray-900 dark:bg-gray-700 text-white rounded-lg shadow-lg">
              <Check className="h-4 w-4 text-green-400" />
              <span className="text-sm">
                &quot;{undoItem.conceptTitle}&quot; 연결됨
              </span>
              <button
                onClick={handleUndo}
                disabled={isUndoing}
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium bg-white/20 hover:bg-white/30 rounded transition-colors"
              >
                {isUndoing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Undo2 className="h-3 w-3" />
                )}
                실행취소
              </button>
              <button
                onClick={dismiss}
                className="p-1 hover:bg-white/20 rounded transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
