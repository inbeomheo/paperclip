"use client";

import { useState } from "react";
import { X, Sparkles, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useGenerateFlashcards,
  useBulkCreateFlashcards,
  GeneratedCard,
} from "@/hooks";

interface GenerateFlashcardsModalProps {
  conceptId: string;
  conceptTitle: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function GenerateFlashcardsModal({
  conceptId,
  conceptTitle,
  onClose,
  onSuccess,
}: GenerateFlashcardsModalProps) {
  const [selectedCards, setSelectedCards] = useState<Set<number>>(new Set());
  const [generatedCards, setGeneratedCards] = useState<GeneratedCard[]>([]);

  const generateMutation = useGenerateFlashcards();
  const bulkCreateMutation = useBulkCreateFlashcards();

  const isGenerating = generateMutation.isPending;
  const isSaving = bulkCreateMutation.isPending;

  const handleGenerate = async () => {
    try {
      const result = await generateMutation.mutateAsync({
        conceptId,
        count: 5,
      });
      setGeneratedCards(result.cards);
      // 기본적으로 모든 카드 선택
      setSelectedCards(new Set(result.cards.map((_, i) => i)));
    } catch (error) {
      console.error("Failed to generate:", error);
    }
  };

  const toggleCard = (index: number) => {
    const newSelected = new Set(selectedCards);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedCards(newSelected);
  };

  const handleSave = async () => {
    const cardsToSave = generatedCards
      .filter((_, i) => selectedCards.has(i))
      .map((card) => ({
        conceptId,
        front: card.front,
        back: card.back,
      }));

    if (cardsToSave.length === 0) return;

    try {
      await bulkCreateMutation.mutateAsync(cardsToSave);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Failed to save:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between shrink-0">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            AI 플래시카드 생성
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto space-y-4">
          {/* 개념 정보 */}
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-500 dark:text-gray-400">선택된 개념</p>
            <p className="font-medium dark:text-white">{conceptTitle}</p>
          </div>

          {/* 생성 전 */}
          {generatedCards.length === 0 && !isGenerating && (
            <div className="text-center py-8">
              <Sparkles className="h-12 w-12 text-purple-300 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                이 개념의 내용을 분석하여
                <br />
                학습에 최적화된 플래시카드를 생성합니다
              </p>
              <Button onClick={handleGenerate} className="gap-2">
                <Sparkles className="h-4 w-4" />
                AI로 생성하기
              </Button>
            </div>
          )}

          {/* 생성 중 */}
          {isGenerating && (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-purple-500 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                AI가 플래시카드를 생성하고 있습니다...
              </p>
            </div>
          )}

          {/* 생성된 카드 목록 */}
          {generatedCards.length > 0 && !isGenerating && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {generatedCards.length}개 생성됨 · {selectedCards.size}개 선택됨
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (selectedCards.size === generatedCards.length) {
                      setSelectedCards(new Set());
                    } else {
                      setSelectedCards(new Set(generatedCards.map((_, i) => i)));
                    }
                  }}
                >
                  {selectedCards.size === generatedCards.length ? "전체 해제" : "전체 선택"}
                </Button>
              </div>

              <div className="space-y-3">
                {generatedCards.map((card, index) => (
                  <div
                    key={index}
                    onClick={() => toggleCard(index)}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedCards.has(index)
                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center ${
                          selectedCards.has(index)
                            ? "border-purple-500 bg-purple-500"
                            : "border-gray-300 dark:border-gray-600"
                        }`}
                      >
                        {selectedCards.has(index) && (
                          <Check className="h-3 w-3 text-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium dark:text-white">{card.front}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          → {card.back}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 에러 메시지 */}
          {generateMutation.isError && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
              <p className="text-sm">
                {generateMutation.error?.message || "생성에 실패했습니다"}
              </p>
              <p className="text-xs mt-1 opacity-75">
                OpenAI API 키가 설정되어 있는지 확인해주세요
              </p>
            </div>
          )}
        </CardContent>

        {/* 하단 버튼 */}
        {generatedCards.length > 0 && !isGenerating && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
            <Button
              variant="outline"
              onClick={handleGenerate}
              disabled={isSaving}
              className="flex-1"
            >
              다시 생성
            </Button>
            <Button
              onClick={handleSave}
              disabled={selectedCards.size === 0 || isSaving}
              className="flex-1 gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  저장 중...
                </>
              ) : (
                `${selectedCards.size}개 저장`
              )}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
