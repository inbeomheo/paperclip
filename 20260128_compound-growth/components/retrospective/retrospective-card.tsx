"use client";

import { useState } from "react";
import { Trophy, Target, Lightbulb, ArrowUp, Smile, Frown, Meh, Battery, Edit2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RetrospectiveForm } from "./retrospective-form";
import type { Retrospective, RetrospectiveStats } from "@/types";

interface RetrospectiveCardProps {
  retrospective: Retrospective;
}

const MOOD_ICONS = [Frown, Frown, Meh, Smile, Smile];
const MOOD_COLORS = [
  "text-red-500",
  "text-orange-500",
  "text-yellow-500",
  "text-green-500",
  "text-emerald-500",
];

export function RetrospectiveCard({ retrospective }: RetrospectiveCardProps) {
  const [showEdit, setShowEdit] = useState(false);

  const formatPeriod = () => {
    const start = new Date(retrospective.periodStart);
    const end = new Date(retrospective.periodEnd);

    if (retrospective.type === "weekly") {
      return `${start.getMonth() + 1}/${start.getDate()} - ${end.getMonth() + 1}/${end.getDate()}`;
    } else {
      return `${start.getFullYear()}년 ${start.getMonth() + 1}월`;
    }
  };

  const stats = retrospective.stats as RetrospectiveStats | null;
  const MoodIcon = MOOD_ICONS[(retrospective.mood || 3) - 1] || Meh;
  const moodColor = MOOD_COLORS[(retrospective.mood || 3) - 1] || "text-yellow-500";

  const hasContent =
    retrospective.wins ||
    retrospective.challenges ||
    retrospective.learnings ||
    retrospective.improvements ||
    retrospective.nextGoals ||
    retrospective.gratitude;

  return (
    <>
      <Card className="dark:bg-gray-800 dark:border-gray-700 hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base dark:text-white flex items-center gap-2">
              <Badge variant="outline">
                {retrospective.type === "weekly" ? "주간" : "월간"}
              </Badge>
              {formatPeriod()}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowEdit(true)}
              className="h-7 w-7 p-0"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* 통계 */}
          {stats && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <Lightbulb className="h-3 w-3" />
                <span>개념 {stats.conceptCount}개</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <Target className="h-3 w-3" />
                <span>노트 {stats.noteCount}개</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <ArrowUp className="h-3 w-3" />
                <span>플라이휠 {stats.avgFlywheelProgress}%</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                <Battery className="h-3 w-3" />
                <span>복습 {stats.flashcardReviews}회</span>
              </div>
            </div>
          )}

          {/* 기분/에너지 */}
          <div className="flex items-center gap-4 pt-2 border-t border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-1">
              <MoodIcon className={`h-4 w-4 ${moodColor}`} />
              <span className="text-xs text-gray-500">기분</span>
            </div>
            <div className="flex items-center gap-1">
              <Battery className={`h-4 w-4 ${MOOD_COLORS[(retrospective.energy || 3) - 1]}`} />
              <span className="text-xs text-gray-500">에너지</span>
            </div>
          </div>

          {/* 주요 내용 미리보기 */}
          {hasContent ? (
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-700">
              {retrospective.wins && (
                <div className="flex items-start gap-2">
                  <Trophy className="h-3.5 w-3.5 text-yellow-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                    {retrospective.wins}
                  </p>
                </div>
              )}
              {retrospective.learnings && (
                <div className="flex items-start gap-2">
                  <Lightbulb className="h-3.5 w-3.5 text-blue-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                    {retrospective.learnings}
                  </p>
                </div>
              )}
              {retrospective.nextGoals && (
                <div className="flex items-start gap-2">
                  <Target className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                    {retrospective.nextGoals}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="py-2 text-center">
              <p className="text-xs text-gray-400">내용을 작성해주세요</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEdit(true)}
                className="mt-1 text-xs"
              >
                작성하기
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {showEdit && (
        <RetrospectiveForm
          retrospective={retrospective}
          type={retrospective.type}
          periodStart={new Date(retrospective.periodStart)}
          periodEnd={new Date(retrospective.periodEnd)}
          onClose={() => setShowEdit(false)}
        />
      )}
    </>
  );
}
