"use client";

import { useState, useEffect } from "react";
import { Check, Circle, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownEditor } from "@/components/editor";
import { useDailyNote, useCreateDailyNote, useUpdateDailyNote } from "@/hooks";
import { FLYWHEEL_STEPS } from "@/lib/constants";
import { toDateString, formatDate, calculateFlywheelCompletion } from "@/lib/utils";
import type { FlywheelProgress } from "@/types";

interface DailyFormProps {
  selectedDate?: Date;
  onDateChange?: (date: Date) => void;
  compact?: boolean;
}

export function DailyForm({ selectedDate: propDate, onDateChange, compact = false }: DailyFormProps) {
  const [internalDate, setInternalDate] = useState(new Date());
  const selectedDate = propDate || internalDate;

  const setSelectedDate = (date: Date) => {
    if (onDateChange) {
      onDateChange(date);
    } else {
      setInternalDate(date);
    }
  };

  const dateString = toDateString(selectedDate);

  const { data: dailyNote, isLoading } = useDailyNote(dateString);
  const createDailyNote = useCreateDailyNote();
  const updateDailyNote = useUpdateDailyNote();

  const [formData, setFormData] = useState({
    curiosity: "",
    execution: "",
    feedback: "",
    insightL5: "",
  });

  const [progress, setProgress] = useState<FlywheelProgress>({
    curiosity: false,
    learning: false,
    building: false,
    sharing: false,
    feedback: false,
    compounding: false,
  });

  useEffect(() => {
    if (dailyNote) {
      setFormData({
        curiosity: dailyNote.curiosity || "",
        execution: dailyNote.execution || "",
        feedback: dailyNote.feedback || "",
        insightL5: dailyNote.insightL5 || "",
      });
      setProgress((dailyNote.flywheelProgress as FlywheelProgress) || {
        curiosity: false,
        learning: false,
        building: false,
        sharing: false,
        feedback: false,
        compounding: false,
      });
    } else {
      setFormData({ curiosity: "", execution: "", feedback: "", insightL5: "" });
      setProgress({
        curiosity: false,
        learning: false,
        building: false,
        sharing: false,
        feedback: false,
        compounding: false,
      });
    }
  }, [dailyNote, dateString]);

  const handleSave = async () => {
    const data = {
      ...formData,
      flywheelProgress: progress,
    };

    if (!dailyNote) {
      await createDailyNote.mutateAsync({ date: dateString, ...data });
    } else {
      await updateDailyNote.mutateAsync({ date: dateString, data });
    }
  };

  const handleToggleProgress = (key: keyof FlywheelProgress) => {
    setProgress((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const goToPreviousDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
  };

  const goToNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    if (next <= new Date()) {
      setSelectedDate(next);
    }
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  const isToday = toDateString(selectedDate) === toDateString(new Date());
  const isFuture = selectedDate > new Date();
  const isPending = createDailyNote.isPending || updateDailyNote.isPending;
  const completion = calculateFlywheelCompletion(progress);

  if (compact) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{formatDate(selectedDate)}</CardTitle>
              <span className="text-2xl font-bold text-blue-600">{completion}%</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* 플라이휠 체크리스트 */}
            <div className="grid grid-cols-2 gap-2">
              {FLYWHEEL_STEPS.map((step) => {
                const isCompleted = progress[step.key];
                return (
                  <button
                    key={step.key}
                    onClick={() => handleToggleProgress(step.key)}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors text-left text-sm ${
                      isCompleted
                        ? "bg-green-50 text-green-800"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-600"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4 text-green-600 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0" />
                    )}
                    <span className="font-medium">{step.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 간단한 입력 필드 */}
            <Textarea
              value={formData.insightL5}
              onChange={(e) => setFormData({ ...formData, insightL5: e.target.value })}
              placeholder="오늘의 인사이트를 간단히..."
              rows={2}
              className="text-sm"
            />

            <Button onClick={handleSave} disabled={isPending} size="sm" className="w-full">
              {isPending ? "저장 중..." : "저장"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={goToPreviousDay}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-lg font-medium min-w-[150px] text-center">
            {formatDate(selectedDate)}
          </span>
          <Button variant="outline" size="sm" onClick={goToNextDay} disabled={isToday || isFuture}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {!isToday && (
          <Button variant="outline" size="sm" onClick={goToToday}>
            오늘로
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">오늘 무엇이 궁금했나요?</CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownEditor
                  value={formData.curiosity}
                  onChange={(value) => setFormData({ ...formData, curiosity: value })}
                  placeholder="오늘 탐구하고 싶었던 질문이나 호기심..."
                  minHeight="100px"
                  defaultViewMode="edit"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">무엇을 실행했나요?</CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownEditor
                  value={formData.execution}
                  onChange={(value) => setFormData({ ...formData, execution: value })}
                  placeholder="오늘 배우고, 만들고, 공유한 것..."
                  minHeight="100px"
                  defaultViewMode="edit"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">어떤 피드백을 받았나요?</CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownEditor
                  value={formData.feedback}
                  onChange={(value) => setFormData({ ...formData, feedback: value })}
                  placeholder="다른 사람이나 결과로부터 받은 피드백..."
                  minHeight="100px"
                  defaultViewMode="edit"
                />
              </CardContent>
            </Card>

            <Card className="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="text-lg text-blue-800 dark:text-blue-300">오늘의 인사이트 (5살도 이해할 수 있게)</CardTitle>
              </CardHeader>
              <CardContent>
                <MarkdownEditor
                  value={formData.insightL5}
                  onChange={(value) => setFormData({ ...formData, insightL5: value })}
                  placeholder="오늘 깨달은 것을 가장 단순하게 표현하면..."
                  minHeight="100px"
                  defaultViewMode="edit"
                />
              </CardContent>
            </Card>

            <Button onClick={handleSave} disabled={isPending} className="w-full">
              {isPending ? "저장 중..." : "저장"}
            </Button>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">플라이휠 진행률</CardTitle>
                <p className="text-2xl font-bold text-blue-600">{completion}%</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {FLYWHEEL_STEPS.map((step) => {
                    const isCompleted = progress[step.key];
                    return (
                      <button
                        key={step.key}
                        onClick={() => handleToggleProgress(step.key)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors text-left ${
                          isCompleted
                            ? "bg-green-50 text-green-800"
                            : "bg-gray-50 hover:bg-gray-100 text-gray-600"
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-5 w-5 text-green-600 shrink-0" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0" />
                        )}
                        <div>
                          <p className="font-medium">{step.label}</p>
                          <p className="text-xs opacity-70">{step.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
