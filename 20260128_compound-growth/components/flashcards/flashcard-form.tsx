"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCreateFlashcard, useUpdateFlashcard, useConcepts } from "@/hooks";
import type { Flashcard, CreateFlashcardInput } from "@/types";

interface FlashcardFormProps {
  flashcard?: Flashcard;
  defaultConceptId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function FlashcardForm({
  flashcard,
  defaultConceptId,
  onClose,
  onSuccess,
}: FlashcardFormProps) {
  const [formData, setFormData] = useState<CreateFlashcardInput>({
    conceptId: flashcard?.conceptId || defaultConceptId || "",
    front: flashcard?.front || "",
    back: flashcard?.back || "",
  });

  const { data: concepts } = useConcepts();
  const createFlashcard = useCreateFlashcard();
  const updateFlashcard = useUpdateFlashcard();

  const isEditing = !!flashcard;
  const isPending = createFlashcard.isPending || updateFlashcard.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.front.trim() || !formData.back.trim()) return;

    try {
      if (isEditing) {
        await updateFlashcard.mutateAsync({
          id: flashcard.id,
          data: { front: formData.front, back: formData.back },
        });
      } else {
        await createFlashcard.mutateAsync({
          ...formData,
          conceptId: formData.conceptId || undefined,
        });
      }
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Failed to save flashcard:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{isEditing ? "플래시카드 수정" : "새 플래시카드"}</CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isEditing && (
              <div>
                <label className="block text-sm font-medium mb-1">연결할 개념 (선택)</label>
                <Select
                  value={formData.conceptId || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, conceptId: e.target.value })
                  }
                >
                  <option value="">선택 안함</option>
                  {concepts?.map((concept) => (
                    <option key={concept.id} value={concept.id}>
                      {concept.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">앞면 (질문) *</label>
              <Textarea
                value={formData.front}
                onChange={(e) => setFormData({ ...formData, front: e.target.value })}
                placeholder="예: React의 Virtual DOM이란?"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">뒷면 (답변) *</label>
              <Textarea
                value={formData.back}
                onChange={(e) => setFormData({ ...formData, back: e.target.value })}
                placeholder="예: 실제 DOM의 가상 복사본으로, 변경사항을 비교하여 효율적으로 업데이트함"
                rows={3}
                required
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                취소
              </Button>
              <Button
                type="submit"
                disabled={isPending || !formData.front.trim() || !formData.back.trim()}
                className="flex-1"
              >
                {isPending ? "저장 중..." : isEditing ? "수정" : "생성"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
