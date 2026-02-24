"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, GripVertical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useConcepts, useCreateLearningPath } from "@/hooks";
import { DOMAINS, CONCEPT_STATUS } from "@/lib/constants";
import type { Concept, ConceptStatus } from "@/types";

export default function NewLearningPathPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState("");
  const [selectedConcepts, setSelectedConcepts] = useState<Concept[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: concepts } = useConcepts();
  const createPath = useCreateLearningPath();

  // 선택되지 않은 개념 필터링
  const availableConcepts = concepts?.filter(
    (c) =>
      !selectedConcepts.some((s) => s.id === c.id) &&
      (searchQuery === "" ||
        c.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleAddConcept = (concept: Concept) => {
    setSelectedConcepts([...selectedConcepts, concept]);
    setSearchQuery("");
  };

  const handleRemoveConcept = (conceptId: string) => {
    setSelectedConcepts(selectedConcepts.filter((c) => c.id !== conceptId));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newList = [...selectedConcepts];
    [newList[index - 1], newList[index]] = [newList[index], newList[index - 1]];
    setSelectedConcepts(newList);
  };

  const handleMoveDown = (index: number) => {
    if (index === selectedConcepts.length - 1) return;
    const newList = [...selectedConcepts];
    [newList[index], newList[index + 1]] = [newList[index + 1], newList[index]];
    setSelectedConcepts(newList);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || selectedConcepts.length === 0) return;

    try {
      await createPath.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        domain: domain || undefined,
        conceptIds: selectedConcepts.map((c) => c.id),
      });
      router.push("/learning-paths");
    } catch (error) {
      console.error("Failed to create path:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => router.push("/learning-paths")}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          목록으로
        </Button>
        <h1 className="text-2xl font-bold dark:text-white">새 학습 경로</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="text-lg">기본 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-200">
                제목 *
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: JavaScript 기초 마스터"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-200">
                설명
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="학습 경로에 대한 설명..."
                rows={3}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-200">
                도메인
              </label>
              <Select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              >
                <option value="">선택 안 함</option>
                {DOMAINS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="text-lg">
              학습 순서 ({selectedConcepts.length}개)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 개념 검색 및 추가 */}
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-200">
                개념 추가
              </label>
              <div className="relative">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="개념 검색..."
                />
                {searchQuery && availableConcepts && availableConcepts.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {availableConcepts.slice(0, 10).map((concept) => {
                      const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];
                      return (
                        <button
                          key={concept.id}
                          type="button"
                          onClick={() => handleAddConcept(concept)}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-left"
                        >
                          <span className="dark:text-white">{concept.title}</span>
                          <Badge
                            className={`${statusInfo.bgColor} ${statusInfo.textColor} text-xs`}
                          >
                            {statusInfo.label}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 선택된 개념 목록 */}
            {selectedConcepts.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                <p className="text-gray-500 dark:text-gray-400">
                  학습할 개념을 검색하여 추가하세요
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedConcepts.map((concept, index) => {
                  const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];
                  return (
                    <div
                      key={concept.id}
                      className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <GripVertical className="h-4 w-4 text-gray-400 cursor-move" />
                      <span className="text-sm font-medium text-gray-500 w-6">
                        {index + 1}
                      </span>
                      <span className="flex-1 dark:text-white">{concept.title}</span>
                      <Badge
                        className={`${statusInfo.bgColor} ${statusInfo.textColor} text-xs`}
                      >
                        {statusInfo.label}
                      </Badge>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoveUp(index)}
                          disabled={index === 0}
                          className="h-7 w-7 p-0"
                        >
                          ↑
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMoveDown(index)}
                          disabled={index === selectedConcepts.length - 1}
                          className="h-7 w-7 p-0"
                        >
                          ↓
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveConcept(concept.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/learning-paths")}
          >
            취소
          </Button>
          <Button
            type="submit"
            disabled={!title.trim() || selectedConcepts.length === 0 || createPath.isPending}
          >
            {createPath.isPending ? "생성 중..." : "학습 경로 생성"}
          </Button>
        </div>
      </form>
    </div>
  );
}
