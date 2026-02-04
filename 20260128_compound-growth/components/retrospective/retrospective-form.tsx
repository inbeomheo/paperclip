"use client";

import { useState } from "react";
import { X, Trophy, AlertCircle, Lightbulb, ArrowUp, Target, Heart, Smile, Frown, Meh, Battery } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCreateRetrospective, useUpdateRetrospective } from "@/hooks";
import type { Retrospective, RetrospectiveType, RetrospectiveStats } from "@/types";

interface RetrospectiveFormProps {
  retrospective?: Retrospective;
  type: RetrospectiveType;
  periodStart: Date;
  periodEnd: Date;
  onClose: () => void;
}

const MOOD_OPTIONS = [
  { value: 1, icon: Frown, label: "매우 나쁨", color: "text-red-500 hover:bg-red-50" },
  { value: 2, icon: Frown, label: "나쁨", color: "text-orange-500 hover:bg-orange-50" },
  { value: 3, icon: Meh, label: "보통", color: "text-yellow-500 hover:bg-yellow-50" },
  { value: 4, icon: Smile, label: "좋음", color: "text-green-500 hover:bg-green-50" },
  { value: 5, icon: Smile, label: "매우 좋음", color: "text-emerald-500 hover:bg-emerald-50" },
];

const SECTIONS = [
  {
    key: "wins",
    icon: Trophy,
    label: "성과",
    placeholder: "이번 기간에 달성한 것들은?",
    color: "text-yellow-500",
  },
  {
    key: "challenges",
    icon: AlertCircle,
    label: "어려움",
    placeholder: "어려웠던 점이나 장애물은?",
    color: "text-orange-500",
  },
  {
    key: "learnings",
    icon: Lightbulb,
    label: "배움",
    placeholder: "새롭게 알게 된 것은?",
    color: "text-blue-500",
  },
  {
    key: "improvements",
    icon: ArrowUp,
    label: "개선점",
    placeholder: "더 잘할 수 있었던 점은?",
    color: "text-purple-500",
  },
  {
    key: "nextGoals",
    icon: Target,
    label: "다음 목표",
    placeholder: "다음 기간에 집중할 것은?",
    color: "text-green-500",
  },
  {
    key: "gratitude",
    icon: Heart,
    label: "감사",
    placeholder: "감사한 것은?",
    color: "text-pink-500",
  },
];

export function RetrospectiveForm({
  retrospective,
  type,
  periodStart,
  periodEnd,
  onClose,
}: RetrospectiveFormProps) {
  const isEditing = !!retrospective;

  const [formData, setFormData] = useState({
    wins: retrospective?.wins || "",
    challenges: retrospective?.challenges || "",
    learnings: retrospective?.learnings || "",
    improvements: retrospective?.improvements || "",
    nextGoals: retrospective?.nextGoals || "",
    gratitude: retrospective?.gratitude || "",
    mood: retrospective?.mood || 3,
    energy: retrospective?.energy || 3,
  });

  const createRetro = useCreateRetrospective();
  const updateRetro = useUpdateRetrospective();

  const isPending = createRetro.isPending || updateRetro.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (isEditing) {
        await updateRetro.mutateAsync({
          id: retrospective.id,
          data: formData,
        });
      } else {
        await createRetro.mutateAsync({
          type,
          periodStart: periodStart.toISOString(),
          periodEnd: periodEnd.toISOString(),
          ...formData,
        });
      }
      onClose();
    } catch (error) {
      console.error("Failed to save retrospective:", error);
    }
  };

  const formatPeriod = () => {
    if (type === "weekly") {
      return `${periodStart.getMonth() + 1}/${periodStart.getDate()} - ${periodEnd.getMonth() + 1}/${periodEnd.getDate()}`;
    } else {
      return `${periodStart.getFullYear()}년 ${periodStart.getMonth() + 1}월`;
    }
  };

  const stats = retrospective?.stats as RetrospectiveStats | null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto dark:bg-gray-800 dark:border-gray-700">
        <CardHeader className="flex flex-row items-center justify-between sticky top-0 bg-white dark:bg-gray-800 z-10">
          <div>
            <CardTitle className="dark:text-white">
              {isEditing ? "회고 수정" : "회고 작성"}
            </CardTitle>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {type === "weekly" ? "주간" : "월간"} • {formatPeriod()}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 통계 미리보기 */}
            {stats && (
              <div className="grid grid-cols-4 gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="text-center">
                  <p className="text-lg font-bold dark:text-white">{stats.conceptCount}</p>
                  <p className="text-xs text-gray-500">개념</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold dark:text-white">{stats.noteCount}</p>
                  <p className="text-xs text-gray-500">노트</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold dark:text-white">{stats.flashcardReviews}</p>
                  <p className="text-xs text-gray-500">복습</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold dark:text-white">{stats.avgFlywheelProgress}%</p>
                  <p className="text-xs text-gray-500">플라이휠</p>
                </div>
              </div>
            )}

            {/* 기분 & 에너지 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2 dark:text-gray-200">
                  이번 기간 기분
                </label>
                <div className="flex gap-1">
                  {MOOD_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, mood: option.value })}
                        className={`p-2 rounded-lg transition-all ${
                          formData.mood === option.value
                            ? `${option.color} bg-opacity-20 ring-2 ring-current`
                            : "text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                        title={option.label}
                      >
                        <Icon className="h-6 w-6" />
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 dark:text-gray-200">
                  에너지 수준
                </label>
                <div className="flex gap-1">
                  {MOOD_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, energy: option.value })}
                      className={`p-2 rounded-lg transition-all ${
                        formData.energy === option.value
                          ? `${option.color} bg-opacity-20 ring-2 ring-current`
                          : "text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      }`}
                      title={option.label}
                    >
                      <Battery className="h-6 w-6" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 회고 섹션들 */}
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <div key={section.key}>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2 dark:text-gray-200">
                    <Icon className={`h-4 w-4 ${section.color}`} />
                    {section.label}
                  </label>
                  <textarea
                    value={formData[section.key as keyof typeof formData] as string}
                    onChange={(e) =>
                      setFormData({ ...formData, [section.key]: e.target.value })
                    }
                    placeholder={section.placeholder}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              );
            })}

            {/* 버튼 */}
            <div className="flex gap-2 pt-4 sticky bottom-0 bg-white dark:bg-gray-800">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                취소
              </Button>
              <Button type="submit" disabled={isPending} className="flex-1">
                {isPending ? "저장 중..." : isEditing ? "수정" : "저장"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
