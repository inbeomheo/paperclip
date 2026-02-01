"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useConcept } from "@/hooks";
import { CONCEPT_STATUS } from "@/lib/constants";
import type { ConceptStatus } from "@/types";

interface ConceptPeekPanelProps {
  conceptId: string | null;
  onClose: () => void;
}

export function ConceptPeekPanel({ conceptId, onClose }: ConceptPeekPanelProps) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const { data: concept, isLoading } = useConcept(conceptId || "");

  // 바깥 클릭으로 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (conceptId) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [conceptId, onClose]);

  // Esc로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (conceptId) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [conceptId, onClose]);

  const statusInfo = concept
    ? CONCEPT_STATUS[concept.status as ConceptStatus]
    : null;

  const allRelations = concept
    ? [...(concept.relationsFrom || []), ...(concept.relationsTo || [])]
    : [];

  const handleNavigate = () => {
    if (conceptId) {
      router.push(`/concepts/${conceptId}`);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {conceptId && (
        <>
          {/* 백드롭 (반투명) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40"
            onClick={onClose}
          />

          {/* 패널 */}
          <motion.div
            ref={panelRef}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl z-50 flex flex-col"
          >
            {/* 헤더 */}
            <div className="flex items-center justify-between p-4 border-b dark:border-gray-800">
              <h2 className="font-semibold dark:text-white truncate pr-4">
                {isLoading ? "로딩 중..." : concept?.title || "개념"}
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleNavigate}
                  title="상세 페이지로"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* 콘텐츠 */}
            <div className="flex-1 overflow-auto p-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : concept ? (
                <div className="space-y-4">
                  {/* 상태 배지 */}
                  {statusInfo && (
                    <Badge className={`${statusInfo.bgColor} ${statusInfo.textColor}`}>
                      {statusInfo.label}
                    </Badge>
                  )}

                  {/* 설명 */}
                  {concept.description && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        설명
                      </h3>
                      <p className="text-sm dark:text-gray-300 line-clamp-4">
                        {concept.description}
                      </p>
                    </div>
                  )}

                  {/* 파인만 설명 */}
                  {concept.definitionL5 && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
                        파인만 설명
                      </h3>
                      <p className="text-sm text-blue-600 dark:text-blue-200 line-clamp-3">
                        {concept.definitionL5}
                      </p>
                    </div>
                  )}

                  {/* 메타 정보 */}
                  <div className="flex gap-4 text-sm">
                    {concept.domain && (
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">도메인:</span>{" "}
                        <span className="dark:text-white">{concept.domain}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">유형:</span>{" "}
                      <span className="dark:text-white">{concept.type}</span>
                    </div>
                  </div>

                  {/* 연결된 개념 수 */}
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Link2 className="h-4 w-4" />
                    <span>{allRelations.length}개의 연결된 개념</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  개념을 찾을 수 없습니다
                </div>
              )}
            </div>

            {/* 푸터 */}
            <div className="p-4 border-t dark:border-gray-800">
              <Button onClick={handleNavigate} className="w-full">
                <ExternalLink className="h-4 w-4 mr-2" />
                상세 페이지로 이동
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
