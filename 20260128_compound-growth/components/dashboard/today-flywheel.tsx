"use client";

import { useRouter } from "next/navigation";
import { Check, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDailyNote, useCreateDailyNote, useUpdateDailyNote } from "@/hooks";
import { FLYWHEEL_STEPS } from "@/lib/constants";
import { toDateString, calculateFlywheelCompletion } from "@/lib/utils";
import type { FlywheelProgress } from "@/types";

export function TodayFlywheel() {
  const router = useRouter();
  const today = toDateString(new Date());
  const { data: dailyNote, isLoading } = useDailyNote(today);
  const createDailyNote = useCreateDailyNote();
  const updateDailyNote = useUpdateDailyNote();

  const progress = (dailyNote?.flywheelProgress as FlywheelProgress) || {
    curiosity: false,
    learning: false,
    building: false,
    sharing: false,
    feedback: false,
    compounding: false,
  };

  const completion = calculateFlywheelCompletion(progress);

  const handleToggle = async (key: keyof FlywheelProgress) => {
    const newProgress = { ...progress, [key]: !progress[key] };

    if (!dailyNote) {
      await createDailyNote.mutateAsync({
        date: today,
        flywheelProgress: newProgress,
      });
    } else {
      await updateDailyNote.mutateAsync({
        date: today,
        data: { flywheelProgress: newProgress },
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg">오늘의 플라이휠</CardTitle>
          <p className="text-sm text-gray-500 mt-1">
            복리 성장 6단계 중 {Object.values(progress).filter(Boolean).length}개 완료
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-blue-600">{completion}%</p>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {FLYWHEEL_STEPS.map((step) => {
                const isCompleted = progress[step.key];
                return (
                  <button
                    key={step.key}
                    onClick={() => handleToggle(step.key)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors text-left ${
                      isCompleted
                        ? "bg-green-50 text-green-800"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-600"
                    }`}
                    disabled={createDailyNote.isPending || updateDailyNote.isPending}
                  >
                    {isCompleted ? (
                      <Check className="h-5 w-5 text-green-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{step.label}</p>
                      <p className="text-xs opacity-70">{step.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => router.push("/daily")}
            >
              일간 노트 작성하기
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
