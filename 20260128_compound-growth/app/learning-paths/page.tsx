"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Route,
  Plus,
  Sparkles,
  Loader2,
  ChevronRight,
  CheckCircle2,
  Circle,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import {
  useLearningPaths,
  useGenerateLearningPath,
  useDeleteLearningPath,
  useAdvanceLearningPath,
} from "@/hooks";
import { CONCEPT_STATUS, DOMAINS } from "@/lib/constants";
import type { ConceptStatus } from "@/types";

export default function LearningPathsPage() {
  const router = useRouter();
  const [selectedDomain, setSelectedDomain] = useState<string>("");
  const [showCompleted, setShowCompleted] = useState(false);

  const { data: paths, isLoading } = useLearningPaths({
    domain: selectedDomain || undefined,
    includeCompleted: showCompleted,
  });

  const generatePath = useGenerateLearningPath();
  const deletePath = useDeleteLearningPath();
  const advancePath = useAdvanceLearningPath();

  const handleGenerate = async () => {
    try {
      await generatePath.mutateAsync({
        domain: selectedDomain || undefined,
        maxConcepts: 10,
      });
    } catch (error) {
      console.error("Failed to generate path:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 학습 경로를 삭제하시겠습니까?")) return;
    try {
      await deletePath.mutateAsync(id);
    } catch (error) {
      console.error("Failed to delete path:", error);
    }
  };

  const handleAdvance = async (id: string) => {
    try {
      await advancePath.mutateAsync(id);
    } catch (error) {
      console.error("Failed to advance path:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">학습 경로</h1>
          <p className="text-gray-500 dark:text-gray-400">
            체계적인 학습을 위한 경로를 만들고 따라가세요
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleGenerate}
            disabled={generatePath.isPending}
          >
            {generatePath.isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-1" />
            )}
            자동 생성
          </Button>
          <Button onClick={() => router.push("/learning-paths/new")}>
            <Plus className="h-4 w-4 mr-1" />
            새 경로
          </Button>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex gap-4">
        <Select
          value={selectedDomain}
          onChange={(e) => setSelectedDomain(e.target.value)}
          className="w-48"
        >
          <option value="">모든 도메인</option>
          {DOMAINS.map((domain) => (
            <option key={domain.value} value={domain.value}>
              {domain.label}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded"
          />
          완료된 경로 표시
        </label>
      </div>

      {/* 경로 목록 */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-48 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : paths && paths.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {paths.map((path) => (
            <Card
              key={path.id}
              className="dark:bg-gray-800 dark:border-gray-700 hover:shadow-md transition-shadow"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base dark:text-white flex items-center gap-2">
                    <Route className="h-4 w-4 text-blue-500" />
                    {path.title}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {path.isAutoGen && (
                      <Badge variant="outline" className="text-xs">
                        <Sparkles className="h-3 w-3 mr-1" />
                        자동
                      </Badge>
                    )}
                    {path.completed && (
                      <Badge className="bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        완료
                      </Badge>
                    )}
                  </div>
                </div>
                {path.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {path.description}
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 진행률 */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-gray-500">
                      {path.currentIdx}/{path.conceptIds.length} 완료
                    </span>
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      {path.progress}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all"
                      style={{ width: `${path.progress}%` }}
                    />
                  </div>
                </div>

                {/* 개념 목록 미리보기 */}
                <div className="space-y-1">
                  {path.concepts?.slice(0, 4).map((concept, idx) => {
                    const isCompleted = idx < path.currentIdx;
                    const isCurrent = idx === path.currentIdx;
                    const statusInfo = CONCEPT_STATUS[concept.status as ConceptStatus];

                    return (
                      <div
                        key={concept.id}
                        className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                          isCurrent
                            ? "bg-blue-50 dark:bg-blue-900/30"
                            : "bg-gray-50 dark:bg-gray-700/50"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                        ) : isCurrent ? (
                          <ChevronRight className="h-4 w-4 text-blue-500 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-gray-300 shrink-0" />
                        )}
                        <span
                          className={`truncate ${
                            isCompleted
                              ? "text-gray-400 line-through"
                              : isCurrent
                                ? "font-medium text-blue-700 dark:text-blue-300"
                                : "text-gray-600 dark:text-gray-300"
                          }`}
                        >
                          {concept.title}
                        </span>
                        <Badge
                          className={`ml-auto shrink-0 ${statusInfo.bgColor} ${statusInfo.textColor} text-xs`}
                        >
                          {statusInfo.label}
                        </Badge>
                      </div>
                    );
                  })}
                  {path.concepts && path.concepts.length > 4 && (
                    <p className="text-xs text-gray-400 text-center py-1">
                      +{path.concepts.length - 4}개 더
                    </p>
                  )}
                </div>

                {/* 액션 버튼 */}
                <div className="flex gap-2">
                  {!path.completed && path.currentIdx < path.conceptIds.length && (
                    <Button
                      size="sm"
                      onClick={() => handleAdvance(path.id)}
                      disabled={advancePath.isPending}
                      className="flex-1"
                    >
                      {path.currentIdx === 0 ? "학습 시작" : "다음 단계"}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/concepts/${path.concepts?.[path.currentIdx]?.id}`)}
                    disabled={!path.concepts?.[path.currentIdx]}
                    className="flex-1"
                  >
                    현재 개념 보기
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(path.id)}
                    disabled={deletePath.isPending}
                    className="text-red-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardContent className="py-12 text-center">
            <Route className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              아직 학습 경로가 없습니다
            </p>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" onClick={handleGenerate}>
                <Sparkles className="h-4 w-4 mr-1" />
                자동 생성
              </Button>
              <Button onClick={() => router.push("/learning-paths/new")}>
                <Plus className="h-4 w-4 mr-1" />
                직접 만들기
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
