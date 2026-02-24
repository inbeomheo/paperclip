"use client";

import { useState, useCallback, forwardRef, useImperativeHandle } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineConceptSearch } from "./inline-concept-search";
import { RelationTypeSelector } from "./relation-type-selector";
import { useCreateRelation } from "@/hooks";
import type { RelationType } from "@/types";

interface InlineRelationAddProps {
  conceptId: string;
  existingRelationIds: string[];
  onSuccess?: () => void;
}

export interface InlineRelationAddRef {
  open: () => void;
  close: () => void;
}

type Step = "closed" | "search" | "type" | "success";

export const InlineRelationAdd = forwardRef<InlineRelationAddRef, InlineRelationAddProps>(
  function InlineRelationAdd({ conceptId, existingRelationIds, onSuccess }, ref) {
  const [step, setStep] = useState<Step>("closed");
  const [selectedConcept, setSelectedConcept] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [selectedType, setSelectedType] = useState<RelationType | null>(null);

  const createRelation = useCreateRelation();

  const handleConceptSelect = useCallback(
    (concept: { id: string; title: string }) => {
      setSelectedConcept(concept);
      setStep("type");
    },
    []
  );

  const handleTypeSelect = useCallback(
    async (type: RelationType) => {
      if (!selectedConcept) return;

      setSelectedType(type);

      try {
        await createRelation.mutateAsync({
          fromId: conceptId,
          toId: selectedConcept.id,
          relationType: type,
        });

        setStep("success");
        onSuccess?.();

        // 2초 후 리셋
        setTimeout(() => {
          resetState();
        }, 2000);
      } catch (error) {
        console.error("Failed to create relation:", error);
        // 에러 시 유형 선택 단계 유지
      }
    },
    [selectedConcept, conceptId, createRelation, onSuccess]
  );

  const resetState = useCallback(() => {
    setStep("closed");
    setSelectedConcept(null);
    setSelectedType(null);
  }, []);

  const handleCancel = useCallback(() => {
    resetState();
  }, [resetState]);

  // 외부에서 열기/닫기 제어
  useImperativeHandle(ref, () => ({
    open: () => setStep("search"),
    close: resetState,
  }), [resetState]);

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {step === "closed" && (
          <motion.div
            key="closed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStep("search")}
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              관계 추가
            </Button>
          </motion.div>
        )}

        {(step === "search" || step === "type") && (
          <motion.div
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700"
          >
            {/* 헤더 */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium dark:text-white">
                {step === "search" ? "연결할 개념 선택" : "관계 유형 선택"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={handleCancel}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* 검색 단계 */}
            {step === "search" && (
              <InlineConceptSearch
                onSelect={handleConceptSelect}
                excludeIds={[conceptId, ...existingRelationIds]}
                autoFocus
              />
            )}

            {/* 유형 선택 단계 */}
            {step === "type" && selectedConcept && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500 dark:text-gray-400">연결:</span>
                  <span className="font-medium dark:text-white">
                    {selectedConcept.title}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 px-1 text-xs"
                    onClick={() => setStep("search")}
                  >
                    변경
                  </Button>
                </div>

                {createRelation.isPending ? (
                  <div className="flex items-center justify-center py-2">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                  </div>
                ) : (
                  <RelationTypeSelector
                    selected={selectedType}
                    onSelect={handleTypeSelect}
                    size="sm"
                  />
                )}

                {createRelation.isError && (
                  <p className="text-xs text-red-500">
                    관계 추가에 실패했습니다. 다시 시도해주세요.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}

        {step === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800"
          >
            <Check className="h-5 w-5 text-green-600" />
            <span className="text-sm text-green-700 dark:text-green-300">
              관계가 추가되었습니다
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
