"use client";

import { useState } from "react";
import { Plus, Edit, Trash2, Calendar, Lightbulb, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFlashcards, useDeleteFlashcard } from "@/hooks";
import { FlashcardForm } from "./flashcard-form";
import { formatDate } from "@/lib/utils";
import type { Flashcard } from "@/types";

export function FlashcardList() {
  const { data: flashcards, isLoading } = useFlashcards();
  const deleteFlashcard = useDeleteFlashcard();
  const [showForm, setShowForm] = useState(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm("이 플래시카드를 삭제하시겠습니까?")) return;
    await deleteFlashcard.mutateAsync(id);
  };

  // 복습 상태에 따른 분류
  const now = new Date();
  const dueCards = flashcards?.filter((f) => new Date(f.nextReview) <= now) || [];
  const upcomingCards = flashcards?.filter((f) => new Date(f.nextReview) > now) || [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold dark:text-white">플래시카드 관리</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            총 {flashcards?.length || 0}개 · 복습 대기 {dueCards.length}개
          </p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          새 카드
        </Button>
      </div>

      {/* 복습 대기 카드 */}
      {dueCards.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            복습 대기 ({dueCards.length})
          </h3>
          <div className="space-y-3">
            {dueCards.map((card) => (
              <FlashcardItem
                key={card.id}
                card={card}
                onEdit={() => setEditingCard(card)}
                onDelete={() => handleDelete(card.id)}
                isDue
              />
            ))}
          </div>
        </div>
      )}

      {/* 예정된 카드 */}
      {upcomingCards.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            예정 ({upcomingCards.length})
          </h3>
          <div className="space-y-3">
            {upcomingCards.map((card) => (
              <FlashcardItem
                key={card.id}
                card={card}
                onEdit={() => setEditingCard(card)}
                onDelete={() => handleDelete(card.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* 카드 없음 */}
      {(!flashcards || flashcards.length === 0) && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            아직 플래시카드가 없습니다.
          </p>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />첫 번째 카드 만들기
          </Button>
        </div>
      )}

      {/* 폼 모달 */}
      {showForm && <FlashcardForm onClose={() => setShowForm(false)} />}
      {editingCard && (
        <FlashcardForm
          flashcard={editingCard}
          onClose={() => setEditingCard(null)}
        />
      )}
    </div>
  );
}

interface FlashcardItemProps {
  card: Flashcard;
  onEdit: () => void;
  onDelete: () => void;
  isDue?: boolean;
}

function FlashcardItem({ card, onEdit, onDelete, isDue }: FlashcardItemProps) {
  return (
    <Card className={isDue ? "border-amber-300 dark:border-amber-700" : ""}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* 연결된 개념 */}
            {card.concept && (
              <Badge variant="outline" className="mb-2 text-xs">
                <Lightbulb className="h-3 w-3 mr-1" />
                {card.concept.title}
              </Badge>
            )}

            {/* 앞면/뒷면 */}
            <p className="font-medium dark:text-white line-clamp-2">{card.front}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1 mt-1">
              → {card.back}
            </p>

            {/* 통계 */}
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
              <span>복습 {card.repetitions}회</span>
              <span>간격 {card.interval}일</span>
              <span>
                다음 복습: {formatDate(card.nextReview)}
              </span>
            </div>
          </div>

          {/* 액션 버튼 */}
          <div className="flex gap-1 shrink-0">
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
